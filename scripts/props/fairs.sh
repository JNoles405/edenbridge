#!/usr/bin/env bash
# Builds the fair stalls and district signs in two Blenders at once (see edenbridge_fairs.py).
cd "$(dirname "$0")/../.." || exit 1
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}"
pids=()
for k in 1 2; do
  "$BLENDER" --background --factory-startup --python-exit-code 1 --python scripts/props/edenbridge_fairs.py -- --part "$k/2" 2>&1 | grep -E "Error|error:|Traceback|^exported" &
  pids+=($!)
done
wait "${pids[@]}"
