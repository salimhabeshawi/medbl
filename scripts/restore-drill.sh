#!/usr/bin/env bash
# Proves that an encrypted backup can be restored, on this computer only.
#
#   bash scripts/restore-drill.sh <medbl-backup-DATE.sql.gz.age> [private key file]
#
# Needs a running local Supabase stack with all migrations. It never connects to the live
# database, prints only numbers, never writes the decrypted backup to a file, and removes
# its two databases at the end. DRILL_CONTAINER names the local database container.
set -euo pipefail
FILE="${1:?Give the backup file}"
KEY="${2:-$HOME/medbl-backup.key}"
CONTAINER="${DRILL_CONTAINER:-supabase_db_medbl}"
ENGINE="$(command -v podman || command -v docker)"
[ -r "$FILE" ] || { echo "Cannot read the backup $FILE"; exit 1; }
[ -r "$KEY" ] || { echo "Cannot read the key $KEY"; exit 1; }

inside() { "$ENGINE" exec -i -e PGPASSWORD=postgres -e PGHOST=127.0.0.1 -e PGUSER=supabase_admin \
  -e PGOPTIONS="-c client_min_messages=error" "$CONTAINER" "$@" 2> >(grep -v oom_score >&2); }
run() { inside psql -X -q -At -v ON_ERROR_STOP=1 -d "$@"; }
cleanup() {
  run postgres -c "drop database if exists drill_backup with (force)" \
    -c "drop database if exists drill_restored with (force)" >/dev/null 2>&1 || true
}
trap cleanup EXIT
cleanup

prepare() {
  run postgres -c "create database $1 template template0"
  run "$1" -c "drop schema public cascade; create schema extensions;
    create extension \"uuid-ossp\" schema extensions; create extension pgcrypto schema extensions;
    create extension pg_trgm schema extensions; create extension fuzzystrmatch schema extensions"
}

counts() {
  run "$1" -c "select format('select %L || %L || count(*) from %I.%I', schemaname||'.'||tablename, '=', schemaname, tablename)
    from pg_tables where schemaname in ('public','auth') order by 1" \
    | sed 's/$/;/' | run "$1" -f -
}

echo "1/4 Decrypting and reading the backup"
prepare drill_backup
age -d -i "$KEY" "$FILE" | gunzip | run drill_backup --single-transaction -f - >/dev/null
echo "    The backup is complete and readable."

echo "2/4 Building an empty database from the migrations"
prepare drill_restored
# `public` comes from the migrations. `auth` belongs to Supabase, whose live version can be
# newer than the local one, so its structure comes from the backup.
structure() { # database, schema, section
  inside pg_dump -d "$1" --schema="$2" --section="$3" --schema-only | run drill_restored -f - >/dev/null
}
structure drill_backup auth pre-data
run drill_restored -c "grant usage on schema auth to anon, authenticated, service_role"
structure postgres public pre-data
structure drill_backup auth post-data
structure postgres public post-data

echo "3/4 Moving the data over"
# Replica mode: triggers must not create profiles or numbers a second time.
run drill_restored -c "alter database drill_restored set session_replication_role = replica;"
# pg_dump warns that copies of poems point at other poems; replica mode allows that.
inside pg_dump -d drill_backup --data-only --schema=public --schema=auth \
  2> >(grep -vE "^pg_dump: (warning: there are circular|detail|hint)" >&2) \
  | run drill_restored --single-transaction -f - >/dev/null
run drill_restored -c "alter database drill_restored reset session_replication_role;"

echo "4/4 Comparing"
BEFORE="$(counts drill_backup)"; AFTER="$(counts drill_restored)"
MISSING="$(comm -23 <(sort <<<"$BEFORE") <(sort <<<"$AFTER"))"
[ -z "$MISSING" ] || { echo "FAILED, these tables differ:"; echo "$MISSING"; exit 1; }
grep -E '^(auth\.users|public\.(profiles|poets|poems|poem_submissions|favorites|reports|categories|audit_log))=' <<<"$AFTER" | sed 's/^/    /;s/=/: /'

check() { # description, query that must answer t
  [ "$(run drill_restored -c "$2" | tail -1)" = t ] && echo "    ok: $1" || { echo "    FAILED: $1"; exit 1; }
}
check "every account has a profile" \
  "select not exists (select from auth.users u left join public.profiles p on p.id = u.id where p.id is null)"
check "every poem has its poet" \
  "select not exists (select from public.poems p left join public.poets o on o.id = p.poet_id where o.id is null)"
check "the next poem gets a free number" \
  "select coalesce(max(poem_number), 0) < nextval('public.poems_poem_number_seq') from public.poems"
check "visitors can read poems" \
  "set role anon; select count(*) >= 0 from public.poems"
check "nobody can write poems directly" \
  "select not has_table_privilege('anon', 'public.poems', 'insert') and not has_table_privilege('authenticated', 'public.poems', 'insert')"
check "row-level security is on for every table" \
  "select bool_and(relrowsecurity) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'"
echo "PASSED: $(basename "$FILE") can be restored."
