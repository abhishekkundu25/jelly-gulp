#!/bin/sh
# What hands of code meet and find, a process for each level and hand: sh scripts/finds.sh [runs] [level's finds, ...]
runs=${1:-10}; [ $# -gt 0 ] && shift; [ $# -eq 0 ] && set -- golden-shrimp,clams-pearl bottle-ship,twin
mkdir -p .shots; rm -f .shots/finds-*.txt
for ids in "$@"; do for name in good middle beginner; do node tests/finds.ts "$runs" $name "$ids" > ".shots/finds-$ids-$name.txt" 2>&1 & done; done; wait; sort .shots/finds-*.txt
