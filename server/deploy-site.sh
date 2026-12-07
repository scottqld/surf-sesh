#!/usr/bin/env bash
# Build the NAS static PWA from the repo root into server/site-build/, ready to
# copy to /Volume2/files/apps/surfsesh/site/ and serve at surfsesh.moonbeam /
# https://nas.tail147fa0.ts.net/surf-sesh/.
#
# The NAS copy shares ONE backend with the public GitHub Pages app: both talk to
# the Cloudflare Worker (WORKER_URL) and use the Worker VAPID key, so session
# logs, settings, accounts and push are shared between the two. The ONLY
# NAS-specific change is cams: rewrite CAM_PROXY_BASE to the same origin so the
# surfsesh-web /surfcam/ proxy serves them on the LAN instead of via the public
# Funnel. Base paths stay /surf-sesh/.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/server/site-build"

rm -rf "$OUT"; mkdir -p "$OUT"
cp "$ROOT"/sw.js "$ROOT"/manifest.json "$ROOT"/icon-192.png "$ROOT"/icon-512.png "$OUT/"
# Cams same-origin: surfsesh-web proxies /surfcam/ -> the web container's cam
# proxy, so on the LAN cams don't take the public Funnel hop. Everything else
# (data, AI, auth, shared logs, push) stays pointed at the Worker, unchanged.
sed \
  -e "s#const CAM_PROXY_BASE = 'https://nas.tail147fa0.ts.net:8443';#const CAM_PROXY_BASE = window.location.origin;#" \
  "$ROOT/index.html" > "$OUT/index.html"

echo "built -> $OUT"
ls -la "$OUT"
echo "Worker URL kept (want 1):       $(grep -c 'surf-worker.scottsurf.workers.dev' "$OUT/index.html" || true)"
echo "origin CAM_PROXY_BASE (want 1): $(grep -c 'const CAM_PROXY_BASE = window.location.origin;' "$OUT/index.html" || true)"
echo "NAS-api literals left (want 0): $(grep -c 'nas.tail147fa0.ts.net/api' "$OUT/index.html" || true)"
echo "Worker VAPID kept (want 1):     $(grep -c 'BCb7XtE1ipTeb_yJArg29xPCwJXQnnREgfLyGt47MiYnUniKWZxonlQmwJwWWRcQ3Wpqnz_pS7ZFEiAbBrgXiu8' "$OUT/index.html" || true)"
