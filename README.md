# Product Intro Template · 交互式产品介绍模板

把产品特写、功能说明和用户问答放进同一个页面。访客问音箱「怎么连接手机」，页面会切到蓝牙配对示意图。问机器人「怎么拿稳玻璃球」，它会托起球，边讲解边展示指尖动作。

**做自己的产品页，从 `starter` 开始。体验 3D 发布会，直接运行默认的 `forma`。** 两个示例都能在没有 API Key 的情况下运行。访客无需注册或下载模型。

![FORMA F-01 在线体验，左侧为可旋转的机器人，右侧为实时对话面板](docs/images/forma.webp)

| [轻量产品页 · SENRO Arc 01](products/starter/product.json) | [3D 展厅 · FORMA F-01](products/forma/product.json) |
| --- | --- |
| ![音箱图片、功能卡片与问答](docs/images/starter.webp) | ![机器人产品概览与部件热点](docs/images/overview.webp) |
| 换一份 JSON 和图片，展示硬件、软件界面或服务流程。 | 体验语音控制、发布演示、部件特写、参数表、图集与点云视图。 |

## 本地启动

使用 **Node.js 22.13 或更高版本**。构建脚本只用 Node 内置模块，Three.js 和字体随仓库提供。下载 ZIP 并解压后，在含 `package.json` 的目录运行 `npm run dev`。使用 Git 的话，执行以下命令。

```sh
git clone https://github.com/xie750/product-intro-template.git
cd product-intro-template
npm run dev
```

打开 [本地预览](http://127.0.0.1:4173/)。点「发布演示」，或输入「先点头，再挥手」。切换示例前，按 Ctrl+C 停止当前服务。

## 换成你的产品

```sh
npm run create -- my-product
npm run dev -- --product my-product
```

第一条命令会从轻量示例创建 `products/my-product/`，遇到重名会退出。想先看看音箱示例，可直接运行 `npm run dev -- --product starter`。

1. 将产品图或软件截图放进 `products/my-product/images/`。建议使用横向 3∶2 构图。
2. 打开同目录的 `product.json`，修改品牌、型号、定位、主色和规格。每个功能对应 `features` 数组中的一项。
3. 保存后重启预览。试着用关键词提问，确认回答和切换到的图片一致。要让新产品成为默认入口，将 [package.json](package.json) 的 `config.product` 改为 `my-product`。

例如，给一款协作软件增加「导出报告」功能。将截图命名为 `export.webp`，在 `features` 中添加下面的对象。

```json
{
  "id": "export",
  "title": "导出报告",
  "description": "在周报右上角选择导出，可以保存为 PDF 或 Excel 文件。",
  "image": "export.webp",
  "keywords": ["导出", "下载", "周报", "PDF", "Excel"]
}
```

用户问「周报能下载吗」，本地关键词会命中 `export`。启用 AI 后，模型也能根据功能说明选择同一个编号。两种模式复用图片和文案。

> [二次开发指南](docs/customization.md) 包含完整字段、常见改动位置和 3D 演示的扩展方法。两个示例均为虚构产品，参数与动作仅用于展示。

## 目录结构

```text
products/                  产品资料与图片，每个产品一个目录
├── starter/               跨品类的轻量起点
└── forma/                 机器人资料、演示脚本、AI 讲解资料
src/
├── starter/               轻量页面结构、样式与功能切换
├── forma/
│   ├── showroom/          概览、短片、图集与点云
│   ├── experience/        语音、指令解析、对话与场景编排
│   ├── robot/             3D 模型、动作与备用渲染器
│   └── styles/            展厅与移动端样式
└── shared/                两套界面共用的流式对话客户端
server/                    云端接口、请求校验和用量计数迁移
scripts/                   创建产品、校验资料、本地服务与构建
tests/                     对话、演示、构建与 API 回归测试
third_party/               Three.js、字体及授权文件
docs/                      开发指南、部署说明与效果预览
```

## 可选的云端对话

没有密钥时，轻量页使用本地关键词和规格，机器人支持预设讲解和动作。开启自由问答时，由站点运营者配置自己的 DeepSeek 服务。

1. 在项目根目录复制 [`.env.example`](.env.example) 为 `.env.local`。
2. 只在 `.env.local` 中填入自己的 `DEEPSEEK_API_KEY`，然后重启开发服务。云端请求可能产生费用。
3. 在支持语音识别的浏览器中允许麦克风。机器人支持连续对话，轻量页会将识别结果先填入输入框，确认后发送。也可以始终使用键盘。

**请把产品目录当成公开资料。** 密钥只放服务端。语音识别可能由浏览器的在线服务处理，云端问答会将问题及最近的上下文发送给 DeepSeek。详见[部署、数据流与限额](docs/deployment.md)。

## 测试和发布

```sh
npm test
npm run build -- --product my-product
```

测试使用模拟模型响应，无需密钥。测试会构建示例，发布前请最后运行一次目标产品的构建命令。

| 构建结果 | 使用方式 |
| --- | --- |
| `dist/index.html` | 可独立打开或上传到静态网站，包含图片、脚本和本地交互。 |
| `dist/server/index.js` | 含页面和 `/api/chat` 的 Worker 入口，按[部署指南](docs/deployment.md)绑定数据库与密钥。 |

展示页使用原生 HTML、CSS 和 JavaScript。机器人使用 [Three.js](third_party/three/LICENSE.txt)，字体授权见 [SIL Open Font License](third_party/fonts/OFL.txt)。
