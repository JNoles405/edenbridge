#!/usr/bin/env bash
# Renders the emblem twice (whole, and a bolder cut for the browser tab), then cuts every icon size.
cd "$(dirname "$0")/../.." || exit 1
BLENDER="${BLENDER:-/c/Program Files/Blender Foundation/Blender 4.5/blender.exe}"
T=$(mktemp -d); command -v cygpath > /dev/null && T=$(cygpath -m "$T")
run() { "$BLENDER" --background --factory-startup --python-exit-code 1 --python scripts/props/edenbridge_icon.py -- "$@" 2>&1 | grep -E "Error|error:|Traceback|^exported"; }
run --out "$T/emblem.png" --size 1024 & run --out "$T/small.png" --size 512 --small & wait
node scripts/icons.mjs "$T/emblem.png" "$T/small.png"
