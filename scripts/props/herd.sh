#!/usr/bin/env bash
# Builds the grazing animals of edenbridge_herd.py (small enough for one Blender).
cd "$(dirname "$0")/../.." || exit 1
"${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}" --background --factory-startup --python-exit-code 1 --python scripts/props/edenbridge_herd.py 2>&1 | grep -E "Error|error:|Traceback|^exported"
