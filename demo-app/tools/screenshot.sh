#!/usr/bin/env bash
# Headless screenshot via system Chrome/Chromium — zero install.
#   tools/screenshot.sh URL OUT.png [WxH]     (default 1280x900)
# Extra Chrome flags pass through via CHROME_FLAGS, e.g.
#   CHROME_FLAGS="--force-dark-mode" for a dark-scheme capture.
set -euo pipefail

url="${1:?usage: screenshot.sh URL OUT.png [WxH]}"
out="${2:?usage: screenshot.sh URL OUT.png [WxH]}"
size="${3:-1280x900}"

find_chrome() {
  local c
  for c in "${CHROME_BIN:-}" \
           "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
           "$(command -v google-chrome || true)" \
           "$(command -v chromium || true)" \
           "$(command -v chromium-browser || true)"; do
    if [ -n "$c" ] && [ -x "$c" ]; then printf '%s' "$c"; return 0; fi
  done
  echo "screenshot.sh: no Chrome/Chromium found — set CHROME_BIN" >&2
  return 1
}

chrome="$(find_chrome)"
# shellcheck disable=SC2086  # CHROME_FLAGS is intentionally word-split
"$chrome" --headless=new --disable-gpu --hide-scrollbars ${CHROME_FLAGS:-} \
    --window-size="${size/x/,}" --screenshot="$out" "$url" >/dev/null 2>&1 \
  || "$chrome" --headless --disable-gpu --hide-scrollbars ${CHROME_FLAGS:-} \
    --window-size="${size/x/,}" --screenshot="$out" "$url" >/dev/null 2>&1

[ -s "$out" ] || { echo "screenshot.sh: Chrome produced no output for $url" >&2; exit 1; }
echo "wrote $out"
