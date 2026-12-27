#!/usr/bin/env bash
# Builds what the games day is played with (edenbridge_gamesday.py).
cd "$(dirname "$0")/../.." || exit 1
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}"
pids=()
for k in 1 2 3; do
  "$BLENDER" --background --factory-startup --python-exit-code 1 --python scripts/props/edenbridge_gamesday.py -- --part "$k/3" 2>&1 </dev/null | grep -E "Error|error:|Traceback|line |^exported" &
  pids+=($!)
done
wait "${pids[@]}"
