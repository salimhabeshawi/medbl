begin;

-- Ensure extensions schema exists and move pg_trgm out of public (SEC-006).
-- Moving a relocatable extension preserves existing GIN trigram indexes.
create schema if not exists extensions;

do $$
begin
  if exists (
    select 1
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
    where e.extname = 'pg_trgm'
      and n.nspname = 'public'
  ) then
    alter extension pg_trgm set schema extensions;
  end if;
end;
$$;

-- Re-pin search_path and schema-qualify pg_trgm calls in match_poets().
-- Filters explicitly on similarity >= 0.2 instead of setting the GUC so this
-- function stays valid across all Postgres roles/sessions after relocating pg_trgm.
create or replace function public.match_poets(p_name text)
returns table (id uuid, name_am text, name_en text, bio text, score real)
language sql
stable
security invoker
set search_path = public, extensions, pg_temp
as $$
  with scored as (
    select po.id,
           po.name_am,
           po.name_en,
           po.bio,
           greatest(
             extensions.similarity(po.name_am, p_name),
             extensions.similarity(coalesce(po.name_en, ''), p_name)
           ) as score
    from public.poets po
  )
  select id, name_am, name_en, bio, score
  from scored
  where score >= 0.2
  order by score desc
  limit 3;
$$;

revoke all on function public.match_poets(text) from public;
grant execute on function public.match_poets(text) to authenticated, service_role;

-- Re-pin search_path and schema-qualify pg_trgm calls in search_poems().
create or replace function public.search_poems(
  p_query text,
  p_limit integer default 24
)
returns table (
  id uuid,
  title text,
  body text,
  category_id uuid,
  category_name_am text,
  category_name_en text,
  tags text[],
  attribution_status public.attribution_status,
  poet_id uuid,
  poet_name_am text,
  poet_name_en text,
  created_at timestamptz
)
language sql
stable
security invoker
set search_path = public, extensions, pg_temp
as $$
  with term as (
    select '%' || replace(replace(replace(trim(p_query), E'\\', E'\\\\'), '%', E'\\%'), '_', E'\\_') || '%' as pattern,
           trim(p_query) as plain
  )
  select p.id,
         p.title,
         p.body,
         p.category_id,
         c.name_am as category_name_am,
         c.name_en as category_name_en,
         p.tags,
         p.attribution_status,
         p.poet_id,
         po.name_am as poet_name_am,
         po.name_en as poet_name_en,
         p.created_at
  from public.poems p
  join public.poets po on po.id = p.poet_id
  left join public.categories c on c.id = p.category_id
  cross join term
  where p.attribution_status <> 'disputed'
    and (
      p.title ilike term.pattern escape E'\\'
      or p.body ilike term.pattern escape E'\\'
      or coalesce(c.name_am, '') ilike term.pattern escape E'\\'
      or coalesce(c.name_en, '') ilike term.pattern escape E'\\'
      or coalesce(array_to_string(p.tags, ' '), '') ilike term.pattern escape E'\\'
      or po.name_am ilike term.pattern escape E'\\'
      or coalesce(po.name_en, '') ilike term.pattern escape E'\\'
    )
  order by greatest(
    extensions.similarity(p.title, term.plain),
    extensions.similarity(p.body, term.plain),
    extensions.similarity(po.name_am, term.plain),
    extensions.similarity(coalesce(po.name_en, ''), term.plain)
  ) desc, p.created_at desc
  limit greatest(1, least(coalesce(p_limit, 24), 100));
$$;

revoke all on function public.search_poems(text, integer) from public;
grant execute on function public.search_poems(text, integer) to anon, authenticated, service_role;

commit;
