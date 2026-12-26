#!/bin/bash
# bauen.sh [hell warm dunkel gutschein]: Raumbilder und Gutschein für den Shop neu rechnen, nach store/img/. Etwa 5 Minuten auf dem M3 Pro.
# Probe: BREITE=800 SPP=64 tools/raumbilder/bauen.sh hell   (Zwischenstände liegen in $ARB)
set -e; cd "$(dirname "$0")"; REPO=$(cd ../.. && pwd); ARB=${ARB:-${TMPDIR:-/tmp}/pof_raumbilder}; mkdir -p "$ARB/tex"
PY=${PY:-$HOME/Library/Caches/pof_reels/venv/bin/python}; BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}; export TEX="$ARB/tex" PYTHONDONTWRITEBYTECODE=1
"$PY" texturen.py "$TEX" "$REPO/web/img/ig/DbIBk01lEzd_01.jpg"
for a in ${@:-hell warm dunkel gutschein}; do
  if [ $a = gutschein ]; then s="gutschein.py -- $ARB/$a"; z=gutschein.jpg; else s="raum.py -- $a $ARB/$a"; z=raum_$a.jpg; fi
  "$BLENDER" -b --factory-startup -P $s 2>&1 | grep -E "^FERTIG|Error|Traceback" | grep -v "Not freed"
  "$PY" mischen.py "$ARB/$a" $a "${ZIEL:-$REPO/store/img}/$z"
done
