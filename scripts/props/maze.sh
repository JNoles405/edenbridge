#!/usr/bin/env bash
# Builds the hedge maze and its pieces.
cd "$(dirname "$0")/../.." || exit 1
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}"
"$BLENDER" --background --factory-startup --python-exit-code 1 --python scripts/props/edenbridge_maze.py -- "$@" 2>&1 </dev/null | grep -E "Error|error:|Traceback|line |^exported"
