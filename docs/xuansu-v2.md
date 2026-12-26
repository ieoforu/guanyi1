# 观易 · 玄序 V2

以 `ff2feb63c3787a353134c72002c7bf1c91bcbca8` 为基线，工作分支为 `feat/xuansu-v2`。改动限于公开前端、回归测试和视觉资产。保留双 HTML 入口、Solid 2、StyleX、哈希路由、原来的数据存储方式和解读引擎。npm 依赖未变。

## 入口与视觉

| 入口 | 行为 | 主要文件 |
| --- | --- | --- |
| `/`、`/#/home` | 黑曜石折带、易之演化、五行、八卦、三种研习。始终可以进入工具 | Landing、XuScene、LandingFilm、XuPosters |
| `/#/library`、`/#/hex/20` | 风火家人第四爻变为天火同人。正门可以直达目录，详情直接显示原卦 | XuEntrance、YiReading、YiLandscape |
| `/#/ziwei` | 北极星和垣墙独立于南北斗，复用原有恒星投影和连线时序。排盘和星图各有入口 | XuEntrance、ZiweiWorkbench、ZiweiReader |
| `/#/qimen` | 九宫按洛书排列，南上北下。直达问事，旧入口 `/#/divination` 仍能定位工作区 | XuEntrance、QimenWorkbench、QimenLifeForm |
| `/#/explore` | 保留五行生克同流。子路径 genesis、bagua、palaces、stars、stars/film 保留原图卷与播放能力 | OriginJourney、HomeSections、ZiweiHomePortal |
| `/#/notebook`、`/#/sources` | 沿用记录、典籍及方法入口。导入和导出仍由原模块处理 | Journal、App |
| `/invite.html`、`/#/desk` | 邀请、私人工作台和账号操作独立于专题首屏。字标支持长按与空格键 | AccessMark、App |

`src/data/lifeStories.ts` 集中存放求职、租房、合作的九份解读。三个专题使用同一个 ModuleLifeExamples，方向键、Home、End 可以选择实例。原有 followPerspective 和 visitHistory 决定目标。易经对应 20、56、13 卦。紫微只切阅读主题，奇门只带入场景、步骤和答复状态。用户输入保留在原工作区，选择示例不自动排盘、保存或发送资料。历史项只记录返回定位及原有的会话引用。

## 动画与资源

- 首页首帧使用自行绘制的折带第 6 秒无字投影。横屏 1280×800，竖屏 576×1248。支持 WebGL 2 时生成曲面和粒子。软件渲染、丢失上下文或持续慢帧时使用 Canvas 2D。加载失败时标题和导航仍可操作。
- XuScene 遵循文档可见性、弹窗、用户暂停和减少动态效果偏好。临近视口预加载，约 55% 可见后选取离视口中点最近的一幕播放。路由离开会移除观察器和事件，释放渲染资源。动画参数留在绘制循环里。
- 第二幕与弹窗共用 LandingFilm。时间源仍是原 68 秒 sampleJourney，原有转盘和 40 秒《紫微垣》保留。离屏暂停不会覆盖手动暂停，结束画面保持到主动重播。减少动态效果时可手动播放。
- 五行使用项目已有的相生相克数据，八卦取引擎的真实三爻。五行局部材质可用 Vite 开发模式载入 `/scripts/bake-xu-elements.ts` 并调用导出的 `download()` 重新生成。纹理懒加载，缺失时显示程序绘制的后备图。设计参考图没有打入站点。
- 专题的真实星位、六爻与九宫示意独立于排盘计算。对照 Qimen 的 GRID 与 PALACES 可以复核图示。阅读区不使用新动画循环。移动设备输入前后字号一致，避免保存回访时产生位移。

## 复核

使用 Node.js 24。在干净检出里执行以下命令。

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run verify:chunks
npm run verify:citations
npm run preview
```

专项测试包括 landing、xu-scenes、xu-posters、qimen-solid-form、qimen-solid-workbench、yi-reading、bagua-atlas、dipper-film、genesis-journey、solid-reading-lifecycle 和 ziwei-reader-stars-render。与基线相比，只有 `genesisInk.js` 的开场绘制有意调整。「一阳复始」以单个光点升起，横向光线只在片尾「万象归一」收束时出现。

```sh
git diff ff2feb63c3787a353134c72002c7bf1c91bcbca8 -- src/three/genesisInk.js
git diff --exit-code ff2feb63c3787a353134c72002c7bf1c91bcbca8 -- 'src/three/genesis*' ':(exclude)src/three/genesisInk.js' 'src/three/dipper*' src/components/DipperFilm.tsx
```

浏览器复核时分别打开基线弹窗和新首页第二幕，暂停后将两块 Canvas 固定为 512×512，DPR 为 1。依次定位到 0、2.9、4、10、15、19、23、27、31、35、39、43、47、55、59、64、67.9 秒。等待两次浏览器绘制后，对照原始 RGBA 字节和两行字幕。17 组字幕应一致，仅 2.9 和 4 秒画面应有差异。另检查 3.4 秒光点两侧没有横线或条状光晕，66 秒仍有收束光线。

模拟尺寸覆盖 320、375、390、430 像素宽的竖屏、844×390 横屏和 1440×900 桌面。检查返回定位、弱网提前点击、无 WebGL、动态资源缺失、菜单键盘操作、减少动态效果与后台恢复。模拟器无法代替真实 iOS Safari 的地址栏、安全区、输入法和 GPU 测试。
