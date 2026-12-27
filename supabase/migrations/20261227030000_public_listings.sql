-- Listings for category pages, browse hubs, and sitemaps. Published poems only,
-- totals only: view counters are used for ordering and never returned per day.

create function public.list_public_poems(
  p_sort text default 'date_desc', p_limit integer default 12, p_offset integer default 0,
  p_query text default null, p_category_id uuid default null, p_tag text default null,
  p_letter text default null
)
returns table (
  id uuid, poem_number integer, slug text, title text, body text,
  category_id uuid, category_slug text, category_name_am text, category_name_en text,
  tags text[], attribution_status public.attribution_status,
  poet_id uuid, poet_slug text, poet_name_am text, poet_name_en text,
  view_count integer, created_at timestamptz, like_count bigint, total_count bigint
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with term as (
    select nullif(replace(n, ' ', ''), '') as q, n
    from (select public.normalize_amharic(left(p_query, 1000)) as n) x
  ),
  likes as (
    select poem_id, count(*) as n from public.favorites group by poem_id
  ),
  recent as (
    select poem_id, sum(views) as n from public.poem_view_daily
    where p_sort = 'views_month'
      and day > (now() at time zone 'Africa/Addis_Ababa')::date - 30
    group by poem_id
  ),
  -- Rank ids only; the poems themselves are read for one page.
  page as (
    select p.id, coalesce(l.n, 0) as likes, count(*) over () as total,
      row_number() over (order by
        case when p_sort = 'date_asc' then p.created_at end asc,
        case when p_sort in ('alphabetical', 'letter') then p.search_title end asc,
        case when p_sort in ('likes_desc', 'loved') then coalesce(l.n, 0) end desc,
        case when p_sort = 'likes_asc' then coalesce(l.n, 0) end asc,
        case when p_sort = 'views_month' then r.n end desc,
        p.created_at desc, p.id) as place
    from public.poems p
    left join likes l on l.poem_id = p.id
    left join recent r on r.poem_id = p.id
    cross join term
    where (p_category_id is null or p.category_id = p_category_id)
      and (p_tag is null or p.tags @> array[p_tag]::text[])
      and (p_letter is null or p.first_fidel = p_letter)
      and (p_sort <> 'views_month' or r.n > 0)
      and (p_sort <> 'loved' or l.n > 0)
      and (term.q is null
        or p.search_compact like '%' || term.q || '%'
        or p.search_text like '%' || term.n || '%')
    order by place
    limit greatest(1, least(coalesce(p_limit, 12), 100))
    offset greatest(coalesce(p_offset, 0), 0)
  )
  select p.id, p.poem_number, p.slug, p.title, p.body,
    p.category_id, c.slug, c.name_am, c.name_en, p.tags, p.attribution_status,
    p.poet_id, po.slug, po.name_am, po.name_en, p.view_count, p.created_at,
    page.likes::bigint, page.total::bigint
  from page
  join public.poems p on p.id = page.id
  join public.poets po on po.id = p.poet_id
  left join public.categories c on c.id = p.category_id
  order by page.place;
$$;

create function public.list_public_poets(
  p_sort text default 'poems_desc', p_query text default null, p_letter text default null,
  p_limit integer default 12, p_offset integer default 0
)
returns table (id uuid, slug text, name_am text, name_en text, verified boolean,
  poems_count bigint, likes_count bigint, total_count bigint)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with term as (
    select nullif(public.compact_amharic(left(p_query, 200)), '') as q
  ),
  likes as (
    select poem_id, count(*) as n from public.favorites group by poem_id
  ),
  stats as (
    select po.id, po.slug, po.name_am, po.name_en, po.verified, po.search_name,
      count(p.id) as poems, coalesce(sum(l.n), 0)::bigint as likes,
      coalesce(sum(p.view_count), 0) as views
    from public.poets po
    cross join term
    left join public.poems p on p.poet_id = po.id
    left join likes l on l.poem_id = p.id
    where (term.q is null or replace(po.search_name, ' ', '') like '%' || term.q || '%')
      and (p_letter is null or po.first_fidel = p_letter)
    group by po.id
  )
  select s.id, s.slug, s.name_am, s.name_en, s.verified, s.poems, s.likes, count(*) over ()
  from stats s
  where p_letter is null or s.poems > 0
  order by
    case when p_sort = 'poems_desc' then s.poems end desc,
    case when p_sort = 'poems_asc' then s.poems end asc,
    case when p_sort = 'likes_desc' then s.likes end desc,
    case when p_sort = 'likes_asc' then s.likes end asc,
    case when p_sort = 'views_desc' then s.views end desc,
    s.search_name, s.id
  limit greatest(1, least(coalesce(p_limit, 12), 100))
  offset greatest(coalesce(p_offset, 0), 0);
$$;

-- Letters that have something to show, for the alphabetical index.
create function public.browse_letters()
returns table (kind text, letter text, item_count bigint)
language sql
stable
set search_path = public, pg_temp
as $$
  select 'poems', first_fidel, count(*) from public.poems group by first_fidel
  union all
  select 'poets', po.first_fidel, count(*) from public.poets po
  where exists (select 1 from public.poems p where p.poet_id = po.id)
  group by po.first_fidel;
$$;

create function public.list_public_categories()
returns table (id uuid, slug text, name_am text, name_en text, description_am text, poem_count bigint)
language sql
stable
set search_path = public, pg_temp
as $$
  select c.id, c.slug, c.name_am, c.name_en, c.description_am,
    (select count(*) from public.poems p where p.category_id = c.id)
  from public.categories c
  order by 6 desc, c.name_am;
$$;

-- Poets who write about the same subjects.
create function public.get_related_poets(p_poet_id uuid, p_limit integer default 4)
returns table (id uuid, slug text, name_am text, name_en text, poem_count bigint)
language sql
stable
set search_path = public, pg_temp
as $$
  select po.id, po.slug, po.name_am, po.name_en, count(*)
  from public.poems p
  join public.poets po on po.id = p.poet_id
  where p.poet_id <> p_poet_id
    and p.category_id in (select category_id from public.poems where poet_id = p_poet_id)
  group by po.id
  order by 5 desc, po.name_am
  limit greatest(1, least(coalesce(p_limit, 4), 12));
$$;

-- One JSON value per file, because the REST API caps the number of rows.
-- Copies of another poem and empty poets or categories are left out.
create function public.sitemap_entries(p_kind text, p_page integer default 1, p_size integer default 5000)
returns jsonb
language sql
stable
set search_path = public, pg_temp
as $$
  with bounds as (
    select greatest(1, least(coalesce(p_size, 5000), 10000)) as size,
           greatest(1, coalesce(p_page, 1)) as page
  ),
  entries as (
    select p.poem_number::bigint as ord, p.poem_number as number, p.slug, p.updated_at
    from public.poems p
    where p_kind = 'poems' and p.canonical_poem_id is null
    union all
    select row_number() over (order by po.created_at, po.id), null, po.slug,
      greatest(po.updated_at, max(p.updated_at))
    from public.poets po join public.poems p on p.poet_id = po.id
    where p_kind = 'poets'
    group by po.id
    union all
    select row_number() over (order by c.created_at, c.id), null, c.slug,
      greatest(c.updated_at, max(p.updated_at))
    from public.categories c join public.poems p on p.category_id = c.id
    where p_kind = 'categories'
    group by c.id
  ),
  page as (
    select * from entries order by ord
    limit (select size from bounds) offset (select (page - 1) * size from bounds)
  )
  select jsonb_build_object(
    'total', (select count(*) from entries),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
      'number', number, 'slug', slug, 'updated_at', updated_at) order by ord) from page), '[]'::jsonb));
$$;

do $do$
declare
  f text;
begin
  foreach f in array array[
    'public.list_public_poems(text, integer, integer, text, uuid, text, text)',
    'public.list_public_poets(text, text, text, integer, integer)',
    'public.browse_letters()',
    'public.list_public_categories()',
    'public.get_related_poets(uuid, integer)',
    'public.sitemap_entries(text, integer, integer)'
  ] loop
    execute 'revoke execute on function ' || f || ' from public';
    execute 'grant execute on function ' || f || ' to anon, authenticated, service_role';
  end loop;
end;
$do$;
alter function public.list_public_poems(text, integer, integer, text, uuid, text, text)
  set statement_timeout = '5s';
