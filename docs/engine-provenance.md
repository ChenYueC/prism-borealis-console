# 四套引擎来源调查

**结论**　两组历史工作副本都能追溯到旧发行物。尚未找到可从这些源码确定性再现现行四份产物的完整配方。本次只读，未导入、运行或修改外部工程，未触碰渲染逻辑。

## 证据

两组副本的四个预编文件逐一相同。用 Git 文件对象 ID 对照本仓 main 历史，四份均与初始化提交 `bf5e62c`（0.1.0-beta.1）对应文件完全相同。文件名前缀为 borealis-，后缀为 .bundle.js。

|引擎|旧 B|当前 B|旧 Git 对象 ID 前 12 位|现行 SHA-256 前 16 位|
|---|---:|---:|---|---|
|orb-v7|316658|304945|7067fa72d867|598F617CA5625574|
|props-3d|840674|549065|2d0abee3f53c|3E7FF4AD9AF888B7|
|fluid-stage|80739|79586|76b4ed2adee1|845BD266C08681D5|
|kit-status|79798|60518|10138fef48ac|4D9333FE91912B5A|

两份源码的 SHA-256 前缀如下。A 为概念归档，B 为后续画室工程。文件内容相同只能证明该文件一致，不能证明整包可复现。

|相对源码入口|A|B|说明|
|---|---|---|---|
|src/homeV4/orbHost.ts|FCEDD87D5D2A6F80|C7484928CCD303B9|A 第 141 行导出 createBorealisOrbHost，依赖导演、眼神、渲染和动作模块|
|src/homeV4/props3DStage.ts|B67BDD6D828A14DF|27603B36D4149FC7|A 第 615 行导出 createProps3DStage。两版忽略行尾后仍有 856 行增、41 行删|
|src/homeV4/fluidBackdrop.ts|4BD30AD02F16F630|8C27A01BDB10C3E0|A 第 333 行、B 第 349 行导出 createFluidBackdrop|
|src/borealisOrb/src/render.js|CF58A3C1536C0C15|CF58A3C1536C0C15|两版一致|
|src/kit/morphEngine.ts|CD67B54C4C8F572A|CD67B54C4C8F572A|第 220 行导出 getMorphPathD|
|src/kit/inProgressClock.ts|54CB9A4700CDBF90|54CB9A4700CDBF90|候选依赖|
|src/kit/wavyProgress.ts|74195A43F77214D3|74195A43F77214D3|候选依赖|

## 进入源码恢复前的决策

1. 先确认使用许可、原始锁文件与独立打包入口。两套工程均声明 Vite 和 Three.js，不能把工程的普通网页构建当作 DLC 的 IIFE 构建。不得把开发工具带入运行包。
2. 先在独立暂存区复现初始化提交的四个对象，保留输入与输出摘要。逐一调查中间演进，特别是 `8506748` 的图形调整、`5e83801` 的 LTC 外置、`03f6251` 与 `744e262` 的优化、`a219c61` 的环境反射同步。清点缺失变更后再由负责人决定是否施工。
3. 验证 `assets/shaders/props-ltc.glsl` 的读取路径、球体懒启动、环境版本递增、状态环释放、纹理和几何。保留 160×48 顶环和双环轮廓，四画室深浅双极截图和帧间隔缺一不可。
4. 按模块切分前先测各依赖的真实贡献。没有证据证明共享依赖已足够消除全部体积差额。若不能同时满足视觉和装载契约，保持发布阻断并报告缺口。
