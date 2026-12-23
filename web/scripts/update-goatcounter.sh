#!/usr/bin/env bash
# Refresh the self-hosted copy of GoatCounter's count.js (ISC licence),
# web/public/vendor/goatcounter/count.js, from https://gc.zgo.at/count.js.
#
# The site serves its own copy, so no third-party script runs on Bluebird
# (only the counting request goes to goatcounter.com). The copy is kept
# byte for byte: src/lib/analytics.test.ts checks its SHA-384 against
# COUNT_JS_SHA384. After running this script:
#   1. read the diff (git diff public/vendor/goatcounter/count.js): what
#      does the new version send? The privacy page (`audience` section of
#      config/pages.yaml) must still describe it;
#   2. paste the printed hash into COUNT_JS_SHA384, and the date into
#      COUNT_JS_FETCHED, in src/lib/analytics.test.ts;
#   3. npm test, npm run build.
set -euo pipefail
cd "$(dirname "$0")/.."

dest=public/vendor/goatcounter/count.js
tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT

curl -sSfL https://gc.zgo.at/count.js -o "$tmp"
if ! head -n 2 "$tmp" | grep -q 'ISC license'; then
  echo "The downloaded file has no ISC licence header: not copied." >&2
  exit 1
fi
mv "$tmp" "$dest"
trap - EXIT

echo "Copied to $dest"
echo "COUNT_JS_SHA384 = 'sha384-$(openssl dgst -sha384 -binary "$dest" | openssl base64 -A)'"
echo "COUNT_JS_FETCHED = '$(date -u +%Y-%m-%d)'"
