#!/bin/sh
set -eu

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
INSTALL_JS="$SCRIPT_DIR/install.mjs"

if command -v node >/dev/null 2>&1; then
  exec node "$INSTALL_JS" --uninstall "$@"
fi

for CANDIDATE in \
  "/Applications/Antigravity.app/Contents/MacOS/Antigravity" \
  "$HOME/Applications/Antigravity.app/Contents/MacOS/Antigravity" \
  "$(command -v antigravity 2>/dev/null || true)"; do
  if [ -n "$CANDIDATE" ] && [ -x "$CANDIDATE" ]; then
    ELECTRON_RUN_AS_NODE=1 exec "$CANDIDATE" "$INSTALL_JS" --uninstall "$@"
  fi
done

echo "[Borealis] Neither node nor Antigravity binary was found." >&2
exit 1
