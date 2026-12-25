#!/usr/bin/env bash
# Builds the props of the things that dress a town in four Blenders at once.
cd "$(dirname "$0")/../.." || exit 1
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}"
pids=()
for k in 1 2 3 4; do
  "$BLENDER" --background --factory-startup --python-exit-code 1 --python scripts/props/edenbridge_looks.py -- --part "$k/4" 2>&1 </dev/null | grep -E "Error|error:|Traceback|line |^exported" &
  pids+=($!)
done
wait "${pids[@]}"
