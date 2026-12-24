# 把你和宠物做成桌宠

放两张照片，自动画成卡通形象，看预览，再下载到电脑。

- 网页：根目录。`app.js` 是流程，`cutout.js` 抠图和找眼睛，`pet.js` 是动画（手臂部分来自 [YIERBUBU](https://github.com/RedIce007/YIERBUBU)，MIT，声明保留在文件里），`draw.json` 是提示词和模型，`config.js` 是后端和软件的地址
- `backend/`：出图后端（Cloudflare Workers，设置在根目录的 `wrangler.jsonc`，推送到 main 会自动部署）。Gemini 密钥只存在这里的密钥设置里，不在仓库和网页里
- `desktop/`：Windows 和 Mac 软件（Electron），由 GitHub Actions 自动打包

示例图是原创绘制。
