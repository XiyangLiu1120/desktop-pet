// api：自动画图的后端（backend/）。留空，或后端没有密钥时，网页改成自己复制到 Gemini 里画。
// pack：安装包从这里取（backend/ 里的 /app/win 和 /app/mac），网页把它和形象装进同一个压缩包。
// apps：取不到时，改成分开下载用的地址。
window.PET_CONFIG = {
  api: 'https://desktop-pet.xiyangliu1120.workers.dev',
  pack: 'https://desktop-pet.xiyangliu1120.workers.dev/app/',
  apps: { win: 'https://github.com/XiyangLiu1120/desktop-pet/releases/download/app/desktop-pet-setup.exe', mac: 'https://github.com/XiyangLiu1120/desktop-pet/releases/download/app/desktop-pet.dmg' },
};
