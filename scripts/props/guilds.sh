#!/usr/bin/env bash
# Builds the bank, the pottery and the vineyard, a Blender for each.
cd "$(dirname "$0")/../.." || exit 1
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}"
pids=()
for k in bank pottery vineyard; do
  "$BLENDER" --background --factory-startup --python-exit-code 1 --python scripts/props/edenbridge_guilds.py -- "$k" "${k}_2" "${k}_3" 2>&1 </dev/null | grep -E "Error|error:|Traceback|line |^exported" &
  pids+=($!)
done
wait "${pids[@]}" || true
