<div align="center">

# Borealis（Beta）

**Google Antigravity / Obsidian Prism 官方陶瓷质感 × WebGL2 极光主题**

[**English**](./README.md) · [**简体中文**](./README.zh-CN.md) · [**Obsidian Prism**](https://github.com/RMvdesi/obsidian-prism) · [**开源协议 (GPL-3.0)**](./LICENSE)

![Borealis 双极陶瓷首页与活体 M3E 变形时钟预览](./assets/renders/hero-borealis-home.png)

> **Beta 抢先体验**：现已登陆 **[Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) `v1.1.0+`** 的 **Prism Dock → 主题库**，支持一键预览、下载安装与自动更新（源码包位于 [`prism-dlc/`](./prism-dlc/)，经 Ed25519 V2 签名与全文件 SHA-256 校验）。
>
> **独立版预告**：面向原版 Google Antigravity（无需安装 Obsidian Prism）的 **独立主题版** 正在收尾打包，敬请期待。

</div>

---

## 安装与自动更新（Beta）

Borealis（`theme-borealis` `v0.1.0-beta.1`）当前作为官方签名主题 DLC 分发，适配 **[Obsidian Prism](https://github.com/RMvdesi/obsidian-prism) `v1.1.0-beta.5+`**：

1. 安装或更新 **Obsidian Prism** 至 `v1.1.0+`。
2. 打开 **Prism Dock**（快捷键 `Alt+Shift+P` 或点击顶栏棱镜图标），进入 **主题（Themes）** 面板。
3. 选择 **Borealis**，点击 **下载安装** 并一键启用。
4. 后续 Beta 与正式版更新均通过 [`prism-dlc/dlc.manifest.json`](./prism-dlc/dlc.manifest.json) 的 Ed25519 V2 签名及逐文件 SHA-256 校验，在 Prism Dock 内自动安全更新。

> **主题能力说明**：Borealis 是一套完整自洽的双极陶瓷视觉环境（`supportsWallpaper: false`、`supportsMascot: false`），内置 4 套纯色首页氛围预设（*暖陶*、*丁香*、*薄荷*、*深海夜*），可在 Prism Dock 中直接切换。

### 独立版（即将推出）

如果你希望在纯净原版 Google Antigravity 上直接使用 Borealis（不依赖 Obsidian Prism），零外部依赖的独立安装包正在收尾测试中，将在 Beta 稳定后在本仓库发布。

---

## 视觉与交互亮点

### 1. 双极陶瓷首页展台 × 2K 天鹅绒 WebGL2 伴生球
- **四套纯净氛围预设**：自由切换 *暖陶*、*丁香*、*薄荷*、*深海夜* 四套纯色工作室，每套均统一编排 Material 3 Expressive 变形展台、悬浮 3D 雕塑、`Google Sans Flex` 可变字体排印与细腻陶瓷声学反馈。
- **活体 M3E 变形时钟**：单击在多套 M3E 几何轮廓间平滑变形，双击在极简数字时钟与双针模拟时钟之间无漂移切换。
- **后台零帧挂起**：切入工作台或不可见时自动将 WebGL2 渲染降至 `0 fps`，兼顾质感与续航。

### 2. 极简阅读流 × 陶瓷代码井 × 三合一工程级 Diff
- **无框石墨与净瓷双极底盘**：专为长时间高强度研发校色（暗态石墨 `#17181C` × 亮态净瓷 `#F1F3F7`），去除冗余灰细线边框，保持高可读对比度与低视觉疲劳。
- **多语代码井与行内 Diff**：支持多语言语法高亮、超过 12 行自动折叠与软换行开关；三合一工程级行内 Diff 集成双列行号、词级差异高亮与上下文一键展开，并配套划词浮条（引用 / 解释 / 追问）。
- **窄屏零溢出适配**：在 `550px` 紧凑分屏下依然保持零横向滚动条与完整信息层级。

![Borealis 工作台阅读流、陶瓷代码井与三合一工程级行内 Diff](./assets/renders/workspace-flow-and-code.png)

### 3. 无框空间输入台 × 双片悬浮模型选择器
- **纯色无框双片浮卡**：模型列表与推理深度两片空间悬浮（`#FFFFFF` / `#222328`），采用 `tabular-nums` 等宽数字对齐多池额度进度与稳守水银滑块。
- **全键盘与触感微反馈**：完整支持 `↑ / ↓` 切换模型、`← / →` 或 `Tab` 切推理深度、`Enter` 确认、`Esc` 关闭并归还焦点，并配合按压邻居轻推的细腻交互手感。

### 4. 工作台 × 首页同源 7 态 WebGL2 流体主按钮（Action Orb）
- **全生命周期无缝形变**：同一枚 WebGL2 四色极光流体球贯通首页与工作台，自然覆盖 `idle`（随预设校色的静息陶豆）→ `ready`（四色极光发射箭头）→ `voice`（三柱声波悬停切发送）→ `running`（圆角停止方块）→ `steer`（横向插话排队胶囊）→ `waiting`（待审批微呼吸三点）→ `settling`（完成轻闪对勾）全部 7 种实时状态。

| 无框空间输入台与双片模型选择器 | 7 态 WebGL2 流体主按钮（Action Orb） |
| :---: | :---: |
| ![Borealis 输入台与双片模型选择器](./assets/renders/composer-and-model-picker.png) | ![Borealis 7 态流体主按钮](./assets/renders/action-orb-7states.png) |

---

## 仓库目录结构

| 路径 | 说明 |
| :--- | :--- |
| [`prism-dlc/`](./prism-dlc/) | 官方 Ed25519 V2 签名主题 DLC 源码包（含 `dlc.manifest.json`、分层 CSS、4 个 WebGL2 引擎包、运行时脚本、封面与内嵌媒体资源，共 46 个文件）。 |
| [`assets/renders/`](./assets/renders/) | Borealis 首页、工作台、模型选择器与 7 态流体按钮官方高清视觉展示图。 |
| [`assets/covers/`](./assets/covers/) | 主题库暗态与亮态官方封面预览（`borealis-dark.webp`、`borealis-light.webp`）。 |
| [`LICENSE`](./LICENSE) | GNU General Public License v3.0 开源许可证全文。 |

---

## 开源协议与上游素材致谢

- **开源协议**：本项目遵循 **GNU General Public License v3.0（`GPL-3.0-only`）**，详见 [`LICENSE`](./LICENSE)。
- **字体**：**Google Sans Flex** 遵循 [SIL Open Font License 1.1](https://openfontlicense.org/)。
- **环境光与材质贴图**：棚拍 HDRI 环境光（[Poly Haven](https://polyhaven.com/)）与 PBR 微绒表面贴图（[ambientCG](https://ambientcg.com/)）均遵循 [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)。

## 支持与赞助

**Obsidian Prism** 与全部官方扩展包（含 **Borealis**）永久 **100% 免费开源（`GPL-3.0-only`）**，不设任何付费专属功能或特权。如果这个主题让你的工作台更舒适，欢迎纯自愿请维护者喝杯咖啡：

- **国内用户**：[爱发电 / Afdian (`afdian.com/a/RMvdesi`)](https://afdian.com/a/RMvdesi)
- **国际用户**：[Ko-fi (`ko-fi.com/rmvdesi`)](https://ko-fi.com/rmvdesi)
