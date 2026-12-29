#!/bin/sh
# The three places as hands of code meet them, one process for each hand: sh scripts/places.sh [runs] [hands ...]
runs=${1:-12}; [ $# -gt 0 ] && shift
mkdir -p .shots; [ $# -eq 0 ] && set -- good middle beginner first
for name in "$@"; do node tests/places.ts "$runs" "$name" > ".shots/places-$name.txt" 2>&1 & done
wait; for name in "$@"; do cat ".shots/places-$name.txt"; done
