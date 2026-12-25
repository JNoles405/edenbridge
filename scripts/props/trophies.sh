#!/usr/bin/env bash
# Builds the trophy hall, its room and the trophies in four Blenders at once (see edenbridge_trophies.py).
cd "$(dirname "$0")/../.." || exit 1
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}"
pids=()
for k in 1 2 3 4; do
  "$BLENDER" --background --factory-startup --python-exit-code 1 --python scripts/props/edenbridge_trophies.py -- --part "$k/4" 2>&1 | grep -E "Error|error:|Traceback|^exported" &
  pids+=($!)
done
wait "${pids[@]}"
