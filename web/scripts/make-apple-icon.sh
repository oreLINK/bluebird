#!/usr/bin/env bash
# Rebuild the home-screen icons of web/public from their SVG sources:
#   apple-touch-icon.png (180 px, iOS) and icon-192.png, icon-512.png (the web
#   app manifest) from scripts/apple-touch-icon.svg; icon-maskable-512.png
#   (Android crops it to its own shape) from scripts/icon-maskable.svg.
# Headless Chrome renders each at 1024 px, then sips (macOS) scales it down.
# Run it after changing the logo mark.
#   CHROME=/path/to/chrome web/scripts/make-apple-icon.sh
set -euo pipefail
cd "$(dirname "$0")/.."

CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

render() { # render <source.svg> <out.png>: a 1024 px PNG of the SVG
  cp "$1" "$tmp/icon.svg"
  cat > "$tmp/icon.html" <<'HTML'
<!doctype html>
<html><body style="margin:0"><img src="icon.svg" width="1024" height="1024" style="display:block"></body></html>
HTML
  "$CHROME" --headless --disable-gpu --hide-scrollbars --window-size=1024,1024 \
    --screenshot="$2" "file://$tmp/icon.html" >/dev/null 2>&1
}

render scripts/apple-touch-icon.svg "$tmp/any.png"
render scripts/icon-maskable.svg "$tmp/maskable.png"
sips -z 180 180 "$tmp/any.png" --out public/apple-touch-icon.png >/dev/null
sips -z 192 192 "$tmp/any.png" --out public/icon-192.png >/dev/null
sips -z 512 512 "$tmp/any.png" --out public/icon-512.png >/dev/null
sips -z 512 512 "$tmp/maskable.png" --out public/icon-maskable-512.png >/dev/null
echo "Wrote web/public/apple-touch-icon.png, icon-192.png, icon-512.png, icon-maskable-512.png"
