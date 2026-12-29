#!/bin/sh
# Everything that has to be green before a commit on main: npm run check. It goes by how each part ends, so one that breaks off is not green either.
mkdir -p .shots
part() { name=$1; shift; if "$@" > ".shots/check-$name.txt" 2>&1; then echo "green  $name"; else echo "RED    $name"; grep -E "BAD|OVER|FAIL|rror|expected" ".shots/check-$name.txt" | head -12; exit 1; fi; }
part types npx tsc --noEmit
part chromium node scripts/live.mjs
part webkit node scripts/live.mjs webkit
part pace node scripts/pace.mjs
part large node scripts/pace.mjs large
part dash node scripts/pace.mjs dash
part scale node scripts/scale.mjs
part swell node scripts/swell.mjs
part turns node scripts/turns.mjs
part calm node scripts/calm.mjs
part shape node scripts/shape.mjs
part first node scripts/first.mjs --check
part tests npx vitest run --maxWorkers=4
echo "ALL GREEN"
