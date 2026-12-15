# 云霄飞车 · Sky Rush

[在线乘坐](https://574400391.github.io/guoshanche/)

第一人称 3D 过山车小游戏。支持桌面和触屏浏览器，需要 WebGL 2。七条路线包含晴空海湾、落日峡谷、霓虹之城，以及四款限定主题。选关页使用场景插画，乘坐时由 Three.js 实时绘制。

## 手机浏览器

![扫码打开云霄飞车](art/mobile.png)

手机可直接用支持 WebGL 2 的浏览器打开[游戏首页](https://574400391.github.io/guoshanche/)或[恐龙乐园](https://574400391.github.io/guoshanche/?park=dino)。左右滑动底部卡片选关，点「开始乘坐」，滑动屏幕环顾，轻点右上角暂停。横竖屏都能玩，旋转手机时保留当前进度。

手机首次进入恐龙乐园默认使用流畅版，可在选关页手动选择精细版，选择保存在当前浏览器中。内置浏览器如果无法启动 3D 画面，可用系统 Safari 或 Chrome 打开。

## 限定路线

| 乐园 | 体验 |
| --- | --- |
| 恐龙乐园 | 从火山湖上空俯冲、从长颈恐龙身边掠水而过，再进入垂直回环和 270° 螺旋下降 |
| 巨神都市 | 从机甲脚下弹射起步，两次垂直回环，穿越夜色中的高楼 |
| 积木王国 | 从浮岛之间冲向水面，在连续起伏的坡顶体验短暂腾空，接着轴向滚转 |
| 小丑乐园 | 从 94 米高处俯冲，穿过小丑拱门，接连挑战滚转、螺旋下降和倒挂回环 |

用速度、视野、镜头起伏、风声和水花模拟加速与失重。设置中的「减弱镜头倾斜」可减小侧倾与视野变化，垂直回环和滚转仍会随轨道翻转。晴空海湾不含倒挂动作。

## 恐龙乐园画质对比

[精细版](https://574400391.github.io/guoshanche/?park=dino&quality=high) · [流畅版](https://574400391.github.io/guoshanche/?park=dino&quality=low)

两版使用同一条轨道和速度曲线。选中恐龙乐园后，在选关页切换画质。乘坐画面会显示当前模式和每秒帧数。精细版按需加载约 161 KB 的 GLB，下载或解码失败时本次乘坐自动使用流畅版。流畅版和其他乐园都不需要加载该模型。

[Blender 模型源文件](art/Lagoon.blend)包含长颈龙、剑龙、翼龙、棕榈和凤梨科植物。场景布局、水面、动画和地形见 [src/lagoon.js](src/lagoon.js)。生成脚本会输出到 tmp 目录，避免覆盖手工修改的美术源文件。在项目根目录执行下列命令可重新生成运行时资源，需使用 Blender 5.2 并将 blender 加入 PATH。

```sh
blender --background --factory-startup --python art/dinosaur.py
npx --yes @gltf-transform/cli@4.5.1 meshopt tmp/lagoon-raw.glb public/lagoon.glb --level medium
npm run build
```

运行本地预览后，在另一个终端执行 `node tests/lagoon.mjs` 可用 Chrome 对比 1920×1080 下前 20 秒的画面，检查切换画质和模型加载失败时的处理。该测试使用浏览器帧回调间隔估算帧率，受显卡、刷新率和系统负载影响。

## 玩法

- 手机左右滑动浏览路线。点击缩略图或用左右方向键切换场景。选择「开始乘坐」，车辆沿闭合轨道自动前进。
- 拖动鼠标或手指环顾，松开回正。空格暂停或继续。右上角可调节音乐和风声、播放速度、镜头倾斜与循环乘坐。
- 选择「搭建轨道」进入俯视编辑器。拖动节点调整位置，用滑块设置高度。1 号是起点，可在选中节点后加点，也可以删点、撤销或恢复预设。支持 4 至 32 个节点。
- 选择「下一段」可在当前节点和下一个节点之间加上弹射、垂直回环或轴向滚转。翻转段推荐使用相距 80 米以上、高度相近的两个节点。将连续节点降至 1 米即可体验掠水。
- 点击「试乘」体验当前设计，返回后可以继续编辑。点击「保存到本机」将覆盖当前场景的本地设计。再次进入同一场景的编辑器时自动载入。首页「开始乘坐」始终使用原始预设。
- 音乐在首次交互后由 Web Audio 合成。音量和设计存储在当前浏览器的 localStorage，不会上传。
- 速度根据轨道高差、阻力及最低牵引速度估算。调速改变模拟时间流速。自由搭建没有实体碰撞校验，交叉时请给轨道留出高度差。

## 开发和验证

使用 Node.js 22.12 或更新版。

```sh
npm ci
npm run dev
```

发布前执行以下命令，在本机预览生产版本。

```sh
npm run build
npm run preview
```

另开终端运行 `npm test`，测试使用 Playwright 和本机 Chrome。若预览端口不是 4173，可执行 `npm test -- http://127.0.0.1:实际端口/`。

手机布局和触控回归测试使用 Chrome 和 Playwright WebKit 的移动设备模拟。在本地预览启动后执行 `npx playwright install webkit` 和 `npm run test:mobile`，也可以通过 `npm run test:mobile -- http://127.0.0.1:实际端口/` 指定预览地址。

## GitHub Pages

本项目使用相对资源路径。构建输出在 `docs/`，包括所有运行时脚本、样式、字体和图片，不依赖外部 CDN。源码修改后重新运行 `npm run build`，将源码与生成的 `docs/` 一起提交并推送到 `main`。仓库的 Settings → Pages 选择 Deploy from a branch，分支为 `main`，目录为 `/docs`。

## 素材

选关插画见 [ART.md](ART.md)。标题使用 Noto Sans SC 字体子集，许可见 [OFL](public/OFL.txt)。Three.js 和 Lucide 许可见 [第三方声明](public/NOTICE.txt)。
