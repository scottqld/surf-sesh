#!/usr/bin/env bash
# Build the NAS-repointed static PWA from the repo root into server/site-build/,
# ready to copy to /Volume2/files/apps/surfsesh/site/ and serve at
# https://nas.tail147fa0.ts.net/surf-sesh/.
#
# Repoints the backend to the same-origin NAS API (index.html already uses the
# NAS VAPID public key). Base paths stay /surf-sesh/, so nothing else changes.
# The repo's own index.html (GitHub Pages) calls the NAS API by its full
# https://nas.tail147fa0.ts.net/api URL, so both versions share one store.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/server/site-build"

NEW_VAPID='BGUwxhO4NBmIhvVpLYCF4D37nCQqePFmjihpvq-nWYmvZH8sbnhDklBFAaNk2o2RW--DaRmcXm7CTgNsNYiIOS0'

rm -rf "$OUT"; mkdir -p "$OUT"
cp "$ROOT"/sw.js "$ROOT"/manifest.json "$ROOT"/icon-192.png "$ROOT"/icon-512.png "$OUT/"
# Same-origin relative API so ONE build works both ways: served from
# nas.tail147fa0.ts.net it calls that /api (full PWA), served from a LAN
# .moonbeam name over http it calls that /api (plain web page). nginx proxies
# /api/ → the API container in both cases.
sed \
  -e "s#const WORKER_URL = 'https://nas.tail147fa0.ts.net/api';#const WORKER_URL = window.location.origin + '/api';#" \
  -e "s#const CAM_PROXY_BASE = 'https://nas.tail147fa0.ts.net:8443';#const CAM_PROXY_BASE = window.location.origin;#" \
  "$ROOT/index.html" > "$OUT/index.html"

echo "built -> $OUT"
ls -la "$OUT"
echo "worker literals left (want 0):   $(grep -c 'surf-worker.scottsurf.workers.dev' "$OUT/index.html" || true)"
echo "origin-relative WORKER_URL (1):  $(grep -c \"window.location.origin + '/api'\" "$OUT/index.html" || true)"
echo "origin CAM_PROXY_BASE (want 1):  $(grep -c 'const CAM_PROXY_BASE = window.location.origin;' "$OUT/index.html" || true)"
echo "new VAPID present (want 1):      $(grep -c "$NEW_VAPID" "$OUT/index.html" || true)"
