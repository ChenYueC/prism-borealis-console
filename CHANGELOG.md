# Changelog

## [v0.2.2] - 2026-12-23

### English Summary

**Visual Polish & Community Documentation**
- **Ceramic Quota Reference Tick Adaptation (`.pv-qmark`)**: Added Borealis ceramic visual styling for expected-remaining quota reference ticks rendered inside `#context-card .pv-qrow .pv-qbar` (no calculation logic bundled in Borealis). Fixed track clipping by changing `.pv-qbar` to `overflow: visible !important` (keeping `.pv-qs` pill corners rounded at `999px`), replaced the blurry drop shadow with a crisp zero-blur ceramic seam ring (`box-shadow: 0 0 0 1.25px`), and tuned 3-state palette accents across all 4×2 studios (`on_track` primary ink, `slow` calm secondary ink, `fast` amber/coral with warn-bar collision avoidance).
- **Community Contributor Infrastructure**: Added bilingual [`docs/CONTRIBUTORS.md`](./docs/CONTRIBUTORS.md) and [`CONTRIBUTING.md`](./CONTRIBUTING.md), and linked contributor credits from `README.md` and `README.zh-CN.md` (covering per-file `40,960 B` budgets, pure ASCII CSS / `0 :has(` rules, and how Ed25519 V2 re-signing preserves original Git `Author` attribution).

**Community Issue & PR Fixes**
- `#17` (PR `#20`, thanks to `@ChenYueC`): Excluded `[role="switch"]` from the higher-specificity `.bg-primary` primary-button rule so checked Settings switches preserve their `var(--b-ac)` accent track, and reset `translate: none !important` on switch thumbs so Tailwind v4's `translate-x-[24px]` no longer stacks additively with `transform: translate3d(...)`.
- `#18` (PR `#20`, thanks to `@ChenYueC`): Added `usage: 'bolt'` to `NAV_SCREENS` for the Antigravity `v2.43.0` Settings sidebar `Usage` item, and zeroed `.ag-br-kit-lead { margin-right: 0 !important }` inside Settings navigation so icon spacing no longer doubles alongside `gap: 10px !important`.
- `#19` (PR `#20`, thanks to `@ChenYueC`): Excluded `[data-testid="media-modal"]` from opaque `div[role="dialog"]` card-surface rules so fullscreen image previews stay transparent over the backdrop, and excluded `[data-closed]` from `BR_POP` dialog/backdrop rules so lazy stylesheet reclamation never aborts Base UI's close transition mid-flight.

---

### 中文更新摘要

**视觉打磨与社区基建**
- **配额参考刻度线（`.pv-qmark`）素烧视觉适配**：针对 `#context-card .pv-qrow .pv-qbar` 内渲染的配额应余参考刻度线补齐 Borealis 素烧前端样式（Borealis 本身不内置计算逻辑）。将 `.pv-qbar` 从 `overflow: hidden` 改为 `overflow: visible !important` 解除上下 `2px` 刻针裁切（`.pv-qs` 保持 `999px` 圆角不漏方角），用零模糊硬边陶瓷切缝环（`box-shadow: 0 0 0 1.25px`）替代原版模糊黑影，并按深浅双极 × 4 画室校齐三态配色（`on_track` 主墨、`slow` 沉静次墨、`fast` 柔琥珀/珊瑚且随暖陶画室与告警条自动避色防撞）。
- **社区贡献者运营基建**：新增中英双语 [`docs/CONTRIBUTORS.md`](./docs/CONTRIBUTORS.md) 与 [`CONTRIBUTING.md`](./CONTRIBUTING.md)，并在 `README.md` / `README.zh-CN.md` 顶部与底部补齐贡献者致谢区（明确 `40,960 B` 单文件预算、纯 ASCII CSS / `0 :has(` 规范及保留原作者 Git `Author` 署名的 V2 重签流程）。

**社区 Issue 与 PR 修复**
- `#17`（PR `#20`，感谢 `@ChenYueC`）：主按钮规则 `.bg-primary` 排除 `[role="switch"]`，恢复开启态开关的 `var(--b-ac)` 强调色轨道；滑块补齐 `translate: none !important`，消除 Tailwind v4 `translate-x-[24px]` 与 `transform: translate3d(...)` 叠加导致白色滑块飞出右侧的问题。
- `#18`（PR `#20`，感谢 `@ChenYueC`）：在 `NAV_SCREENS` 补录 Antigravity `v2.43.0` 设置侧栏新增的 `usage: 'bolt'` 图标映射，并将设置侧栏内 `.ag-br-kit-lead` 的 `margin-right` 归零，消除与按钮 `gap: 10px !important` 叠加造成的双倍间距错位。
- `#19`（PR `#20`，感谢 `@ChenYueC`）：常驻表与 `BR_POP` 表的 `div[role="dialog"]` 规则排除 `[data-testid="media-modal"]`，恢复全屏图片预览透明底；`BR_POP` 弹窗与遮罩规则补排 `[data-closed]`，防止懒回收中途掐断 Base UI 退场动画导致二次打开无法关闭。

