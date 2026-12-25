-- Super admin role, step 1 of 3: the enum value ONLY.
-- Postgres cannot use a new enum value in the transaction that adds it, so
-- nothing else may live in this file.
alter type public.user_role add value if not exists 'super_admin';
