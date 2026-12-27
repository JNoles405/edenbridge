#!/usr/bin/env bash
# Builds what lies under the town (edenbridge_under.py).
cd "$(dirname "$0")/../.." || exit 1
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}"
pids=()
for k in 1 2 3; do
  "$BLENDER" --background --factory-startup --python-exit-code 1 --python scripts/props/edenbridge_under.py -- --part "$k/3" 2>&1 </dev/null | grep -E "Error|error:|Traceback|line |^exported" &
  pids+=($!)
done
wait "${pids[@]}"
