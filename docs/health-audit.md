# Borealis 全科会诊分级单

基线 a219c61，版本 0.2.4。行号指向基线。先验 31 套与卫生、签名全绿。测试在隔离临时目录运行。以下是施工前分级与边界，表中风险依次为视觉、功能回归。

## P0 立刻必治

|定位与触发|收益与施工范围|风险|
|---|---|---|
|standalone/main.mjs:337–354、427–476、503–504，standalone/auto-updater.mjs:602–619。让位 stop 后重用永久 stopped 实例。连接期间停机仍可注册会话，空列表不关闭末窗|重建更新器，处理过期连接，按端点清退会话，检查 evaluate 结果和归属，释放心跳。落地|低、中|
|standalone/auto-updater.mjs:417–469、581–599，standalone/dlc-loader.mjs:306–320。签名仅覆盖内包，外壳却随之写入，标签新而内包旧也能进入交换|落地 V2、版本和外壳摘要绑定。没有可信外层清单时只更新已验证的 DLC。失败不清掉恢复副本，终止后不再交换|无、中|
|tools/install.mjs:63–88、247–301。损坏的宿主配置被当空对象，写配置前已删除旧安装|写前严格预读，保留旧目录至配置落盘，备份与路径检查。落地|无、中|
|prism-dlc/borealis-home-stage.js:229–245。工厂返回实例后 setPalette、paintNow 等抛错时直接丢引用。迟到的 onReady 可指向下一代球体|在候选外层清理半初始化实例，约束回调所属挂载代次，保留全部引擎代码|中、中|

## P1 核心架构升级

|定位与触发|收益与施工范围|风险|
|---|---|---|
|prism-dlc/borealis-prism-compat.js:1、borealis-home-stage.js:25–397、borealis-styles-islands.css:1、standalone/dlc-loader.mjs:350–428。单行配额、遥测与浮层耦合，懒样式标签不能跨文件，12 个文件余量不到 200 B|落地离线候选构建与顺序映射，按职责分离，整段保留样式标记和作用域，测试源与产物同步。现有签名目录保留为生产基准，候选须审核重签|中、中|
|standalone/standalone-shim.js:635–679、721–747，prism-dlc/borealis-model-picker.js:408–410、567。弹层直接移除不触发属性回调，选择器回退点击可在销毁后触发|落地弹层解绑和延迟点击回收。保留 bus-router.js:676、788 的拖拽和流式时序|低、低|
|standalone/asset-rpc.mjs:12–26、46–61、92–170，standalone/cdp-client.mjs:68–78、156–190。LRU 未约束在途回复，连接握手失败后仍可收到 open|落地端点、文件身份与在途预算，单次回复及迟到连接清理|低、中|
|standalone/config-store.mjs:183–201、311–340，standalone/main.mjs:53–72，standalone/win-lnk.cjs:205–220。原子 rename 不涵盖读取与合并，快捷方式可能在写前发生变化|落地竞争检测、拒绝坏文件，保留原有设置。只处理自有路径|无、中|
|standalone/zip-utils.mjs:150–179。只校验中央目录名称，局部头不一致仍进入解压|落地双头一致性与冲突校验，保留已有上限和 CRC|无、低|

## P2 仅出蓝图，待拍板

1. prism-dlc/engines/borealis-{orb-v7,props-3d,kit-status,fluid-stage}.bundle.js:1 与 borealis-home-stage.js:110、229–245、borealis-icons-status.js:65。四个封闭 IIFE 经两个懒 getter 和两个即时导出供控制器使用。合计 994114 B，原始脚本与样式 2220748 B。直接按字节切会破坏词法闭包，改写绘制路径风险高。先取得四套原始源码、构建器版本和资源许可，复现原始字节及懒启动时序，再把共享渲染依赖抽到显式工厂，按独立语法单元分片。逐项对比着色器源、网格、纹理、反射帧、时钟与 dispose，测量真实 Ch30 注入字节后签名。压缩 ZIP 大小不能证明注入上限。
2. prism-dlc/borealis-bus-router.js:324、594、676、788，borealis-client.js:259、395、430，borealis-swarm-glyphs.js:457–534、636。局部观察器的节拍、可见性和拖拽锁不同。先在真实侧栏、会话流与弹窗上记录 observe 目标和每帧扫描数；只合并同目标同过滤器回调，复测 75 到 300 Hz 与 reduced motion 后再替换。收益为减少重复扫描，视觉和功能风险均高。
3. standalone/prism-detector.mjs:85–141、standalone/main.mjs:324–334。长休眠仍有低频文件探测。先验证三平台目录替换和事件遗漏，再以目录监听合并唤醒，保留失效回退和 PID 死亡检查。收益为降低空闲唤醒，视觉风险低，复燃风险中。
