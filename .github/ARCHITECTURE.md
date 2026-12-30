# Borealis Architecture

> **Borealis** is a standalone flagship ceramic & WebGL2 aurora theme for **Google Antigravity** (`GPL-3.0-only`). It runs cleanly on its own without external managers and yields seamlessly when paired with **[Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)**.

## 1. Mission

Deliver a calm, cohesive **Google AI Era × Pixel** matte-ceramic aesthetic and silky 60fps interaction craft with zero clutter, zero runtime `npm` dependencies, and zero compromise on host safety.

## 2. Single-Track Three-Layer Package

Every release ships as **one cross-platform archive** (`borealis-v<version>.zip`) containing three strictly separated layers:

```text
borealis-v<version>.zip
├── themes/                 # Layer 1: Native Antigravity /theme JSON presets (dark + light)
├── assets/native-theme/    #          Compact (<15 KB total) zero-script vector wallpapers
├── prism-dlc/              # Layer 2: Ed25519 V2-signed core theme payload (CSS, JS, 4 engines, assets)
├── standalone/             # Layer 3: Zero-dependency Node/CDP sidecar, shim & auto-updater
├── tools/                  #          Cross-platform installers (install/uninstall .cmd/.sh/.mjs)
├── plugin.json             #          Antigravity plugin manifest
└── sidecars/               #          Managed sidecar entry (restart_policy: always)
```

| Layer | Purpose | Coexistence Behavior |
| :--- | :--- | :--- |
| **Native `/theme`** | Instant zero-script palette, syntax colors, and subtle SVG backdrop | Prevents white flash on cold start; safe fallback after host updates |
| **Signed `prism-dlc/`** | Full ceramic UI, 4×2 studio presets, living orb, and motion system | Loaded identically by standalone runner or Obsidian Prism (`v1.1.0+`) |
| **Standalone Runner** | CDP attachment, asset RPC, QuickSettings update card, silent updates | Stops CDP and updates on yield. Watches explicit enablement on disk and checks PID-only ownership periodically |

- **No separate editions**: Obsidian Prism extracts `prism-dlc/` from the same single archive after verifying its signature; standalone users run the outer shell directly.
- **No native `.exe` binaries**: Windows shortcut patching uses pure Node binary MS-SHLLINK editing (`standalone/win-lnk.cjs`) to avoid antivirus false positives.

## 3. Explicit Non-Goals

To stay focused, fast, and maintainable, Borealis intentionally does **not** include:

- Productivity grab-bag features (prompt libraries, sidebar partition managers, telemetry/quota suites, or workflow hubs — use companion project **Obsidian Prism** for those).
- Multi-channel plugin registries or dynamic third-party code loaders.
- Modifications to Antigravity core binaries, `app.asar`, or host SQLite databases.
- Bloated toggle stacks or decorative chrome that breaks calm workspace negative space.

## 4. Security, Hygiene & Quality Gates

The offline candidate pipeline (`npm run build` / `build/candidate.mjs` → `dist/health/prism-dlc/`) keeps unsigned `src/` changes strictly separate from the signed `prism-dlc/` release snapshot. Each factory script precedes its consumer in the candidate entry list, and `npm run health` checks privacy and dependency guardrails. The updater accepts outer replacements only when the V2 manifest binds every eligible path and digest in `integrity.outerFiles`; legacy V2 manifests authorize DLC updates alone. See [SECURITY.md](../SECURITY.md) for local trust boundaries.

Every change passes `npm test` (`tests/run-all.mjs`) and `npm run pack` before release:

1. **Cryptographic Integrity & Resource Caps**: `prism-dlc/` is verified against Ed25519 V2 signatures and 1:1 SHA-256 hashes (hard caps: `<= 128` files, `<= 32 MiB` total, `<= 8 MiB` per streamed asset, symlink/Zip-Slip/ZIP64 blocked). `.gitattributes` locks `prism-dlc/** -text` to preserve bit-exact signatures across OSes.
2. **Native Theme Safety & Contrast**: `themes/borealis-{dark,light}.json` follow the official `/theme` schema strictly, meet WCAG AA contrast across text/control/syntax tokens, and ship SVG wallpapers free of DTDs, scripts, event handlers, or external URLs (total `< 15 KB`, honoring `prefers-reduced-motion`).
3. **Host & AV Safety**: Zero runtime `node_modules`, zero hidden PowerShell/VBS/WMI helpers, zero external telemetry, and strict CDP target filtering (workbench pages only; `devtools://`, `plugin:`, and internal schemes excluded).
4. **Source Hygiene & Performance**: Hand-authored modules stay readable and `<= 40,960 B` (`0 innerHTML` in injected shims, pure ASCII CSS, `0 :has()`, low universal-selector budget). Heavy ambiance pauses on blur; tiny live running indicators stay smoothly animated while visible (`doc.hidden`/eco/reduced motion still pause).
5. **Lossless Lifecycle**: Atomic staging/swap updates always preserve user `config.json` and `update-state.json`. Uninstalling removes only Borealis files and retains `--remote-debugging-port=0` if Obsidian Prism is still installed.

## 5. Versioning & Release Model

- Borealis maintains an **independent SemVer track** (`v0.x.y-beta.z` → `v1.0.0`).
- **`v1.0.0` graduation bar**: rock-solid standalone operation without Obsidian Prism, seamless yield/resume coexistence when Prism is installed or removed, native `/theme` fallback parity, and verified dual-path auto-updates.
- Beta releases ship rapidly while stabilizing; post-`v1.0.0` releases favor deliberate batches outside P0 regressions.
