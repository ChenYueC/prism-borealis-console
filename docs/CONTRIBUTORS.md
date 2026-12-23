# Contributors / 社区贡献者名录

> **Borealis** 的每一次打磨都离不开社区伙伴的细致反馈与高质量贡献。无论是代码修复、根因剖析、兼容性验证还是视觉体验建议，我们都将在此永久记录并诚挚致谢。
>
> Every refinement of **Borealis** is shaped by our community. Whether through Pull Requests, root-cause diagnostics, compatibility testing, or visual feedback, every contribution is permanently credited here.

---

## Code Contributors / 代码贡献者（Pull Requests）

> 以下社区开发者已通过合并 PR 或保留原作者 Git `Author` 署名直接参与 **Borealis** 代码演进：

| Contributor / 贡献者 | PRs & Issues | Key Contributions / 核心贡献 |
|---|---|---|
| **[@ChenYueC](https://github.com/ChenYueC)**（晨月） | [PR #20](https://github.com/RMvdesi/prism-borealis-console/pull/20) · [#17](https://github.com/RMvdesi/prism-borealis-console/issues/17) · [#18](https://github.com/RMvdesi/prism-borealis-console/issues/18) · [#19](https://github.com/RMvdesi/prism-borealis-console/issues/19) | 修复设置页开启态开关被 `.bg-primary` 主按钮规则覆写变黑及 Tailwind v4 `translate` 叠加导致滑块飞出（#17）；补齐 Antigravity `v2.43.0` 设置侧栏 `Usage` 图标映射并消除 `.ag-br-kit-lead` 双倍间距（#18）；排除全屏 `media-modal` 不透明弹窗背景并防止 `BR_POP` 懒回收掐断 Base UI 退场动画（#19）；附 `tests/settings-media-modal.test.mjs` 回归单测（`ef103c5`）。<br>*Fixed checked Settings switches overridden to black and Tailwind v4 `translate` stacking on thumbs (#17), mapped Antigravity `v2.43.0` Settings `Usage` nav icon and zeroed duplicate `.ag-br-kit-lead` margin (#18), kept fullscreen `media-modal` transparent and excluded `[data-closed]` from `BR_POP` dialog/backdrop animations so closing never stalls (#19), with `tests/settings-media-modal.test.mjs` regression coverage (`ef103c5`).* |
| **[@lxd1313](https://github.com/lxd1313)**（李新栋） | [PR #14](https://github.com/RMvdesi/prism-borealis-console/pull/14) · [PR #15](https://github.com/RMvdesi/prism-borealis-console/pull/15) · [#10](https://github.com/RMvdesi/prism-borealis-console/issues/10) · [#11](https://github.com/RMvdesi/prism-borealis-console/issues/11) · [#12](https://github.com/RMvdesi/prism-borealis-console/issues/12) · [#13](https://github.com/RMvdesi/prism-borealis-console/issues/13) | 保护侧栏导航链接防关键词误藏并在空闲时安全恢复节点（PR #14 / #10，`2a8dd11`）；将实时语音停靠浮窗移出内联胶囊并解锁激活态高度限制（#11）、关闭快捷设置弹窗后彻底卸载 DOM 防挡侧栏内置浏览器（#12）、加固抽屉 `[data-closed]` 禁用点击与浏览器挖洞透传规则（#13）（PR #15，`b13eafd`）；附 `tests/icons-status.test.mjs` 与 `tests/voice-qs-browser-hole.test.mjs` 完整回归单测。<br>*Protected sidebar nav links against keyword misclassification and safely restored hidden nodes on idle (PR #14 / #10, `2a8dd11`); excluded live-docked voice overlays from inline-pill rules and unlocked active `voice-live-pill` height (#11), unmounted `#ag-br-qs-popover` on close before disabling its stylesheet (#12), hardened `.aux-drawer-*[data-closed]` and `[data-has-browser-hole="true"]` rules (#13) (PR #15, `b13eafd`); added `tests/icons-status.test.mjs` and `tests/voice-qs-browser-hole.test.mjs`.* |

---

## Issue Reporters & Diagnostics / 社区问题定位与反馈

- **[@ChenYueC](https://github.com/ChenYueC)** — [#4](https://github.com/RMvdesi/prism-borealis-console/issues/4)、[#5](https://github.com/RMvdesi/prism-borealis-console/issues/5)、[#6](https://github.com/RMvdesi/prism-borealis-console/issues/6)、[#7](https://github.com/RMvdesi/prism-borealis-console/issues/7)、[#8](https://github.com/RMvdesi/prism-borealis-console/issues/8)、[#9](https://github.com/RMvdesi/prism-borealis-console/issues/9)、[#16](https://github.com/RMvdesi/prism-borealis-console/issues/16)：连续提交多条极高复现度的首页浮层重叠、提问导航（`≡`）样式、内置浏览器地址栏双层 URL、预览后缩略图消失、浅色文件预览黑底黑字、主对话区悬停位移抖动与常态主页灵感胶囊重叠报告，并深度排查 [#17](https://github.com/RMvdesi/prism-borealis-console/issues/17)–[#19](https://github.com/RMvdesi/prism-borealis-console/issues/19)。
- **[@lxd1313](https://github.com/lxd1313)** — [#11](https://github.com/RMvdesi/prism-borealis-console/issues/11)、[#12](https://github.com/RMvdesi/prism-borealis-console/issues/12)、[#13](https://github.com/RMvdesi/prism-borealis-console/issues/13)：源码级精准定位实时语音停靠浮窗、快捷设置弹窗残留阻断点击与抽屉关闭态/浏览器挖洞问题，并直接提交回归测试与修复。
- **[@awasllll0317](https://github.com/awasllll0317)** — [#10](https://github.com/RMvdesi/prism-borealis-console/issues/10)：准确反馈侧栏会话标题含「确认 / 等待 / 审批」关键词时整行被误藏无法点击的边界问题。
- **[@orbitoo](https://github.com/orbitoo)** — [#3](https://github.com/RMvdesi/prism-borealis-console/issues/3)：反馈高刷屏下首页 3D 引擎与发送球无锁帧满载导致发热的问题，推动接入 `targetFps`、`batterySaver` 与 `subtle` 档位限帧。
- **[@Breeze1114](https://github.com/Breeze1114)** — [#2](https://github.com/RMvdesi/prism-borealis-console/issues/2)：反馈左侧项目列表与子会话层级样式问题，推动双态素烧文件夹与阶梯缩进对齐优化。
- **[@brvieee-sama](https://github.com/brvieee-sama)** — [#1](https://github.com/RMvdesi/prism-borealis-console/issues/1)：率先反馈配额池显示「等待同步」问题，协助排查定位到宿主侧配额同步桥。

---

## How to Contribute / 参与贡献

欢迎通过 [Issues](https://github.com/RMvdesi/prism-borealis-console/issues) 提交缺陷复现与视觉体验建议，或通过 [Pull Requests](https://github.com/RMvdesi/prism-borealis-console/pulls) 参与改进。提交前请阅读根目录 [`CONTRIBUTING.md`](../CONTRIBUTING.md)；每次版本更新的详细社区致谢也会同步记录在 [`CHANGELOG.md`](../CHANGELOG.md) 中。

*Issues, visual feedback, and Pull Requests are always welcome — please read [`CONTRIBUTING.md`](../CONTRIBUTING.md) before submitting. Every accepted contribution is credited here and in [`CHANGELOG.md`](../CHANGELOG.md).*
