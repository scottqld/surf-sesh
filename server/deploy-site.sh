#!/usr/bin/env bash
# Build the NAS-repointed static PWA from the repo root into server/site-build/,
# ready to copy to /Volume2/files/apps/surfsesh/site/ and serve at
# https://nas.tail147fa0.ts.net/surf-sesh/.
#
# The repo's own index.html (served by GitHub Pages) talks to the Cloudflare
# Worker and uses the Worker VAPID key. This build repoints the backend to the
# same-origin NAS API and swaps in the NAS VAPID key, so the self-hosted copy
# (surfsesh.moonbeam / the Tailscale host) uses the NAS for logs + settings.
# Base paths stay /surf-sesh/, so nothing else changes.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/server/site-build"

OLD_VAPID='BCb7XtE1ipTeb_yJArg29xPCwJXQnnREgfLyGt47MiYnUniKWZxonlQmwJwWWRcQ3Wpqnz_pS7ZFEiAbBrgXiu8'
NEW_VAPID='BGUwxhO4NBmIhvVpLYCF4D37nCQqePFmjihpvq-nWYmvZH8sbnhDklBFAaNk2o2RW--DaRmcXm7CTgNsNYiIOS0'

rm -rf "$OUT"; mkdir -p "$OUT"
cp "$ROOT"/sw.js "$ROOT"/manifest.json "$ROOT"/icon-192.png "$ROOT"/icon-512.png "$OUT/"
# Same-origin relative API so ONE build works both ways: served from
# nas.tail147fa0.ts.net it calls that /api (full PWA), served from a LAN
# .moonbeam name over http it calls that /api (plain web page). nginx proxies
# /api/ → the API container in both cases. /ai already uses WORKER_URL, so it
# follows automatically. Also swap the Worker VAPID public key for the NAS one.
sed \
  -e "s#const WORKER_URL = 'https://surf-worker.scottsurf.workers.dev';#const WORKER_URL = window.location.origin + '/api';#" \
  -e "s#const CAM_PROXY_BASE = 'https://nas.tail147fa0.ts.net:8443';#const CAM_PROXY_BASE = window.location.origin;#" \
  -e "s#${OLD_VAPID}#${NEW_VAPID}#g" \
  "$ROOT/index.html" > "$OUT/index.html"

echo "built -> $OUT"
ls -la "$OUT"
echo "worker literals left (want 0):   $(grep -c 'surf-worker.scottsurf.workers.dev' "$OUT/index.html" || true)"
echo "origin-relative WORKER_URL (1):  $(grep -c \"window.location.origin + '/api'\" "$OUT/index.html" || true)"
echo "origin CAM_PROXY_BASE (want 1):  $(grep -c 'const CAM_PROXY_BASE = window.location.origin;' "$OUT/index.html" || true)"
echo "new VAPID present (want 1):      $(grep -c "$NEW_VAPID" "$OUT/index.html" || true)"
