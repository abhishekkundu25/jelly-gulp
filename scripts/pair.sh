#!/bin/sh
# The same play with today's fish above and with 0.5 or another number below: sh scripts/pair.sh <play> <from> <to> [every] [columns] [size] [jelly]
for j in 0 ${7:-0.5}; do node scripts/bench.mjs $1 --from $2 --to $3 --every ${4:-50} --columns ${5:-8} --size ${6:-640x480} --jelly $j --name $1$j & done; wait
node scripts/side.mjs .shots/$1-pair.jpg 1 1980 .shots/${1}0.jpg .shots/${1}${7:-0.5}.jpg
