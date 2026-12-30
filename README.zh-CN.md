<div align="center">

# Borealis

**面向 Google Antigravity 与 Obsidian Prism 的独立陶瓷质感 × WebGL2 主题 · 测试版**

[**English**](./README.md) · [**简体中文**](./README.zh-CN.md) · [**更新日志**](./CHANGELOG.md) · [**贡献者**](./docs/CONTRIBUTORS.md) · [**参与贡献**](./CONTRIBUTING.md) · [**Obsidian Prism**](https://github.com/RMvdesi/obsidian-prism) · [**开源协议 (GPL-3.0)**](./LICENSE)

![Borealis 双极陶瓷首页与活体 M3E 变形时钟预览](./assets/renders/hero-borealis-home.png)

> **Borealis 仍在测试中。** 独立运行壳和 Prism DLC 共享主题资源。在不安装 Prism 的干净环境完成安装、使用、升级恢复和卸载验收后，才考虑 1.0 正式版。

</div>

---

## 安装与自动更新

Borealis（`theme-borealis` `v0.2.4`）以 **唯一跨平台整包** 形式分发，同时内置独立运行壳与经签名的 [`prism-dlc/`](./prism-dlc/) 载荷：

### 安装前请读

- 独立壳使用本机调试连接读取工作窗口状态并加载界面。安装器会登记插件、备份宿主设置，并可能修改 Windows 启动快捷方式或创建 macOS / Linux 启动器，加入 `--remote-debugging-port=0`。调试接口有较高权限，请勿向网络开放。使用 `--no-shortcut` 可跳过启动器变更，完整主题仍需可用的本机调试连接。
- 这是独立项目，尚未确认 Google 对该接入方式的许可。使用前请核对 [Antigravity 条款](https://antigravity.google/terms/) 和组织规定。不启用独立壳时可单独选择 `themes/` 中的轻装预设，完整动态效果需另行验证。
- 默认启用 GitHub 发行检查，可在设置中关闭后台检查。旧 V2 包只自动更新验签覆盖的 DLC。外壳替换还需要已签的外层摘要。Borealis 会在本机处理宿主界面状态，头像可能使用宿主提供的图片地址。
- 运行 `node tools/diagnose.mjs` 可查看离线包检查结果。先在本机预览，再决定是否分享。不要发送完整配置、聊天、账号、调试日志或未遮挡的截图。遇到安全软件警告请暂停安装、核对来源和摘要，勿关闭防护。

### 方式一 · 独立运行（无需安装 Obsidian Prism）
1. 从 GitHub Releases 下载 `borealis-v0.2.4.zip` 并解压到本地目录。
2. 运行解压目录内的跨平台安装脚本：
   - **Windows**：`tools\install.cmd`（或 `node tools/install.mjs --install`）
   - **macOS / Linux**：`sh tools/install.sh`（或 `node tools/install.mjs --install`）
3. Prism 接管时，独立壳停止渲染和更新检查。卸载或禁用 Prism 后，独立壳重新检测宿主。
4. 卸载可用 `tools\uninstall.cmd` 或 `sh tools/uninstall.sh`。卸载会删除独立壳数据和偏好。若 Prism 仍需本地调试，保留启动参数和本地单向摘要记录。宿主配置备份也会保留。

### 方式二 · 在 Obsidian Prism 内安装
1. 安装或更新 **Obsidian Prism**（`v1.1.0+`）。
2. 打开 **Prism Dock**（快捷键 `Alt+Shift+P` 或点击顶栏棱镜图标），进入 **主题（Themes）** 面板。
3. 选择 **Borealis**，点击 **下载安装** 并一键启用。
4. 更新均通过 [`prism-dlc/dlc.manifest.json`](./prism-dlc/dlc.manifest.json) 的 Ed25519 V2 签名与逐文件 SHA-256 校验。*（提示：通过 Obsidian Prism 商店分发时，待 Obsidian Prism 同步支持 `prism-dlc/` 嵌套整包的新版上线后，将自动切换识别该唯一整包。）*

> **主题能力说明**：Borealis 是一套完整自洽的双极陶瓷视觉环境（`supportsWallpaper: false`、`supportsMascot: false`），内置 4 套纯色首页氛围预设（*暖陶*、*丁香*、*薄荷*、*深海夜*）。

---

## 视觉与交互亮点

### 1. 双极陶瓷首页展台 × 1K 天鹅绒 WebGL2 伴生球
- **四套纯净氛围预设**：自由切换 *暖陶*、*丁香*、*薄荷*、*深海夜* 四套纯色工作室，每套均统一编排 Material 3 Expressive 变形展台、悬浮 3D 雕塑、`Google Sans Flex` 可变字体排印与细腻陶瓷声学反馈。
- **活体 M3E 变形时钟**：单击在多套 M3E 几何轮廓间平滑变形，双击在极简数字时钟与双针模拟时钟之间无漂移切换。
- **高刷限帧与低耗休眠**：全面接入 `targetFps`、`batterySaver` 与 `subtle` 档位；升级 1K 微绒贴图（GPU 显存 **`-75%`**），切入工作台或不可见时自动降至 `0 fps`。

### 2. 极简阅读流 × 陶瓷代码井 × 三合一工程级 Diff
- **无框石墨与净瓷双极底盘**：专为长时间高强度研发校色（暗态石墨 `#17181C` × 亮态净瓷 `#F1F3F7`），去除冗余灰细线边框，保持高可读对比度与低视觉疲劳。
- **多语代码井与行内 Diff**：支持多语言语法高亮、超过 12 行自动折叠与软换行开关；三合一工程级行内 Diff 集成双列行号、词级差异高亮与上下文一键展开，并配套划词浮条（引用 / 解释 / 追问）。
- **素烧双态文件夹与清晰层级**：收起闭合轮廓 ↔ 展开微开口柔实心文件夹（零灰圆箭头、零悬停乱旋转），子会话与「再显示 N 项」精准对齐项目名称正下方。
- **窄屏零溢出适配**：在 `550px` 紧凑分屏下依然保持零横向滚动条与完整信息层级。

![Borealis 工作台阅读流、陶瓷代码井与三合一工程级行内 Diff](./assets/renders/workspace-flow-and-code.png)

### 3. 无框空间输入台 × 扁平遥测 × 双片悬浮模型选择器
- **纯色无框双片浮卡**：模型列表与推理深度两片空间悬浮（`#FFFFFF` / `#222328`），采用 `tabular-nums` 等宽数字对齐多池额度进度与稳守水银滑块。
- **素烧轻字遥测与 2×2 纯视觉快捷面板**：完整底栏芯片搭配单列无边框 Pixel 风格详卡，以及极简 2×2 纯视觉快捷设置面板。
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
| [`prism-dlc/`](./prism-dlc/) | 官方 Ed25519 V2 签名主题 DLC 载荷（含 `dlc.manifest.json`、分层 CSS、4 个 WebGL2 引擎包、运行时脚本、封面与内嵌媒体资源，共 48 个文件）。 |
| [`standalone/`](./standalone/) | 零依赖独立运行引擎、双模让位/复燃垫片与解耦自动更新器。 |
| [`themes/`](./themes/) | 内置官方暗色/亮色 `/theme` 素烧打底预设。 |
| [`tools/`](./tools/) | 跨平台安装/卸载脚本、唯一整包打包自检（`pack-release.mjs`）与版本齐平工具（`bump-version.mjs`）。 |
| [`CHANGELOG.md`](./CHANGELOG.md) | 中英双语更新日志（`English Summary` → `中文更新摘要`）。 |
| [`assets/renders/`](./assets/renders/) | Borealis 首页、工作台、模型选择器与 7 态流体按钮官方高清视觉展示图。 |
| [`assets/covers/`](./assets/covers/) | 主题库暗态与亮态官方封面预览（`borealis-dark.webp`、`borealis-light.webp`）。 |
| [`LICENSE`](./LICENSE) | GNU General Public License v3.0 开源许可证全文。 |

---

## 开源协议与上游素材致谢

- **开源协议**：本项目遵循 **GNU General Public License v3.0（`GPL-3.0-only`）**，详见 [`LICENSE`](./LICENSE)。
- **字体**：**Google Sans Flex** 遵循 [SIL Open Font License 1.1](https://openfontlicense.org/)。
- **环境光与材质贴图**：棚拍 HDRI 环境光（[Poly Haven](https://polyhaven.com/)）与 PBR 微绒表面贴图（[ambientCG](https://ambientcg.com/)）均遵循 [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)。

## 致谢与贡献者

**Borealis** 的每一次打磨都离不开社区伙伴的热情参与——无论是精准的 Pull Request 与回归测试，还是清晰的根因定位与体验反馈。

- **社区贡献者完整名录**：详见中英双语致谢页 [`docs/CONTRIBUTORS.md`](./docs/CONTRIBUTORS.md)。
- **欢迎参与贡献**：请阅读 [`CONTRIBUTING.md`](./CONTRIBUTING.md) 了解 `npm test` 自检、`40,960 B` 单文件预算、纯 ASCII CSS 与 `0 :has(` 规范，以及维护者如何在保留原作者 Git `Author` 署名的前提下统一完成 Ed25519 V2 重签。

## 支持与赞助

**Obsidian Prism** 与全部官方扩展包（含 **Borealis**）永久 **100% 免费开源（`GPL-3.0-only`）**，不设任何付费专属功能或特权。如果这个主题让你的工作台更舒适，欢迎纯自愿请维护者喝杯咖啡：

- **国内用户**：[爱发电 / Afdian (`afdian.com/a/RMvdesi`)](https://afdian.com/a/RMvdesi)
- **国际用户**：[Ko-fi (`ko-fi.com/rmvdesi`)](https://ko-fi.com/rmvdesi)
