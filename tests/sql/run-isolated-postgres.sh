#!/usr/bin/env bash
# Run from repository root. Requires Docker; never uses an external database.
set -euo pipefail
name="epa-sql-test-$(date +%s)-$$"
docker run --rm -d --name "$name" --network none -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16 >/dev/null
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
for i in $(seq 1 60); do
  if docker exec "$name" pg_isready -U postgres >/dev/null 2>&1 && docker exec "$name" psql -U postgres -Atqc 'SELECT 1' >/dev/null 2>&1; then break; fi
  sleep 1
done
sql() { docker exec -i "$name" psql -X -U postgres -v ON_ERROR_STOP=1 "$@"; }
sql < tests/sql/invoice-identity-unique-demo.sql
sql < tests/sql/cuit-check-demo.sql
sql < tests/sql/role-projection-demo.sql
# Independent committed fixture for two concurrent sessions.
sql <<'SQL'
CREATE SCHEMA race_demo;
CREATE TABLE race_demo.identity (
 issuer text NOT NULL, kind text NOT NULL, point integer NOT NULL, number integer NOT NULL,
 UNIQUE(issuer,kind,point,number)
);
SQL
# Both sessions attempt the same synthetic identity; one must lose.
attempt() {
  sql -Atq <<'SQL'
BEGIN;
INSERT INTO race_demo.identity VALUES ('synthetic','FA',1,123);
SELECT pg_sleep(2);
COMMIT;
SQL
}
tmp=$(mktemp -d)
trap 'docker rm -f "$name" >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT
attempt >"$tmp/a" 2>&1 & a=$!
attempt >"$tmp/b" 2>&1 & b=$!
ra=0; rb=0
wait "$a" || ra=$?
wait "$b" || rb=$?
if [[ "$ra" == 0 && "$rb" != 0 ]]; then loser=b
elif [[ "$rb" == 0 && "$ra" != 0 ]]; then loser=a
else cat "$tmp/a" "$tmp/b"; exit 1; fi
grep -q 'duplicate key value violates unique constraint' "$tmp/$loser"
[[ "$(sql -Atqc 'SELECT count(*) FROM race_demo.identity')" == 1 ]]
echo 'PASS: both SQL prototypes and concurrent uniqueness fixture'
