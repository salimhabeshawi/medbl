-- Find poems by the letter their lines end with: the rhyme (ቤት) of Amharic verse.
-- Endings are exact syllables (ና and ን do not rhyme), folded by
-- normalize_amharic() like everything else, and grouped under first_fidel().

-- The last letter of every line, with the number of lines it closes. A line
-- that ends with anything but a fidel is left out.
create function public.line_endings(p_body text)
returns table (letter text, line_count integer)
language sql
immutable
parallel safe
set search_path = ''
as $$
  select e.letter, count(*)::integer
  from regexp_split_to_table(coalesce(p_body, ''), '[\r\n]+') l(line)
  cross join lateral (select right(public.normalize_amharic(l.line), 1) as letter) e
  where ascii(e.letter) between x'1200'::int and x'135A'::int
  group by e.letter;
$$;

create table public.poem_line_endings (
  poem_id uuid not null references public.poems (id) on delete cascade,
  letter text not null,
  line_count integer not null check (line_count > 0),
  primary key (letter, poem_id)
);
create index poem_line_endings_poem_idx on public.poem_line_endings (poem_id);

-- Derived data: only the trigger writes it, only the functions below read it.
alter table public.poem_line_endings enable row level security;
revoke all on public.poem_line_endings from public, anon, authenticated;

create function public.sync_line_endings()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  delete from public.poem_line_endings where poem_id = new.id;
  insert into public.poem_line_endings (poem_id, letter, line_count)
  select new.id, e.letter, e.line_count from public.line_endings(new.body) e;
  return null;
end;
$$;
revoke execute on function public.sync_line_endings() from public, anon, authenticated;

create trigger poems_sync_line_endings after insert or update of body on public.poems
  for each row execute function public.sync_line_endings();

insert into public.poem_line_endings (poem_id, letter, line_count)
select p.id, e.letter, e.line_count from public.poems p cross join lateral public.line_endings(p.body) e;

-- Every ending in use, the letter it is filed under, and how many poems have it.
create function public.browse_line_endings()
returns table (letter text, family text, poem_count bigint)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select g.letter, public.first_fidel(g.letter), g.n
  from (select letter, count(*) as n from public.poem_line_endings group by letter) g
  order by g.letter;
$$;

-- Poems with lines ending in the letter, those with most such lines first, and
-- the first few of the lines as written.
create function public.list_poems_by_line_ending(
  p_letter text, p_limit integer default 24, p_offset integer default 0
)
returns table (
  id uuid, poem_number integer, slug text, title text, opening text, poet_name_am text,
  lines text[], line_count integer, total_count bigint
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with wanted as (
    select right(public.normalize_amharic(left(p_letter, 10)), 1) as letter
  ),
  page as (
    select e.poem_id, e.letter, e.line_count, p.poem_number, count(*) over () as total
    from public.poem_line_endings e
    join wanted w on w.letter = e.letter
    join public.poems p on p.id = e.poem_id
    order by e.line_count desc, p.poem_number
    limit greatest(1, least(coalesce(p_limit, 24), 50))
    offset greatest(coalesce(p_offset, 0), 0)
  )
  select p.id, p.poem_number, p.slug, p.title, left(p.body, 200), po.name_am,
    array(
      select btrim(l.line)
      from regexp_split_to_table(p.body, '[\r\n]+') with ordinality l(line, place)
      where right(public.normalize_amharic(l.line), 1) = page.letter
      order by l.place
      limit 4
    ),
    page.line_count, page.total
  from page
  join public.poems p on p.id = page.poem_id
  join public.poets po on po.id = p.poet_id
  order by page.line_count desc, page.poem_number;
$$;
alter function public.list_poems_by_line_ending(text, integer, integer) set statement_timeout = '5s';

revoke execute on function public.line_endings(text) from public;
revoke execute on function public.browse_line_endings() from public;
revoke execute on function public.list_poems_by_line_ending(text, integer, integer) from public;
grant execute on function public.line_endings(text) to anon, authenticated, service_role;
grant execute on function public.browse_line_endings() to anon, authenticated, service_role;
grant execute on function public.list_poems_by_line_ending(text, integer, integer) to anon, authenticated, service_role;
