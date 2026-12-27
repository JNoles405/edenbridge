#!/usr/bin/env bash
# Builds the lantern market's stalls and pole (see edenbridge_lantern.py).
cd "$(dirname "$0")/../.." || exit 1
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}"
"$BLENDER" --background --factory-startup --python-exit-code 1 --python scripts/props/edenbridge_lantern.py -- "$@" 2>&1 | grep -E "Error|error:|Traceback|^exported"
