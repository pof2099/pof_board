#!/bin/bash
# pof – iPhone-App bauen und aufs angeschlossene iPhone spielen.
# Aufruf am Mac:  bash ~/Desktop/Claude/pof_iPhone_App/ios/aufs_iphone.sh
set -euo pipefail
cd "$(dirname "$0")"
BUNDLE=io.github.pof2099.pof
say(){ printf '\n\033[1m%s\033[0m\n' "$*"; }
fail(){ printf '\n\033[31mSTOPP:\033[0m %s\n' "$*"; exit 1; }

say "1/6 Xcode prüfen"
xcodebuild -version >/dev/null 2>&1 || fail "Xcode fehlt (App Store: Xcode). Ohne Xcode kann keine iPhone-App gebaut werden."
xcodebuild -version | head -1
sudo -n xcodebuild -license check >/dev/null 2>&1 || true

say "2/6 XcodeGen (erzeugt das Xcode-Projekt aus project.yml)"
if ! command -v xcodegen >/dev/null 2>&1; then
  if command -v brew >/dev/null 2>&1; then brew install xcodegen
  else
    mkdir -p "$HOME/Desktop/Claude/werkzeuge" && cd "$HOME/Desktop/Claude/werkzeuge"
    curl -fsSL -o xcodegen.zip https://github.com/yonaskolb/XcodeGen/releases/latest/download/xcodegen.zip
    rm -rf xcodegen && unzip -q -o xcodegen.zip && export PATH="$PWD/xcodegen/bin:$PATH"; cd - >/dev/null
  fi
fi
xcodegen generate --quiet

say "3/6 Entwickler-Team (dein Apple-Account in Xcode)"
TEAM="${POF_TEAM:-}"
if [ -z "$TEAM" ]; then
  TEAM=$(security find-certificate -a -c "Apple Development" -p 2>/dev/null | openssl x509 -noout -subject 2>/dev/null | sed -n 's/.*OU *= *\([A-Z0-9]\{10\}\).*/\1/p' | head -1 || true)
fi
if [ -z "$TEAM" ]; then
  TEAM=$(defaults read com.apple.dt.Xcode IDEProvisioningTeamByIdentifier 2>/dev/null | sed -n 's/.*teamID = \([A-Z0-9]\{10\}\);.*/\1/p' | head -1 || true)
fi
[ -n "$TEAM" ] || fail "Kein Apple-Account in Xcode. Xcode > Einstellungen > Accounts > + > Apple-ID anmelden (kostenlos reicht)."
echo "Team: $TEAM"

say "4/6 iPhone suchen"
xcrun devicectl list devices --json-output /tmp/pof_devices.json >/dev/null 2>&1 || true
UDID=$(/usr/bin/python3 - <<'PY'
import json
try: d=json.load(open('/tmp/pof_devices.json'))
except Exception: d={}
for x in d.get('result',{}).get('devices',[]):
    hw=x.get('hardwareProperties',{}); cp=x.get('connectionProperties',{})
    if hw.get('platform')=='iOS' and hw.get('deviceType') in ('iPhone','iPad') and cp.get('pairingState')=='paired':
        print(hw.get('udid','')); break
PY
)
# Hardware-Kennung (xcodebuild braucht sie, nicht die CoreDevice-ID)
HW=$(xcrun xctrace list devices 2>/dev/null | grep -v Simulator | grep -m1 -E "\(([0-9A-F]{8}-[0-9A-F]{16})\)" | sed -E "s/.*\(([0-9A-F]{8}-[0-9A-F]{16})\).*/\1/")
[ -n "$HW" ] && UDID="$HW"
[ -n "$UDID" ] || fail "Kein iPhone gefunden. iPhone per Kabel anschließen, entsperren und „Diesem Computer vertrauen“ tippen."
echo "iPhone: $UDID"

say "5/6 Bauen und signieren"
xcodebuild -project pof.xcodeproj -scheme pof -configuration Release -sdk iphoneos \
  -destination "id=$UDID" -derivedDataPath build \
  -allowProvisioningUpdates -allowProvisioningDeviceRegistration \
  DEVELOPMENT_TEAM="$TEAM" CODE_SIGN_STYLE=Automatic build -quiet \
  || fail "Bauen fehlgeschlagen (oft: Entwicklermodus am iPhone aus – Einstellungen > Datenschutz & Sicherheit > Entwicklermodus)."

say "6/6 Aufs iPhone spielen und starten"
APP=build/Build/Products/Release-iphoneos/pof.app
xcrun devicectl device install app --device "$UDID" "$APP"
xcrun devicectl device process launch --device "$UDID" "$BUNDLE" >/dev/null 2>&1 \
  || echo "Installiert. Beim ersten Mal am iPhone: Einstellungen > Allgemein > VPN & Geräteverwaltung > deinem Entwickler vertrauen, dann pof öffnen."
say "Fertig: pof ist auf dem iPhone."
