# 桌宠制作台

用自己的 Gemini 画图，做出会动的桌宠、海报、视频和安装包。全部在浏览器里拼装，照片和图片不会上传到这个网站。

1. 放主人和宠物的照片
2. 复制照片和指令到 Gemini，画出 5 张图，再粘贴或拖回网页
3. 看预览，做海报和视频，选单独版或两人版、Windows 或 Mac 下载

- 网页：根目录。`app.js` 是流程，`gemini.json` 是发给 Gemini 的指令，`sheets.js` 认图和拼装，`cutout.js` 抠图和找眼睛，`pet.js` 是动画（手臂部分来自 [YIERBUBU](https://github.com/RedIce007/YIERBUBU)，MIT，声明保留在文件里），`film.js` 做海报和视频，`zip.js` 打包，`config.js` 是安装包的地址
- `backend/`：Cloudflare Workers（设置在根目录的 `wrangler.jsonc`，推送到 main 会自动部署）。网页现在只用它取安装包。用接口自动出图的部分还留着，网页没有调用；它用 `draw.json` 里的提示词
- `desktop/`：Windows 和 Mac 软件（Electron），由 GitHub Actions 自动打包

其他人的作品：`lib/mp4-muxer.js`（MIT，声明在文件里），`fonts/` 里的霞鹜漫黑（SIL OFL 1.1，见 `fonts/OFL.txt`）。`lib/music.mp3` 和示例图是原创。
