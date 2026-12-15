# 把模板改成自己的产品

[返回首页](../README.md) · [配置对话与发布](deployment.md)

## 先选起点

- 展示家电、相机、App 或服务流程，从 [starter](../products/starter/) 复制。每个功能可以是一张产品图、一张操作截图或一个步骤。
- 制作带关节动作、镜头和讲解的发布会，参考 [forma](../products/forma/)。机器人几何形状、动作和语言规则是为 F-01 单独设计的。更换 3D 主体还要编写对应的模型和动画。

`npm run create -- my-product` 生成轻量版副本。目录名以字母或数字开头，可包含短横线和下划线。`--product` 指定目录名，`template` 选择页面实现。例如 `my-product` 的 `template` 仍是 `starter`。

## 一份能运行的产品配置

把下面的内容写入新建的 `products/my-product/product.json`。这里沿用命令复制的 `dial.svg`，便于先测试，再替换图片。

```json
{
  "template": "starter",
  "brand": "SENRO",
  "model": "Arc Mini",
  "category": "桌面音箱",
  "tagline": "一只手，控制整张歌单。",
  "description": "桌面上的音乐控制器，放在键盘旁边就能操作。",
  "accent": "#365c48",
  "features": [
    {
      "id": "dial",
      "title": "音量旋钮",
      "description": "顺时针旋转可提高音量，轻按一次暂停播放。",
      "image": "dial.svg",
      "keywords": ["音量", "声音", "旋钮", "暂停"]
    }
  ],
  "specs": [
    ["重量", "680 g"],
    ["供电", "USB-C"]
  ]
}
```

运行 `npm run dev -- --product my-product`，输入「怎么调音量」和「重量是多少」。前一个问题命中功能，后一个问题读取规格。只有一张图时，翻页按钮会自动禁用。

| 字段 | 编辑约定 |
| --- | --- |
| `brand`、`model`、`category` | 品牌、主标题、产品类别。使用纯文本。 |
| `tagline`、`description` | 一句定位与一段使用场景，精简措辞更适合小屏。 |
| `accent` | 六位十六进制颜色，如 `#365c48`。 |
| `features` | 至少一项，数组顺序决定页面顺序。第一项的图片是首图。 |
| `id` | 每项使用 1 至 12 个小写英文字母，不能重复。`talk` 保留给纯对话。 |
| `title`、`description` | 功能名称与说明，供展示、本地回答和云端讲解复用。 |
| `image` | 仅填同级 `images/` 下的文件名，支持 WebP、PNG、JPEG、AVIF 和 SVG。图片会嵌入页面，建议先压缩并清理元数据。 |
| `keywords` | 至少一个关键词。优先用用户会说的词，如「调大声」「配对」。多个功能命中时，匹配词的总长度决定优先级。 |
| `specs` | 至少一组名称和值，均为字符串。保留单位，如 `["续航", "8 小时"]`。 |

修改资料后停止并重新启动预览。配置校验由 [scripts/product.mjs](../scripts/product.mjs) 完成。页面结构、颜色和本地匹配分别在 [layout.html](../src/starter/layout.html)、[styles.css](../src/starter/styles.css)、[showcase.js](../src/starter/showcase.js) 中。

## 如何让回答带动演示

以音箱的 `pair` 为例，用户问「手机和电脑能一起连吗」时，浏览器和服务端都会使用同一个功能编号。

1. 本地模式按规格名与关键词匹配。云端模式由服务端把功能编号、名称和说明整理为模型可用的产品资料。
2. [共享对话客户端](../src/shared/chat.js) 解析回复。只有已定义的编号才能切换图片，其他回复按 `talk` 展示。
3. 轻量版的 `select(index)` 更新图片、计数和说明。要加入自己的交互，例如切换软件预览面板，可在这里根据 `feature.id` 调用本地写好的函数。模型只需选择编号。

## 修改 FORMA 机器人

![F-01 机体概览和热点按钮](images/overview.webp)

| 想改的内容 | 入口 |
| --- | --- |
| 型号、六张图的标题、三章机体介绍、四个特写标题、三组规格 | [product.json](../products/forma/product.json)。第一组前两行对应高度与肩宽。 |
| 图集和特写图 | [images/](../products/forma/images/)。更换画面后检查 [layout.html](../src/forma/showroom/layout.html) 的热点位置、图片描述和轮廓。 |
| 欢迎问题、指令示例、发布演示顺序 | [tour.json](../products/forma/tour.json) 的 `welcomes`、`prompts`、`demo`。每个动作的 `duration` 单位是毫秒。 |
| 模型身份、事实与主题 | [ai.json](../products/forma/ai.json)。云端讲解使用这些内容。 |
| 本地回答、追问和指令解析 | [dialogue.js](../src/forma/experience/dialogue.js)。产品名称、创作者和参数的本地答复需与产品资料同步调整。 |
| 主题与动作序列 | [scenes.js](../src/forma/experience/scenes.js)。`interpret` 识别话题，`build` 将话题编成动作和台词。 |
| 语音、播放时序、打断与重置 | [voice.js](../src/forma/experience/voice.js) 和 [session.js](../src/forma/experience/session.js)。 |
| 模型外形、动作控制与备用绘制 | [model.js](../src/forma/robot/model.js)、[stage.js](../src/forma/robot/stage.js)、[software-renderer.js](../src/forma/robot/software-renderer.js)。 |

想调整「怎么拿稳玻璃球」的演示，先在 `scenes.js` 查找 `case 'touch'`。默认流程依次托球、展示手部特写、继续讲解握力。已经托球时会采用另一组动作。左右方向以机器人自身为准。

新增主题时，保持 `ai.json` 的 `facts` 与 `scenes.js` 的 `topics` 编号一致，补充本地匹配、动作序列与 [场景测试](../tests/scenes.cjs)。如果增加全新动作，还需实现动作控制和备用渲染。用 `npm test` 验证，最后在浏览器检查连续指令、打断演示和转移话题。
