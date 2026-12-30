# Contributors / 社区贡献者名录

> **Borealis** 的每一次打磨都离不开社区伙伴的细致反馈与高质量贡献。无论是代码修复、根因剖析、兼容性验证还是视觉体验建议，我们都将在此永久记录并诚挚致谢。
>
> Every refinement of **Borealis** is shaped by our community. Whether through Pull Requests, root-cause diagnostics, compatibility testing, or visual feedback, every contribution is permanently credited here.

---

## Code Contributors / 代码贡献者（Pull Requests）

> 以下社区开发者已通过合并 PR 或保留原作者 Git `Author` 署名直接参与 **Borealis** 代码演进：

| Contributor / 贡献者 | PRs & Issues | Key Contributions / 核心贡献 |
|---|---|---|
| **[@Gruu6y](https://github.com/Gruu6y)** | [PR #30](https://github.com/RMvdesi/prism-borealis-console/pull/30) | **PR #30**（`03f6251`，保留原 `Author` 署名）：全面落地五路运行时性能优化——覆盖 3D/2D 引擎隐藏停帧与 WebGL 上下文释放/恢复、3D 摆件减面与屏幕空间包围圆射线预筛、3D 丝绒球去除 `72ms` 空转轮询并接入 V8 懒加载、首页几何缓存与死区防抖、CSS 去通配符/窄化过渡与按需配额波浪动画，以及独立壳守护进程轮询与事件热路径减负。<br>***PR #30** (`03f6251`, original `Author` preserved): delivered a five-track runtime performance upgrade spanning document-hidden rAF pause and WebGL context release/recovery, 3D prop tessellation and screen-space bounding-circle ray culling, removal of 72ms idle `projectStudio()` polling with V8 lazy engine loading, cached Home layout geometry and deadzone tuning, CSS wildcard/transition narrowing with on-demand quota wave animation, and standalone daemon hot-path slimming.* |
| **[@xiaijiangxue](https://github.com/xiaijiangxue)** | [PR #31](https://github.com/RMvdesi/prism-borealis-console/pull/31) · [PR #32](https://github.com/RMvdesi/prism-borealis-console/pull/32) | **PR #31**（`5df8f2b`，保留原 `Author` 署名）：在指针拖拽与原生 HTML5 拖拽期间自动抑制并隐藏侧栏状态提示气泡，消除拖排抖动与残影；**PR #32**（`817f743`，保留原 `Author` 署名）：监听面包屑与顶栏标题变更，实现会话异步重命名后工作区报头标题实时同步。<br>***PR #31** (`5df8f2b`, original `Author` preserved): suppressed and hid sidebar status tooltips during pointer and native HTML5 drags to eliminate hover jitter; **PR #32** (`817f743`, original `Author` preserved): observed breadcrumb and header title changes so asynchronously renamed conversations sync live into the workspace masthead.* |
| **[@ChenYueC](https://github.com/ChenYueC)**（晨月） | [PR #20](https://github.com/RMvdesi/prism-borealis-console/pull/20) · [PR #23](https://github.com/RMvdesi/prism-borealis-console/pull/23) · [PR #26](https://github.com/RMvdesi/prism-borealis-console/pull/26) · [#17](https://github.com/RMvdesi/prism-borealis-console/issues/17)–[#19](https://github.com/RMvdesi/prism-borealis-console/issues/19) · [#21](https://github.com/RMvdesi/prism-borealis-console/issues/21) · [#22](https://github.com/RMvdesi/prism-borealis-console/issues/22) · [#24](https://github.com/RMvdesi/prism-borealis-console/issues/24) · [#25](https://github.com/RMvdesi/prism-borealis-console/issues/25) | **PR #23**（`2b09ba7`，保留原 `Author` 署名）：修复关闭菜单后悬停其他按钮触发 Tooltip 时已关菜单原地闪现及退场动画被掐断问题（#22）；**PR #26**（与 #25 同步修复）：协助定位打开内置浏览器时浮层背景变透明问题；**PR #20**（`ef103c5`）：修复设置页开启态开关覆写变黑与滑块偏移（#17）、补齐 `v2.43.0` `Usage` 图标并消除双倍间距（#18）、恢复全屏 `media-modal` 透明底并防止关闭卡死（#19）。<br>***PR #23** (`2b09ba7`, original `Author` preserved): prevented Base UI menu exit abort and closed-menu ghost flash on tooltip hover (#22); **PR #26** (resolved alongside #25): diagnosed transparent overlay backgrounds when the built-in browser opens; **PR #20** (`ef103c5`): fixed checked Settings switch overrides and thumb stacking (#17), added `v2.43.0` `Usage` nav icon and zeroed duplicate spacing (#18), restored transparent fullscreen `media-modal` and prevented close stalls (#19).* |
| **[@lxd1313](https://github.com/lxd1313)**（李新栋） | [PR #14](https://github.com/RMvdesi/prism-borealis-console/pull/14) · [PR #15](https://github.com/RMvdesi/prism-borealis-console/pull/15) · [#10](https://github.com/RMvdesi/prism-borealis-console/issues/10) · [#11](https://github.com/RMvdesi/prism-borealis-console/issues/11) · [#12](https://github.com/RMvdesi/prism-borealis-console/issues/12) · [#13](https://github.com/RMvdesi/prism-borealis-console/issues/13) | 保护侧栏导航链接防关键词误藏并在空闲时安全恢复节点（PR #14 / #10，`2a8dd11`）；将实时语音停靠浮窗移出内联胶囊并解锁激活态高度限制（#11）、关闭快捷设置弹窗后彻底卸载 DOM 防挡侧栏内置浏览器（#12）、加固抽屉 `[data-closed]` 禁用点击与浏览器挖洞透传规则（#13）（PR #15，`b13eafd`）；附 `tests/icons-status.test.mjs` 与 `tests/voice-qs-browser-hole.test.mjs` 完整回归单测。<br>*Protected sidebar nav links against keyword misclassification and safely restored hidden nodes on idle (PR #14 / #10, `2a8dd11`); excluded live-docked voice overlays from inline-pill rules and unlocked active `voice-live-pill` height (#11), unmounted `#ag-br-qs-popover` on close before disabling its stylesheet (#12), hardened `.aux-drawer-*[data-closed]` and `[data-has-browser-hole="true"]` rules (#13) (PR #15, `b13eafd`); added `tests/icons-status.test.mjs` and `tests/voice-qs-browser-hole.test.mjs`.* |

---

## Issue Reporters & Diagnostics / 社区问题定位与反馈

- **[@ChenYueC](https://github.com/ChenYueC)** — [#4](https://github.com/RMvdesi/prism-borealis-console/issues/4)–[#9](https://github.com/RMvdesi/prism-borealis-console/issues/9)、[#16](https://github.com/RMvdesi/prism-borealis-console/issues/16)、[#17](https://github.com/RMvdesi/prism-borealis-console/issues/17)–[#19](https://github.com/RMvdesi/prism-borealis-console/issues/19)、[#21](https://github.com/RMvdesi/prism-borealis-console/issues/21)、[#22](https://github.com/RMvdesi/prism-borealis-console/issues/22)、[#24](https://github.com/RMvdesi/prism-borealis-console/issues/24)、[#25](https://github.com/RMvdesi/prism-borealis-console/issues/25)：连续提交高复现度的首页浮层重叠、提问导航样式、内置浏览器地址栏与挖洞浮层透明、预览后缩略图消失、浅色文件预览对比度、主对话区悬停抖动、常态主页灵感胶囊重叠、流式回底按钮转圈光环、菜单闪现及首页伴生球皮肤重启重置等深度报告，并直接贡献 [PR #20](https://github.com/RMvdesi/prism-borealis-console/pull/20)、[PR #23](https://github.com/RMvdesi/prism-borealis-console/pull/23) 与 [PR #26](https://github.com/RMvdesi/prism-borealis-console/pull/26)。
- **[@lxd1313](https://github.com/lxd1313)** — [#11](https://github.com/RMvdesi/prism-borealis-console/issues/11)、[#12](https://github.com/RMvdesi/prism-borealis-console/issues/12)、[#13](https://github.com/RMvdesi/prism-borealis-console/issues/13)：源码级精准定位实时语音停靠浮窗、快捷设置弹窗残留阻断点击与抽屉关闭态/浏览器挖洞问题，并直接提交回归测试与修复。
- **[@awasllll0317](https://github.com/awasllll0317)** — [#10](https://github.com/RMvdesi/prism-borealis-console/issues/10)：准确反馈侧栏会话标题含「确认 / 等待 / 审批」关键词时整行被误藏无法点击的边界问题。
- **[@orbitoo](https://github.com/orbitoo)** — [#3](https://github.com/RMvdesi/prism-borealis-console/issues/3)：反馈高刷屏下首页 3D 引擎与发送球无锁帧满载导致发热的问题，推动接入 `targetFps`、`batterySaver` 与 `subtle` 档位限帧。
- **[@Breeze1114](https://github.com/Breeze1114)** — [#2](https://github.com/RMvdesi/prism-borealis-console/issues/2)：反馈左侧项目列表与子会话层级样式问题，推动双态素烧文件夹与阶梯缩进对齐优化。
- **[@brvieee-sama](https://github.com/brvieee-sama)** — [#1](https://github.com/RMvdesi/prism-borealis-console/issues/1)：率先反馈配额池显示「等待同步」问题，协助排查定位到宿主侧配额同步桥。

---

## How to Contribute / 参与贡献

欢迎通过 [Issues](https://github.com/RMvdesi/prism-borealis-console/issues) 提交缺陷复现与视觉体验建议，或通过 [Pull Requests](https://github.com/RMvdesi/prism-borealis-console/pulls) 参与改进。提交前请阅读根目录 [`CONTRIBUTING.md`](../CONTRIBUTING.md)；每次版本更新的详细社区致谢也会同步记录在 [`CHANGELOG.md`](../CHANGELOG.md) 中。

*Issues, visual feedback, and Pull Requests are always welcome — please read [`CONTRIBUTING.md`](../CONTRIBUTING.md) before submitting. Every accepted contribution is credited here and in [`CHANGELOG.md`](../CHANGELOG.md).*
