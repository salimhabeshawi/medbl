-- Readable, stable public URLs, real "last changed" dates, and duplicate marks.
-- Additive: the previous app version keeps working on this schema.

-- URL-safe text: letters and digits joined by hyphens, in the original script.
create or replace function public.url_slug(p_text text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select btrim(regexp_replace(
    regexp_replace(
      lower(normalize(coalesce(p_text, ''), nfd)),
      '[\u0300-\u036F\u135D-\u135F\u200B-\u200F\uFEFF''’‘ʼ`]', '', 'g'),
    '[^0-9a-z\u1200-\u135A\u1369-\u137C\u1380-\u138F]+', '-', 'g'), '-');
$$;

-- A poem without a real title is shown under its first line. Mirrored by
-- displayTitle() in lib/seo/text.ts.
create or replace function public.poem_display_title(p_title text, p_body text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case
    when public.compact_amharic(p_title) in
      ('', 'ርእስአልባ', 'ርእስየለውም', 'ርእስየሌለው', 'ያለርእስ', 'ርእስ', 'untitled', 'notitle')
    then coalesce(
      nullif(left(btrim((regexp_match(p_body, '[^\n]*[^\s\n][^\n]*'))[1]), 200), ''), p_title)
    else p_title
  end;
$$;

-- At most 80 characters. A title that is longer, or has no usable letters,
-- gives a short Latin slug from the poem number and the poet's name instead.
create or replace function public.poem_slug(
  p_title text, p_body text, p_number integer, p_poet_name_en text
)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  with parts as (
    select public.url_slug(public.poem_display_title(p_title, p_body)) as title,
           btrim(left(regexp_replace(public.url_slug(p_poet_name_en), '[^0-9a-z-]', '', 'g'), 60), '-') as poet
  )
  select case
    when title <> '' and char_length(title) <= 80 then title
    when poet <> '' then p_number || '-' || poet
    when title <> '' then btrim(regexp_replace(left(title, 80), '-[^-]*$', ''), '-')
    else 'poem'
  end
  from parts;
$$;

revoke execute on function public.url_slug(text) from public;
revoke execute on function public.poem_display_title(text, text) from public;
revoke execute on function public.poem_slug(text, text, integer, text) from public;
grant execute on function public.url_slug(text) to anon, authenticated, service_role;
grant execute on function public.poem_display_title(text, text) to anon, authenticated, service_role;
grant execute on function public.poem_slug(text, text, integer, text) to anon, authenticated, service_role;

alter table public.poems
  add column slug text,
  add column updated_at timestamptz not null default now(),
  add column canonical_poem_id uuid references public.poems(id) on delete set null,
  add constraint poems_not_own_duplicate check (canonical_poem_id is distinct from id);
alter table public.poets
  add column slug text,
  add column updated_at timestamptz not null default now();
alter table public.categories
  add column slug text,
  add column updated_at timestamptz not null default now(),
  add column description_am text
    constraint categories_description_am_valid check (
      description_am is null or (char_length(description_am) <= 1000
        and description_am !~ '[\x00-\x08\x0B\x0C\x0E-\x1F]'));
comment on column public.poems.canonical_poem_id is
  'Set by a moderator when this poem duplicates an older one.';

create index poems_canonical_poem_id_idx on public.poems (canonical_poem_id)
  where canonical_poem_id is not null;

-- Where a poet or category lived before a moderator changed its slug.
create table public.slug_redirects (
  kind text not null check (kind in ('poet', 'category')),
  old_slug text not null,
  target_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (kind, old_slug)
);
create index slug_redirects_target_idx on public.slug_redirects (target_id);
alter table public.slug_redirects enable row level security;
revoke all on public.slug_redirects from public, anon, authenticated;
grant select on public.slug_redirects to anon, authenticated;
create policy slug_redirects_select_public on public.slug_redirects
  for select to anon, authenticated using (true);

-- A free slug for a poet or category: base, base-2, base-3, ...
create or replace function public.free_slug(p_kind text, p_base text, p_id uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_base text := coalesce(nullif(btrim(left(p_base, 80), '-'), ''), p_kind);
  v_slug text := v_base;
  v_n int := 1;
begin
  -- One at a time, so two poets saved together cannot pick the same slug.
  perform pg_advisory_xact_lock(hashtext('medbl.slug.' || p_kind));
  while exists (select 1 from public.slug_redirects r
                where r.kind = p_kind and r.old_slug = v_slug and r.target_id <> p_id)
     or (p_kind = 'poet' and exists (select 1 from public.poets where slug = v_slug and id <> p_id))
     or (p_kind = 'category' and exists (select 1 from public.categories where slug = v_slug and id <> p_id))
  loop
    v_n := v_n + 1;
    v_slug := left(v_base, 74) || '-' || v_n;
  end loop;
  return v_slug;
end;
$$;

-- Poets and categories: the slug is set once. Only a deliberate change of the
-- slug itself moves it, and the old address keeps redirecting.
create or replace function public.maintain_public_slug()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_kind text := case tg_table_name when 'poets' then 'poet' else 'category' end;
  v_name_am text := to_jsonb(new) ->> 'name_am';
  v_name_en text := to_jsonb(new) ->> 'name_en';
begin
  if tg_op = 'INSERT' then
    new.slug := public.free_slug(v_kind,
      coalesce(nullif(public.url_slug(coalesce(new.slug, v_name_en)), ''), public.url_slug(v_name_am)), new.id);
    return new;
  end if;

  if new.slug is distinct from old.slug and old.slug is not null then
    new.slug := public.url_slug(new.slug);
    if new.slug = '' or char_length(new.slug) > 80 then
      raise exception 'Invalid slug' using errcode = '22023';
    end if;
    if new.slug <> old.slug then
      if public.free_slug(v_kind, new.slug, new.id) <> new.slug then
        raise exception 'This slug is already in use' using errcode = '23505';
      end if;
      delete from public.slug_redirects where kind = v_kind and old_slug = new.slug;
      insert into public.slug_redirects (kind, old_slug, target_id)
      values (v_kind, old.slug, new.id)
      on conflict (kind, old_slug) do update set target_id = excluded.target_id;
    end if;
  end if;

  if (to_jsonb(new) - 'updated_at' - 'search_name' - 'first_fidel')
     is distinct from (to_jsonb(old) - 'updated_at' - 'search_name' - 'first_fidel') then
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create or replace function public.drop_slug_redirects()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  delete from public.slug_redirects where target_id = old.id;
  return old;
end;
$$;

-- Poems: the number identifies the poem, so the slug is only decoration. It is
-- set when the poem is published and does not follow later title corrections.
create or replace function public.maintain_poem_url()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.slug is null then
    new.slug := public.poem_slug(new.title, new.body, new.poem_number,
      (select name_en from public.poets where id = new.poet_id));
  end if;
  if tg_op = 'INSERT' then
    new.updated_at := coalesce(new.created_at, now());
  elsif (new.title, new.body, new.tags, new.poet_id, new.category_id, new.source,
         new.attribution_status, new.canonical_poem_id, new.slug)
     is distinct from
        (old.title, old.body, old.tags, old.poet_id, old.category_id, old.source,
         old.attribution_status, old.canonical_poem_id, old.slug) then
    new.updated_at := now();
  end if;
  return new;
end;
$$;

revoke execute on function public.free_slug(text, text, uuid) from public, anon, authenticated;
revoke execute on function public.maintain_public_slug() from public, anon, authenticated;
revoke execute on function public.drop_slug_redirects() from public, anon, authenticated;
revoke execute on function public.maintain_poem_url() from public, anon, authenticated;

-- Backfill, without filling the audit log with rows nobody edited.
alter table public.poems disable trigger trg_audit_poems;
alter table public.poets disable trigger trg_audit_poets;
alter table public.categories disable trigger trg_audit_categories;

update public.poems p
set updated_at = p.created_at,
    slug = public.poem_slug(p.title, p.body, p.poem_number, po.name_en)
from public.poets po
where po.id = p.poet_id;

do $do$
declare
  r record;
begin
  -- Published poets first, so they get the plain slug.
  for r in
    select po.id, po.name_am, po.name_en, po.created_at
    from public.poets po
    order by (exists (select 1 from public.poems p where p.poet_id = po.id)) desc, po.created_at, po.id
  loop
    update public.poets set updated_at = r.created_at, slug = public.free_slug('poet',
      coalesce(nullif(public.url_slug(r.name_en), ''), public.url_slug(r.name_am)), r.id)
    where id = r.id;
  end loop;
  for r in select id, name_am, name_en, created_at from public.categories order by created_at, id loop
    update public.categories set updated_at = r.created_at, slug = public.free_slug('category',
      coalesce(nullif(public.url_slug(r.name_en), ''), public.url_slug(r.name_am)), r.id)
    where id = r.id;
  end loop;
end;
$do$;

alter table public.poems enable trigger trg_audit_poems;
alter table public.poets enable trigger trg_audit_poets;
alter table public.categories enable trigger trg_audit_categories;

create trigger poems_maintain_url before insert or update on public.poems
  for each row execute function public.maintain_poem_url();
create trigger poets_maintain_slug before insert or update on public.poets
  for each row execute function public.maintain_public_slug();
create trigger categories_maintain_slug before insert or update on public.categories
  for each row execute function public.maintain_public_slug();
create trigger poets_drop_slug_redirects after delete on public.poets
  for each row execute function public.drop_slug_redirects();
create trigger categories_drop_slug_redirects after delete on public.categories
  for each row execute function public.drop_slug_redirects();

alter table public.poems alter column slug set not null;
alter table public.poets alter column slug set not null;
alter table public.categories alter column slug set not null;
create unique index poets_slug_key on public.poets (slug);
create unique index categories_slug_key on public.categories (slug);

-- Staff tools -----------------------------------------------------------------

create or replace function public.set_poet_slug(p_poet_id uuid, p_slug text)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_slug text;
begin
  if not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  update public.poets set slug = coalesce(p_slug, '') where id = p_poet_id returning slug into v_slug;
  if not found then
    raise exception 'Poet not found';
  end if;
  return v_slug;
end;
$$;

create or replace function public.set_category_seo(
  p_category_id uuid, p_slug text, p_description_am text
)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_slug text;
begin
  if not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  update public.categories
  set slug = coalesce(nullif(btrim(p_slug), ''), slug),
      description_am = nullif(btrim(p_description_am), '')
  where id = p_category_id
  returning slug into v_slug;
  if not found then
    raise exception 'Category not found';
  end if;
  return v_slug;
end;
$$;

-- Marks a poem as a copy of an older one, or clears the mark with null. Always
-- points at the original, never at another copy.
create or replace function public.mark_poem_duplicate(p_poem_id uuid, p_canonical_poem_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_target uuid;
begin
  if not public.is_staff() then
    raise exception 'Not authorized' using errcode = '42501';
  end if;
  if p_canonical_poem_id is not null then
    select coalesce(canonical_poem_id, id) into v_target
    from public.poems where id = p_canonical_poem_id;
    if v_target is null then
      raise exception 'Poem not found';
    end if;
    if v_target = p_poem_id then
      raise exception 'A poem cannot be a duplicate of itself' using errcode = '22023';
    end if;
  end if;
  update public.poems set canonical_poem_id = v_target where id = p_poem_id;
  if not found then
    raise exception 'Poem not found';
  end if;
  if v_target is not null then
    update public.poems set canonical_poem_id = v_target where canonical_poem_id = p_poem_id;
  end if;
end;
$$;

revoke execute on function public.set_poet_slug(uuid, text) from public, anon;
revoke execute on function public.set_category_seo(uuid, text, text) from public, anon;
revoke execute on function public.mark_poem_duplicate(uuid, uuid) from public, anon;
grant execute on function public.set_poet_slug(uuid, text) to authenticated;
grant execute on function public.set_category_seo(uuid, text, text) to authenticated;
grant execute on function public.mark_poem_duplicate(uuid, uuid) to authenticated;
