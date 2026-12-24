begin;
select plan(15);

-- 1. All public tables have RLS enabled
select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0,
  'Every table in public schema has RLS enabled'
);

-- 2. Poems has NO INSERT grant for anon or authenticated
select is(
  has_table_privilege('anon', 'public.poems', 'INSERT'),
  false,
  'anon cannot INSERT into poems'
);
select is(
  has_table_privilege('authenticated', 'public.poems', 'INSERT'),
  false,
  'authenticated cannot INSERT into poems'
);

-- 3. No TRUNCATE / REFERENCES / TRIGGER grants on public tables for anon/authenticated
select is(
  (select count(*)::int from information_schema.role_table_grants
   where table_schema = 'public'
     and grantee in ('anon', 'authenticated')
     and privilege_type in ('TRUNCATE', 'REFERENCES', 'TRIGGER')),
  0,
  'No TRUNCATE, REFERENCES, or TRIGGER grants remain on public tables'
);

-- 4. rate_limits and audit_log are locked down
select is(
  has_table_privilege('anon', 'public.rate_limits', 'SELECT'),
  false,
  'anon cannot SELECT rate_limits'
);
select is(
  has_table_privilege('anon', 'public.audit_log', 'SELECT'),
  false,
  'anon cannot SELECT audit_log'
);
select is(
  has_table_privilege('authenticated', 'public.audit_log', 'INSERT'),
  false,
  'authenticated cannot INSERT audit_log directly'
);
select is(
  has_table_privilege('authenticated', 'public.audit_log', 'DELETE'),
  false,
  'authenticated cannot DELETE audit_log directly'
);

-- 5. Privileged / trigger / staff functions are not executable by anon
select is(
  has_function_privilege('anon', 'public.handle_new_user()', 'EXECUTE'),
  false,
  'anon cannot execute handle_new_user'
);
select is(
  case when to_regprocedure('public.rls_auto_enable()') is null then false
       else has_function_privilege('anon', 'public.rls_auto_enable()', 'EXECUTE')
  end,
  false,
  'anon cannot execute rls_auto_enable'
);
select is(
  has_function_privilege('anon', 'public.ban_user(uuid, text)', 'EXECUTE'),
  false,
  'anon cannot execute ban_user'
);
select is(
  has_function_privilege('anon', 'public.set_user_role(uuid, user_role)', 'EXECUTE'),
  false,
  'anon cannot execute set_user_role'
);
select is(
  has_function_privilege('anon', 'public.delete_my_account()', 'EXECUTE'),
  false,
  'anon cannot execute delete_my_account'
);
select is(
  has_function_privilege('anon', 'public.export_my_data()', 'EXECUTE'),
  false,
  'anon cannot execute export_my_data'
);

-- 6. RPC limit clamping check on recommendations
select ok(
  (select count(*) <= 24 from public.get_recommended_same_poet(
    '00000000-0000-0000-0000-000000000000'::uuid, 1000000)),
  'get_recommended_same_poet clamps huge p_limit safely'
);

select * from finish();
rollback;
