<div align="center">

# Borealis

**An independent ceramic and WebGL2 theme for Antigravity and Obsidian Prism · Beta**

[**English**](./README.md) · [**简体中文**](./README.zh-CN.md) · [**Changelog**](./CHANGELOG.md) · [**Contributors**](./docs/CONTRIBUTORS.md) · [**Contributing**](./CONTRIBUTING.md) · [**Obsidian Prism**](https://github.com/RMvdesi/obsidian-prism) · [**License (GPL-3.0)**](./LICENSE)

![Borealis Dual-Polarity Home Stage & Living M3E Morphing Clocks](./assets/renders/hero-borealis-home.png)

> **Borealis is in beta.** The standalone runner and Prism DLC share theme assets. Version 1.0 requires verified standalone installation, use, recovery and removal on a clean machine without Prism.

</div>

---

## Install & Auto-Update

Borealis (`theme-borealis` `v0.2.4`) ships as a **single unified cross-platform package** containing both the standalone Antigravity runner and the signed [`prism-dlc/`](./prism-dlc/) payload:

### Before installation

- The runner uses local debugging to read workbench state and load the interface. The installer registers the plugin, backs up host settings and may edit Windows shortcuts or create macOS / Linux launchers with `--remote-debugging-port=0`. Keep debugging private to the local machine. Use `--no-shortcut` to skip launcher changes. A working local debugging connection is still required for the full runner.
- Google authorization for this integration has not been established. Check the [Antigravity terms](https://antigravity.google/terms/) and organizational rules before use. Lightweight presets in `themes/` can be used separately.
- GitHub release checks are on by default and can be disabled in settings. Legacy V2 updates apply only authenticated DLC files. Shell replacement additionally requires signed outer digests. UI state is processed locally. Profile pictures may use image URLs supplied by the host.
- Run `node tools/diagnose.mjs` for an offline package check. Review before sharing. Keep configuration, conversations, accounts, debug logs and unredacted screenshots private. If security software reports a concern, pause installation and verify the source and checksum. Keep protection on.

### Option A · Standalone Edition (No Obsidian Prism Required)
1. Download `borealis-v0.2.4.zip` from GitHub Releases and extract it locally.
2. Run the cross-platform installer inside the extracted folder:
   - **Windows**: `tools\install.cmd` (or `node tools/install.mjs --install`)
   - **macOS / Linux**: `sh tools/install.sh` (or `node tools/install.mjs --install`)
3. The runner stops rendering and checking for updates while Prism owns the host. It checks for the host again when Prism is removed or disabled.
4. Run `tools\uninstall.cmd` or `sh tools/uninstall.sh` to remove standalone data and preferences. When Prism still needs debugging, the launch argument and local one-way receipts may remain. The host configuration backup is retained.

### Option B · Inside Obsidian Prism
1. Install or update **Obsidian Prism** (`v1.1.0+`).
2. Open **Prism Dock** (`Alt+Shift+P` or click the Prism titlebar icon) and switch to the **Themes** tab.
3. Select **Borealis**, click **Download & Install**, and switch active theme with one click.
4. Updates are verified against Ed25519 V2 signatures and per-file SHA-256 hashes in [`prism-dlc/dlc.manifest.json`](./prism-dlc/dlc.manifest.json). *(Note: When using the Obsidian Prism store, the store switches directly to the single unified archive automatically once the matching Obsidian Prism update supporting nested `prism-dlc/` packages is released.)*

> **Theme Scope Note**: Borealis provides a cohesive, self-contained dual-polarity ceramic environment (`supportsWallpaper: false`, `supportsMascot: false`) with 4 curated Home studio atmospheres (*Terracotta*, *Lilac*, *Mint*, and *Deep Night*).

---

## Visual & Interactive Highlights

### 1. Dual-Polarity Ceramic Home Stage & 1K Velvet WebGL2 Companion
- **4 Pure-Color Studio Presets**: Switch seamlessly between *Terracotta*, *Lilac*, *Mint*, and *Deep Night*, each harmonizing a Material 3 Expressive morphing podium, subtle 3D floating sculptures, `Google Sans Flex` kinetic typography, and soft ceramic acoustics.
- **Interactive Living M3E Morphing Clock**: Click to morph clock silhouettes across M3E geometries, or double-click to toggle between crisp digital time and minimalist analog hands.
- **Frame-Paced & Low-Power**: Respects `targetFps`, `batterySaver`, and `subtle` motion tiers on high-refresh displays, uses optimized 1K velvet micro-pile textures (`-75%` GPU texture memory), and suspends cleanly to `0 fps` whenever inactive.

### 2. Minimalist Reading Flow, Ceramic Code Wells & Inline Engineering Diff
- **Borderless Graphite & Porcelain Chassis**: Calibrated for multi-hour engineering comfort (`#17181C` graphite dark × `#F1F3F7` daylight porcelain) with zero distracting gray hairline borders and high-contrast typography.
- **Ceramic Code Wells & 3-in-1 Inline Diff**: Multi-language syntax highlighting with automatic collapse above 12 lines, soft-wrap toggle, dual-column diff line numbers, word-level change tinting, expandable context, and a floating selection action bar.
- **Dual-State Terracotta Folders & Clean Hierarchy**: Crisp closed-outline ↔ gently open soft-filled folder icons with aligned nested conversation indentation and zero hover rotation.
- **Narrow-Viewport Integrity**: Preserves zero horizontal overflow down to compact split-screen widths (`550px`).

![Borealis Workspace Reading Flow, Ceramic Code Wells & Inline Diff](./assets/renders/workspace-flow-and-code.png)

### 3. Borderless Spatial Composer, Flat Telemetry & Dual-Sheet Model Picker
- **Two-Piece Floating Picker**: Pure-surface model and reasoning-effort sheets (`#FFFFFF` / `#222328`) with aligned `tabular-nums` shared quota pools and a smooth mercury active indicator.
- **Flat Single-Column Telemetry & 2x2 Quick Settings**: Clean bottom-bar chips paired with a borderless single-column detail popover and a minimal 2x2 visual Quick Settings grid.
- **Complete Keyboard & Tactile Ergonomics**: Navigate models with `↑ / ↓`, cycle reasoning effort with `← / →` or `Tab`, confirm with `Enter`, and dismiss cleanly with `Esc` — paired with subtle tactile neighbor push feedback.

### 4. Unified 7-State WebGL2 Fluid Action Orb
- **Shared Across Home & Workspace**: One cohesive WebGL2 four-color aurora fluid orb adapts smoothly across every live interaction state: `idle` (preset-matched ceramic dot) → `ready` (aurora upward arrow) → `voice` (live 3-bar wave morphing cleanly to send) → `running` (stop square) → `steer` (horizontal queue pill) → `waiting` (calm approval dots) → `settling` (brief completion checkmark).

| Borderless Spatial Composer & Dual-Sheet Model Picker | Unified 7-State WebGL2 Fluid Action Orb |
| :---: | :---: |
| ![Borealis Composer & Model Picker](./assets/renders/composer-and-model-picker.png) | ![Borealis 7-State Action Orb](./assets/renders/action-orb-7states.png) |

---

## Repository Structure

| Path | Description |
| :--- | :--- |
| [`prism-dlc/`](./prism-dlc/) | Official Ed25519 V2-signed theme DLC payload (`dlc.manifest.json`, modular CSS layers, 4 WebGL2 engine bundles, runtime modules, covers, and bundled assets). |
| [`standalone/`](./standalone/) | Zero-dependency standalone Antigravity CDP runner, dual-mode Prism yield/resume shim, and decoupled auto-updater. |
| [`themes/`](./themes/) | Built-in official dark & light `/theme` ceramic base presets. |
| [`tools/`](./tools/) | Cross-platform install/uninstall scripts, release bundler (`pack-release.mjs`), and version bump utility (`bump-version.mjs`). |
| [`CHANGELOG.md`](./CHANGELOG.md) | Bilingual release notes (English & Simplified Chinese). |
| [`assets/renders/`](./assets/renders/) | Official high-resolution showcase renders of Borealis Home, Workspace, Model Picker, and 7-State Action Orb. |
| [`assets/covers/`](./assets/covers/) | Official dark & light Theme Gallery cover previews (`borealis-dark.webp`, `borealis-light.webp`). |
| [`LICENSE`](./LICENSE) | Full text of the GNU General Public License v3.0. |

---

## License & Upstream Attributions

- **License**: Released under the **GNU General Public License v3.0 (`GPL-3.0-only`)**. See [`LICENSE`](./LICENSE) for full terms.
- **Typography**: **Google Sans Flex** is licensed under the [SIL Open Font License 1.1](https://openfontlicense.org/).
- **Lighting & Surface Maps**: Studio HDRI lighting environments ([Poly Haven](https://polyhaven.com/)) and PBR micro-pile surface maps ([ambientCG](https://ambientcg.com/)) are used under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).

## Contributors

Every refinement of **Borealis** is shaped by our community — from surgical Pull Requests and thorough regression tests to clear root-cause diagnostics and visual feedback.

- **Code Contributors & Issue Reporters**: See the full bilingual hall of fame in [`docs/CONTRIBUTORS.md`](./docs/CONTRIBUTORS.md).
- **Want to Contribute?**: Please read [`CONTRIBUTING.md`](./CONTRIBUTING.md) for local checks (`npm test`), the `40,960 B` per-file budget, pure ASCII CSS / `0 :has(` rules, and how Ed25519 V2 re-signing preserves your original Git `Author` attribution.

## Support & Sponsorship

**Obsidian Prism** and all official extension packs (including **Borealis**) are permanently **100% free and open source (`GPL-3.0-only`)** with zero paid features or exclusive perks. If this theme brings a bit of calm to your workspace, voluntary support is warmly appreciated:

- **International**: [Ko-fi (`ko-fi.com/rmvdesi`)](https://ko-fi.com/rmvdesi)
- **China / 中文用户**: [Afdian / 爱发电 (`afdian.com/a/RMvdesi`)](https://afdian.com/a/RMvdesi)
