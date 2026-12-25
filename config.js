// pack：安装包从这里取（backend/ 里的 /app/win 和 /app/mac），网页把它和形象装进同一个压缩包。
// apps：取不到时，改成分开下载用的地址。
window.PET_CONFIG = {
  pack: 'https://desktop-pet.xiyangliu1120.workers.dev/app/',
  apps: { win: 'https://github.com/XiyangLiu1120/desktop-pet/releases/download/app/desktop-pet-setup.exe', mac: 'https://github.com/XiyangLiu1120/desktop-pet/releases/download/app/desktop-pet.dmg' },
};
