# Contributing to Borealis / 参与贡献指南

Thank you for helping refine **Borealis** (`theme-borealis`). Please keep submissions focused, minimal, and faithful to the theme's visual restraint.
感谢你参与打磨 **Borealis**（`theme-borealis`）。提交改动时请保持克制、精准，并守住主题的纯粹美学定位。

---

## Design Scope & Restraint / 定位与美学克制

- **Pure Aesthetic Theme**: Borealis is a self-contained dual-polarity ceramic visual environment (`supportsWallpaper: false`, `supportsMascot: false`) with 4 studio presets (*Terracotta*, *Lilac*, *Mint*, and *Deep Night*). Features unrelated to visual craft, ergonomics, or host compatibility belong in **[Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)** rather than here.
  - *纯美学极简定位*：Borealis 是一套完整自洽的双极陶瓷视觉环境（`supportsWallpaper: false`、`supportsMascot: false`）；与视觉质感、交互手感或宿主兼容无关的功能扩展，建议提交至 **[Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)** 主仓。
- **Open an Issue First for Large Changes**: Small surgical bug fixes and compatibility patches can go straight to a PR. Larger visual redesigns or multi-file refactors should open an [Issue](https://github.com/RMvdesi/prism-borealis-console/issues) first to align direction.
  - *大改先开 Issue 对齐*：小范围 Bug 修复与宿主兼容可直接提 PR；涉及多文件重构或较大视觉改版请先开 Issue 对齐方向。

---

## Environment & Local Verification / 环境与本地自检

- **Node.js >= 22.0.0** (**0 external runtime dependencies** — Node built-ins and standard browser Web APIs only).
- **Node.js >= 22.0.0**（保持 **0 运行时外部依赖**，仅使用 Node 内置模块与浏览器标准 Web API）。

```bash
# Run all unit tests (tests/*.test.mjs) and repo-hygiene-gate
npm test

# Verify single cross-platform package build & archive self-checks
node tools/pack-release.mjs --json

# Quick syntax check on edited JS/MJS files
node --check prism-dlc/<file>.js tests/<file>.test.mjs
```

---

## Code, Budget & Hygiene Rules / 代码、预算与卫生红线

1. **Per-File Size Budget (`<= 40,960 B`)**: Every script/style file inside `prism-dlc/` (excluding prebuilt bundles under `prism-dlc/engines/`), `standalone/`, `tools/`, and `tests/` must stay **`<= 40,960 B`** (`40 KB`).
   - *单文件体积上限*：`prism-dlc/`（`prism-dlc/engines/` 预构建引擎包除外）、`standalone/`、`tools/` 与 `tests/` 下脚本/样式文件均须控制在 **`<= 40,960 B`** 以内。
2. **Encoding**: All text files must use **UTF-8 without BOM** and **LF** line endings (`.gitattributes` keeps `prism-dlc/** -text` to preserve raw signed bytes).
   - *编码规范*：全仓统一 **UTF-8 无 BOM + LF**（`prism-dlc/**` 保持原始字节换行，避免破坏 SHA-256 校验）。
3. **CSS & Security Discipline**:
   - All CSS stylesheets (`prism-dlc/*.css` and `STANDALONE_CSS`) must be **100% pure ASCII** with **`0 :has(`** selectors and balanced braces.
   - Maintain **`0 innerHTML`** / `outerHTML` / `insertAdjacentHTML` in runtime code; never include plaintext credentials, personal machine paths, or external network trackers.
   - *样式与安全*：CSS 保持 **100% 纯 ASCII**、`0 :has(`、括号成对；运行时禁用 `innerHTML`；严禁写入密钥、本机私有路径或外部追踪代码。
4. **Tests**: Add regression tests under `tests/<domain>.test.mjs` — `tests/run-all.mjs` discovers and runs all `*.test.mjs` files automatically. Do **not** relax checks inside `tests/run-all.mjs`.
   - *回归测试*：按模块域新增 `tests/<domain>.test.mjs`（`tests/run-all.mjs` 自动发现执行），勿放宽既有门禁规则。

---

## Ed25519 V2 Signing & Contributor Attribution / 签名流程与作者署名

- **Do NOT touch `prism-dlc/dlc.manifest.json` in community PRs**: External contributors do not have the maintainer's Ed25519 V2 private key. Expected `sha256_mismatch` failures on `dlc-loader`, `install-pack`, and `repo-hygiene-gate` in CI before signing are completely normal — simply note the modified files and run the independent unit tests locally (`node --test tests/<file>.test.mjs`).
- **Original Git `Author` Preserved**: When merging community PRs (including any budget trimming or V2 manifest re-signing), maintainers **preserve your original Git `Author` identity** so your contribution appears on the repository's **Contributors** avatar wall, and permanently credit you in [`docs/CONTRIBUTORS.md`](./docs/CONTRIBUTORS.md) and [`CHANGELOG.md`](./CHANGELOG.md).

> **中文对照**：外部 PR **无需改动或自行重签 `prism-dlc/dlc.manifest.json`**（因无官方 Ed25519 私钥，重签前 CI 中 `dlc-loader`、`install-pack` 与 `repo-hygiene-gate` 报 `sha256_mismatch` 属正常预期；本地只需跑通对应单测）。合入时维护者会**完整保留你的原始 Git `Author` 署名**以点亮首页右侧 `Contributors` 头像墙，并在 [`docs/CONTRIBUTORS.md`](./docs/CONTRIBUTORS.md) 与 [`CHANGELOG.md`](./CHANGELOG.md) 永久致谢，随后统一完成 V2 重签与全量门禁复验。