## [v0.2.1] - 2026-12-23

### English Summary

**Fixes & Polish**
- **Seamless 5h Quota Wave Animation**: Replaced the mismatched `60`-unit period and compressed trailing segment in the Home quota popover's 5h wavy progress SVG (`borealis-fluid-stage.bundle.js`) with exact `2 × 80`-unit periodic cubic Bezier curves (`crest` and `sheen`, `viewBox="0 0 160 20"`), eliminating the abrupt phase jump and trailing distortion on every loop.
- **Maximized Side-Panel Header Clickability**: Cleared overlaid `[data-main-content-header]` `app-region: drag` rules under `[data-split-overlaid="true"]` and explicitly set `no-drag` on side-panel tab controls so maximized side-panel tabs stay reliably clickable in both standalone mode and paired environments (preserving non-maximized header drag zones).

**Community Issue & PR Fixes**
- `#10` (PR `#14`, thanks to `@lxd1313`): Protected navigation links (`<a>`, `[href]`, `role="link"`) from being misclassified as status icons when conversation titles contain approval/waiting keywords, stripped redundant matching `aria-label`/`title` text, prevented `<svg>` parent promotion onto anchors, and safely restored hidden status nodes on idle while keeping settings button icons protected.
- `#11` (PR `#15`, thanks to `@lxd1313`): Excluded `.agy-live-dock-slot` and `[data-testid="live-docked"]` from inline-pill rules and scoped the `30px` height lock on `[data-testid="voice-live-pill"]` to idle states only (`height: auto; min-height: 30px` while recording, paused, or transcribing) so multi-line live captions no longer cover controls.
- `#12` (PR `#15`, thanks to `@lxd1313`): Unmounted `#ag-br-qs-popover` from `document.body` upon close (after exit transition) and destroy before disabling its stylesheet, preventing an invisible/unstyled `role="dialog"` from blocking built-in side-panel browser clicks.
- `#13` (PR `#15`, thanks to `@lxd1313`): Excluded `[data-closed]` from `AUX_LIVE_SEL`, added a standalone `[data-closed]` hidden/no-pointer-events rule outside `:not([data-closed])` for `.aux-drawer-popup` and `.aux-drawer-backdrop`, and extended browser-hole passthrough to `[data-has-browser-hole="true"]` while disabling `[data-bh-spb]` transitions.
- `#16`: Moved all 6 native Home onboarding/tip/card-deck selectors into the always-on Home hide rule and guarded the direct-child flex rule so native prompts never overlap Borealis inspiration pills on idle Home views (while keeping DOM text intact for capsule extraction).

---

### 中文更新摘要

**修复与打磨**
- **首页 5h 配额流体波浪无缝循环**：将 Home 配额弹窗「大 5h」流体波浪进度条 SVG（`borealis-fluid-stage.bundle.js`）中原先周期不闭合且末尾截断的路径重写为严格的 `2 × 80` 整周期三次贝塞尔曲线（`crest` 与 `sheen`，`viewBox="0 0 160 20"`），彻底消除循环衔接处的相位硬跳变与歪尾变形。
- **侧栏全屏最大化顶栏标签可点击**：在 `[data-split-overlaid="true"]` 下清除被覆盖主标题栏 `[data-main-content-header]` 的 `app-region: drag`，并为侧栏标签栏显式设置 `no-drag`，确保独立运行与联动模式下最大化后的顶部标签稳定可点（不影响非最大化顶栏与专用拖拽留白）。

