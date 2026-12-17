#!/bin/bash
# Bygger alla åtta animehjältar parallellt: bash tools/blender/bygg_alla.sh [namn ...]
cd "$(dirname "$0")/../.."
B="D:/Tools/blender-4.5.15-windows-x64/blender.exe"
python tools/blender/ansikte.py "$@" > /dev/null
N="${@:-rowan mira pell kit fenna bodo aurelia brann}"
for n in $N; do
  ( "$B" -b --python tools/blender/hjalte.py -- $n > "tools/blender/logg_$n.txt" 2>&1; grep -E "EXPORT|Error|Traceback" "tools/blender/logg_$n.txt" | head -3 | sed "s/^/$n: /" ) &
done
wait
