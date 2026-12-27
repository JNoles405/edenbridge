#!/usr/bin/env bash
# Builds the field crops, the farm's scarecrow and the crows (see edenbridge_fields.py), in four Blenders at once.
cd "$(dirname "$0")/../.." || exit 1
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}"
run() { "$BLENDER" --background --factory-startup --python-exit-code 1 --python scripts/props/edenbridge_fields.py -- "$@" 2>&1 | grep -E "Error|error:|Traceback|^exported"; }
if [ $# -gt 0 ]; then run "$@"; else for k in 1 2 3 4; do run --part $k/4 & done; wait; fi
