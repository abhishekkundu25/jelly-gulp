#!/bin/sh
# Everything that has to be green before a commit on main: npm run check. It goes by how each part ends, so one that breaks off is not green either.
# What measures time runs alone. All that lets the time stand still does not mind company and runs side by side.
mkdir -p .shots; rm -f .shots/red
part() { name=$1; shift; if "$@" > ".shots/check-$name.txt" 2>&1; then echo "green  $name"; else echo "RED    $name"; echo "$name" >> .shots/red; grep -E "BAD|OVER|FAIL|rror|expected" ".shots/check-$name.txt" | head -12; fi; }
stop() { [ ! -f .shots/red ] || exit 1; }
part types npx tsc --noEmit; stop
part pace node scripts/pace.mjs
part large node scripts/pace.mjs large
part dash node scripts/pace.mjs dash
part chromium node scripts/live.mjs
part webkit node scripts/live.mjs webkit; stop
part scale node scripts/scale.mjs & part line node scripts/line.mjs & part reload node scripts/reload.mjs & part publish node scripts/publish.mjs & part small node scripts/small.mjs & part swell node scripts/swell.mjs & part turns node scripts/turns.mjs & part words node scripts/words.mjs & part first node scripts/first.mjs --check & part shelf node scripts/shelf.mjs & part seen node scripts/seen.mjs & wait
part firsts node scripts/firsts.mjs & part crossing node scripts/crossing.mjs & part calm node scripts/calm.mjs & part shape node scripts/shape.mjs & part tests npx vitest run --maxWorkers=4 & wait
stop; echo "ALL GREEN"
