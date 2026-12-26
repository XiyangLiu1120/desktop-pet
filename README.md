# 桌宠制作台

放两张照片，自动画图，做出会动的桌宠、海报、视频和安装包。画图时照片会经过 `backend/` 发给 Google Gemini，不保存；拼装都在浏览器里完成。

1. 放主人和宠物的照片
2. 点“开始画”，自动画出 5 张图；也可以复制指令到自己的 Gemini 里画，再粘贴或拖回网页
3. 看预览，做海报、视频和操作手册，选单独版或两人版、Windows 或 Mac 下载

- 网页：根目录。`app.js` 是流程，`gemini.json` 是自己在 Gemini 里画时复制的指令，`sheets.js` 认图和拼装，`cutout.js` 抠图和找眼睛，`pet.js` 是动画（手臂部分来自 [YIERBUBU](https://github.com/RedIce007/YIERBUBU)，MIT，声明保留在文件里），`film.js` 做海报、视频和操作手册（软件的功能改了，手册也要改），`zip.js` 打包，`config.js` 是安装包的地址
- “做宣传”：`promo.js`。画一对虚构的人和宠物的照片（指令是 `draw.json` 里的 `photoMe`、`photoPet`），再做成桌宠，出一条视频、6 张海报和配文，尺寸按小红书。主题和文案都在 `THEMES` 里，加一段就多一个主题
- `backend/`：Cloudflare Workers（设置在根目录的 `wrangler.jsonc`，推送到 main 会自动部署）。用接口画图（指令在 `draw.json`），也给网页提供安装包
- `helper/`：可选的 Chrome 插件，用自己登录的 Gemini 网页画图，默认不用。Google 的条款不允许程序自动操作 Gemini 网页，用它有账号被停用的风险
- `desktop/`：Windows 和 Mac 软件（Tauri，用系统自带的网页组件，安装包只有几 MB），由 GitHub Actions 自动打包和检查。推到 `app-next` 分支只测试，不换正式的安装包

其他人的作品：`lib/mp4-muxer.js`（MIT，声明在文件里），`fonts/` 里的霞鹜漫黑（SIL OFL 1.1，见 `fonts/OFL.txt`）。`lib/music.mp3` 和示例图是原创。
