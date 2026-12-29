#!/bin/sh
cd "$(dirname "$0")"
npx --no-install supabase db reset >"${TMPDIR:-/tmp}/kiln-reset.log" 2>&1 || { tail -20 "${TMPDIR:-/tmp}/kiln-reset.log"; exit 1; }
out=$(docker exec -i supabase_db_kiln-city psql -U postgres -d postgres -X -q -A -t < supabase/tests/game.test.sql 2>&1)
echo "$out" | grep -vE '^ok |^$' | head -${1:-30}
echo "$out" | grep -c '^ok '
