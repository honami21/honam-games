#!/bin/bash
# twice.sh 표 루트 장면묶음… : 묶음마다 따로 띄워 함께 기다린다
export TAG=$1 ROOT=$2; shift 2; cd /tmp/w; for s in "$@"; do timeout 170 node play.js twice.js 1280 720 1 '' "$s" > "c_${TAG}_${s//,/_}.log" 2>&1 & done; wait; for s in "$@"; do echo "== $s"; tail -n 6 "c_${TAG}_${s//,/_}.log"; done