**社区 Issue 与 PR 修复**
- `#10`（PR `#14`，感谢 `@lxd1313`）：保护侧栏导航链接（`<a>`、`[href]`、`role="link"`），避免会话标题含「确认 / 等待 / 审批」等关键词时整行被误判为状态图标并隐藏；忽略与文本内容相同的冗余 `aria-label`/`title`，阻止 `<svg>` 向上提升误藏锚点，并在空闲释放时安全恢复被隐藏节点（保留设置按钮图标保护）。
- `#11`（PR `#15`，感谢 `@lxd1313`）：将 `.agy-live-dock-slot` 与 `[data-testid="live-docked"]` 移出内联胶囊样式规则，并仅在空闲态锁定 `[data-testid="voice-live-pill"]` 为 `30px` 高（录音/暂停/转写态解锁 `height: auto; min-height: 30px`），解决多行实时字幕覆盖控制按钮导致无法点击的问题。
- `#12`（PR `#15`，感谢 `@lxd1313`）：快捷设置弹窗（`#ag-br-qs-popover`）关闭完成退出动画后及销毁时先从 `body` 彻底卸载再禁用样式表，杜绝残留隐藏/无样式 `role="dialog"` 阻断侧边栏内置浏览器点击。
- `#13`（PR `#15`，感谢 `@lxd1313`）：`AUX_LIVE_SEL` 排除 `[data-closed]`，在 `:not([data-closed])` 之外补写独立的 `[data-closed]` 透明禁用点击规则，并将内置浏览器挖洞透传扩展到 `[data-has-browser-hole="true"]` 且关闭 `[data-bh-spb]` 过渡动画。
- `#16`：将 6 组原生主页提示条 / 引导卡片 / 卡组选择器移入常态主页隐藏规则并补齐直系子级排除防护，解决常态主页（未开配额弹窗）下原生提示与 Borealis 灵感胶囊重叠（同时保留 DOM 文本供灵感胶囊提取）。

## [v0.2.0] - 2026-12-22

### English Summary

**Major Highlights**
- **Unified Single Cross-Platform Release Package (`borealis-v0.2.0.zip`)**: Ships both the zero-dependency standalone Antigravity runner (automatic yield when Obsidian Prism is present, automatic resume after uninstall, decoupled background auto-update checks, and cross-platform `install.mjs` / `uninstall.mjs` scripts) and the Ed25519 V2-signed `prism-dlc/` payload in one archive.
- **Built-in Official `/theme` Ceramic Presets**: Bundles dark and light Borealis `/theme` presets with lightweight (`< 15 KB`) vector wallpapers for immediate baseline styling alongside the full interactive engine.
- **Borderless Composer Telemetry & 2x2 Quick Settings**: Restores full bottom-bar telemetry chips with a flat single-column Pixel-inspired detail card (zero hairline borders, redundant vial rail removed) and a clean 2x2 visual Quick Settings grid.
- **Full-Stack Performance & 1K Velvet Assets**: Major memory, package, and frame-pacing optimizations — GPU texture memory `-75%` (2K → 1K velvet micro-pile maps), package size `-31%`, return-to-home latency `-52%`, and dark/light polarity switch cost `-25%`, plus 60s Home cache, O(1) streaming updates, and GPU-friendly CSS recalculation.
- **Dual-State Terracotta Folder Icons & Sidebar Drag Skin**: Replaces the expanded gray circular arrow with crisp dual-state ceramic folders (closed outline ↔ gently open soft-filled) with zero hover rotation; aligns nested conversations and `Show more` rows cleanly beneath project names (no vertical guide lines); pre-wires Borealis styling for sidebar conversation drag-to-reorder tokens.
- **Motion & Transition Fixes**: Restores the `520ms` circular polarity/theme reveal and native 3-engine studio color transitions; keeps live subagent indicators animating across window blur and resumes `rAF` cleanly; decouples session masthead mounting from missing scroll viewports so switching conversations never misplaces the clock or flashes empty-session starter chips; restores `.agy-scroll-bottom` to `z-index: 20` so bottom telemetry popovers stack cleanly above it; eliminates queued-turn `min-height` gaps.

**Community Issue Fixes**
- `#2` Improved sidebar project vs. conversation visual hierarchy with aligned nested indentation (`Show more` included), dual-state ceramic folder icons, and pinned rows left untouched.
- `#3` Capped Home 3D engines and Action Orb frame pacing using `targetFps`, `batterySaver`, and `subtle` motion tiers to avoid full-load GPU spin on 240Hz displays.
- `#4` Hid native Home starter suggestion pills while the live quota popover is open so cards never overlap.
- `#5` Kept question-outline (`≡`) navigation and popover styles in the workspace stylesheet so hover popovers render properly instead of collapsing to the bottom.
- `#6` Prevented duplicate URL overlay layers and nested rounded frames inside the built-in browser address bar.
- `#7` Distinguished attachment preview clicks from remove buttons and self-healed `.ag-br-chip-exiting` so image thumbnails remain visible after closing previews.
- `#8` Added missing `--onyx-*` semantic theme variables and light-polarity floating composer pill styling for fullscreen file previews.
- `#9` Removed layout-shifting panel entry animations from the conversation host container so hovering overview/sidebar controls (and artifact cards) no longer nudges the conversation view horizontally.
- Note on `#1` (quota pool stuck at "Waiting to sync"): Root cause resides in the Obsidian Prism quota sync bridge and has been addressed in coordination on the Obsidian Prism side.

---

### 中文更新摘要

**核心亮点**
- **全网唯一跨平台双模整包（`borealis-v0.2.0.zip`）**：单包集成零依赖独立运行壳（检测到 Obsidian Prism 自动让位、卸载后自动复燃、解耦后台自动更新检测、跨平台安装/卸载脚本 `install.mjs` / `uninstall.mjs`）与官方 Ed25519 V2 签名 `prism-dlc/` 载荷。
- **内置官方 `/theme` 深浅素烧打底**：随包附带暗色/亮色官方 `/theme` 预设与轻量（`< 15 KB`）矢量壁纸，开箱即享素烧基座质感。
- **输入框素烧轻字遥测 & 2×2 纯视觉快捷面板**：完整恢复底栏遥测芯片与 Pixel 单列纯平详卡（零 `1px` 细灰线边框、移除冗余竖槽），并将快捷设置收口为干净的 2×2 纯视觉网格。
- **1K 丝绒纹理与全栈性能优化**：GPU 显存 **`-75%`**（2K → 1K 微绒贴图）、整包体积 **`-31%`**、返回首页耗时 **`-52%`**、深浅切换耗时 **`-25%`**；配合 60s 首页缓存、O(1) 流式更新与高频 CSS 重算治理。
- **素烧双态文件夹、阶梯对齐与侧栏拖拽皮肤**：彻底取消展开态灰圆向右箭头与悬停乱旋转，重绘「收起闭合轮廓 ↔ 展开微开口柔实心」素烧双态文件夹；子会话与「再显示 N 项」精准缩进对齐到项目名字正下方（零灰竖线，已置顶区不受影响）；同步接入侧栏拖拽排序视觉皮肤并消除双线叠加。
- **过渡动效与稳定性修复**：恢复 `520ms` 主题圆环展开与 3 引擎工作室色彩过渡；失焦期间保持子代理状态动画活跃并在切回时恢复 `rAF`；解耦会话报头与 `autoscroll-viewport` 兜底变量，根治切换会话时时钟报头错位与空态芯片误闪；将「回到底部」`↓` 按钮恢复为 `z-index: 20` 杜绝遮挡遥测详卡；消除排队消息轮次的 `min-height` 大空白。

**社区 Issue 修复清单**
- `#2` 优化左侧项目列表与子会话层次关系：子会话与「再显示 N 项」对齐至项目名称正下方，搭配素烧双态文件夹且不影响已置顶区。
- `#3` 接入 `targetFps`、`batterySaver` 与 `subtle` 档位限帧并优化 3D 引擎休眠，解决 240Hz 高刷屏下首页与发送球无锁帧满载发热。
- `#4` 首页打开「实时配额池」弹窗时自动隐藏原生推荐提示条，杜绝浮层重叠。
- `#5` 将提问导航（`≡`）及弹窗样式常驻工作台样式表，解决悬停闪缩与无样式挤在窗口底部问题。
- `#6` 排除内置浏览器地址栏透明输入框误着色，消除两层 URL 重叠与多余内嵌框。
- `#7` 区分附件缩略图预览点击与删除按钮，并为 `.ag-br-chip-exiting` 增加自愈清理，解决关闭预览后缩略图消失。
- `#8` 补齐 `--onyx-*` 5 个语义变量并覆盖全屏文件预览底部浮动提问胶囊，修复浅色模式下黑底黑字。
- `#9` 移除包裹对话区的面板入场位移动画，解决悬停右上角概览/右侧栏按钮（及文档卡片）时主对话区横跳抖动。
- `#1`（配额池一直显示「等待同步」）：根因归属 Obsidian Prism 侧配额同步桥，已协同在 Obsidian Prism 主仓完成修复。

## [v0.1.0-beta.1] - 2026-12-20

### English Summary

- Initial standalone public repository release for Borealis (`theme-borealis`), signed with Ed25519 V2 and per-file SHA-256 verification for Obsidian Prism `v1.1.0-beta.5+`.
- Includes dual-polarity ceramic Home stage with 4 pure-color studio presets, living M3E morphing clock, minimalist Workspace reading flow, ceramic code wells, 3-in-1 inline diff, dual-sheet model picker, and unified 7-state WebGL2 Action Orb.

---

### 中文更新摘要

- Borealis（`theme-borealis`）独立公开仓首个 Beta 基线发布，提供 Ed25519 V2 签名与全文件 SHA-256 校验，适配 Obsidian Prism `v1.1.0-beta.5+`。
- 包含 4 套纯色双极陶瓷首页展台与活体 M3E 变形时钟、无框阅读流、陶瓷代码井与三合一工程级 Diff、双片悬浮模型选择器与 7 态 WebGL2 流体主按钮。
