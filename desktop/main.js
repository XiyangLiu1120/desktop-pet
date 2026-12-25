// 桌宠软件的外壳：透明小窗口，把全局键鼠传给画面。画面用网站的 pet.js，形象来自网站下载的 .deskpet 文件。
// 键鼠只用来做动画：不保存，不联网。
const { app, BrowserWindow, Menu, dialog, ipcMain, protocol, screen, session, shell, systemPreferences } = require('electron');
const { uIOhook, UiohookKey } = require('uiohook-napi');
const path = require('node:path'), fs = require('node:fs'), { execFile } = require('node:child_process');
const mac = process.platform === 'darwin', WIDTH = 540, HEIGHT = Math.round(WIDTH * 460 / 810);
const PET = path.join(__dirname, 'pet'), TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8' };
const BUNDLE = 'io.github.xiyangliu1120.desktoppet', SITE = 'https://xiyangliu1120.github.io/desktop-pet/', shot = process.env.PET_SHOT;   // PET_SHOT：自动测试用，截一张图就退出

protocol.registerSchemesAsPrivileged([{ scheme: 'pet', privileges: { standard: true, secure: true } }]);
app.setPath('userData', path.join(app.getPath('appData'), 'MyDesktopPet'));
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

const CODES = new Map();
const NAMES = { Ctrl: 'ControlLeft', CtrlRight: 'ControlRight', Alt: 'AltLeft', AltRight: 'AltRight', Shift: 'ShiftLeft', ShiftRight: 'ShiftRight', Meta: 'MetaLeft', MetaRight: 'MetaRight' };
for (const [name, code] of Object.entries(UiohookKey)) if (!CODES.has(code)) CODES.set(code, NAMES[name] || (/^[A-Z]$/.test(name) ? 'Key' + name : /^\d$/.test(name) ? 'Digit' + name : name));

let win, dragFrom = null, over = false, listening = false;
const send = (...a) => { if (win && !win.isDestroyed()) win.webContents.send(...a); };
const saved = () => path.join(app.getPath('userData'), 'position.json');

// 大小（25%–150%）和透明度（10%–100%），改了就记住
const lookFile = () => path.join(app.getPath('userData'), 'look.json'), within = (v, a, b) => Math.min(b, Math.max(a, Math.round(Number(v)) || 100));
let look = null, setter = null, keep;
const getLook = () => { if (!look) { let o = {}; try { o = JSON.parse(fs.readFileSync(lookFile(), 'utf8')) || {}; } catch {} look = { scale: within(o.scale, 25, 150), opacity: within(o.opacity, 10, 100) }; } return look; };
const size = () => ({ width: Math.round(WIDTH * getLook().scale / 100), height: Math.round(HEIGHT * getLook().scale / 100) });
function setLook(o) {
  look = { scale: within(o?.scale, 25, 150), opacity: within(o?.opacity, 10, 100) };
  if (win && !win.isDestroyed()) { const b = win.getBounds(), s = size(); if (b.width !== s.width) win.setBounds({ x: Math.round(b.x + (b.width - s.width) / 2), y: b.y + b.height - s.height, ...s }); win.setOpacity(look.opacity / 100); }   // 脚下的位置不动
  clearTimeout(keep); keep = setTimeout(() => { fs.writeFile(lookFile(), JSON.stringify(look), () => {}); if (win && !win.isDestroyed()) savePlace(); }, 300);
}
const savePlace = () => { const [x, y] = win.getPosition(); fs.writeFile(saved(), JSON.stringify({ x, y }), () => {}); };
ipcMain.handle('look', getLook); ipcMain.on('set-look', (_, o) => setLook(o));
const panel = (page, width, height) => {   // 小设置窗口
  const w = new BrowserWindow({ width, height, useContentSize: true, resizable: false, maximizable: false, fullscreenable: false, title: '桌宠', autoHideMenuBar: true, backgroundColor: '#f4b9a7', webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true } });
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.webContents.on('will-navigate', e => e.preventDefault()); w.loadURL('pet://app/' + page); app.focus({ steal: true }); return w;
};
function adjust() { if (setter) { setter.show(); setter.focus(); return; } setter = panel('look.html', 380, 300); setter.on('closed', () => { setter = null; }); }

function place() {   // 回到上次的位置；屏幕变了就放回主屏右下角
  let p; try { p = JSON.parse(fs.readFileSync(saved(), 'utf8')); } catch {}
  const { width: w, height: h } = size(), ok = p && Number.isFinite(p.x) && Number.isFinite(p.y) && screen.getAllDisplays().some(({ workArea: a }) => p.x + w / 2 > a.x && p.x + w / 2 < a.x + a.width && p.y + h / 2 > a.y && p.y + h / 2 < a.y + a.height);
  const a = screen.getPrimaryDisplay().workArea;
  return ok ? { x: p.x, y: p.y } : { x: a.x + a.width - w - 24, y: a.y + a.height - h - 8 };
}

function createWindow() {
  win = new BrowserWindow({
    ...place(), ...size(), opacity: getLook().opacity / 100, show: false, frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
    skipTaskbar: true, alwaysOnTop: true, focusable: false, acceptFirstMouse: true, title: '桌宠', ...(mac ? { type: 'panel' } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true, backgroundThrottling: false },
  });
  win.setAlwaysOnTop(true, 'floating');
  if (mac) win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });
  win.setIgnoreMouseEvents(true);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.once('ready-to-show', () => win.showInactive()); win.on('closed', () => { win = null; });
  win.loadURL('pet://app/index.html');
}

// 每隔一小会儿看一眼指针：拖动时跟着走，平时判断该不该让鼠标穿过去
function follow() {
  if (!win || win.isDestroyed()) return;
  const c = screen.getCursorScreenPoint();
  if (dragFrom) { win.setPosition(c.x - dragFrom.x, c.y - dragFrom.y); return; }
  const b = win.getBounds(), x = c.x - b.x, y = c.y - b.y;
  if (x >= 0 && y >= 0 && x < b.width && y < b.height) send('probe', x, y); else setOver(false);
}
function setOver(on) { if (on === over || dragFrom) return; over = on; win.setIgnoreMouseEvents(!on); }
ipcMain.on('hit', (_, on) => setOver(!!on));
ipcMain.on('drag', (_, on) => {
  if (on) { const c = screen.getCursorScreenPoint(), [x, y] = win.getPosition(); dragFrom = { x: c.x - x, y: c.y - y }; return; }
  dragFrom = null; savePlace();
});

/* ---------- 形象文件 ---------- */
const PICS = ['open', 'none', 'chin', 'closed', 'badge', 'l0', 'l1', 'l2', 'l3', 'torso', 'arm0', 'arm1', 'up', 'upc', 'leg', 'g', 'gc', 's', 'sc', 'b', 'bc', 'p', 'u'];
const mineFile = () => path.join(app.getPath('userData'), 'character.deskpet');
function readPet(file) {   // 只收网站做出来的那种文件：图片必须是内嵌图片
  try {
    if (fs.statSync(file).size > 30e6) return null; const text = fs.readFileSync(file, 'utf8'), c = JSON.parse(text), pic = v => typeof v === 'string' && /^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(v), head = h => pic(h.open) && pic(h.none) && pic(h.chin);
    // 单独版没有人；其他每一处图片字段，有就必须是内嵌图片
    const parts = [c, c.person, c.petHead, c.walker, ...Object.values(c.poses)].filter(Boolean), good = parts.every(o => PICS.every(k => o[k] == null || typeof o[k] !== 'string' || pic(o[k])));
    return c.format === 1 && (c.person || c.petHead) && [c.person, c.petHead].filter(Boolean).every(head) && (!c.walker || PICS.slice(-8).every(k => pic(c.walker[k]))) && pic(c.poses.sit?.open) && pic(c.badge) && Object.values(c.poses).every(p => pic(p.open)) && good ? { c, text } : null;
  } catch { return null; }
}
function newest() {   // 在“下载”和它里面一层的文件夹（解压出来的）里找最新的形象文件
  try {
    const list = d => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch { return []; } }, d = app.getPath('downloads'), found = [];
    for (const e of list(d)) if (e.isDirectory() && !/\.app$/i.test(e.name)) for (const f of list(path.join(d, e.name))) found.push([path.join(d, e.name, f.name), f]); else found.push([path.join(d, e.name), e]);
    return found.filter(([f, e]) => e.isFile() && /\.deskpet$/i.test(f)).map(([f]) => [f, fs.statSync(f).mtimeMs]).sort((a, b) => b[1] - a[1])[0];
  } catch { return undefined; }
}
function use(file) {
  const p = readPet(file); if (!p) return false; fs.mkdirSync(app.getPath('userData'), { recursive: true }); fs.writeFileSync(mineFile(), p.text); fs.rmSync(modeFile(), { force: true });
  if (win) win.loadURL('pet://app/index.html'); else if (app.isReady()) { createWindow(); if (hello && !listening) permit(); } if (hello) hello.destroy(); return true;
}
let hello = null, asked = process.argv.slice(1).find(a => /\.deskpet$/i.test(a));
function welcome() {
  if (hello) { hello.focus(); return; }
  hello = new BrowserWindow({ width: 480, height: 400, resizable: false, maximizable: false, fullscreenable: false, title: '桌宠', autoHideMenuBar: true, backgroundColor: '#f4b9a7', webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true } });
  hello.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); hello.webContents.on('will-navigate', e => e.preventDefault());
  hello.on('closed', () => { hello = null; if (!win) app.quit(); }); hello.loadURL('pet://app/hello.html');
}
// 谁上班：先按下载时选的，之后记住在右键菜单里换过的
const modeFile = () => path.join(app.getPath('userData'), 'mode');
ipcMain.handle('character', () => { const c = readPet(mineFile())?.c; if (!c) return null; let m; try { m = fs.readFileSync(modeFile(), 'utf8'); } catch {} return { ...c, mode: m === 'pet' || m === 'both' ? m : c.mode }; });
function setMode(m) { fs.writeFile(modeFile(), m, () => {}); send('mode', m); }
ipcMain.handle('open-file', (_, f) => use(String(f)));
ipcMain.handle('pick', async () => { const r = await dialog.showOpenDialog({ title: '选择桌宠形象（.deskpet 文件）', defaultPath: app.getPath('downloads'), filters: [{ name: '桌宠形象', extensions: ['deskpet'] }], properties: ['openFile'] }); return r.canceled ? null : use(r.filePaths[0]); });
ipcMain.on('site', () => shell.openExternal(SITE));
app.on('open-file', (e, f) => { e.preventDefault(); if (app.isReady()) use(f); else asked = f; });
app.on('second-instance', (_, argv) => { const f = argv.find(a => /\.deskpet$/i.test(a)); if (f) use(f); else if (win) win.showInactive(); else hello?.focus(); });

function menuTemplate(groups, mode) {
  return [
    ...groups.map(([key, title, list]) => ({ label: String(title), submenu: list.map(([id, name]) => ({ label: String(name), click: () => send('play', String(key), String(id)) })) })),
    { type: 'separator' },
    ...(mode ? [{ label: mode === 'pet' ? '换我上班，宠物陪着' : '换宠物上班', click: () => setMode(mode === 'pet' ? 'both' : 'pet') }] : []),
    { label: '大小和透明度…', click: adjust },
    ...(listening || !mac ? [] : [{ label: '允许响应键盘和鼠标…', click: permit }]),
    { label: '换一个形象…', click: welcome },
    { label: '退出', click: () => app.quit() },
  ];
}
ipcMain.on('menu', (_, list, mode) => Menu.buildFromTemplate(menuTemplate(list, mode)).popup({ window: win }));

// 键鼠监听。Mac 上要有“辅助功能”权限（不需要“输入监控”）：允许之后自动接上，不用重开；权限被收回就马上停，免得卡住系统的键鼠
const trusted = () => !mac || systemPreferences.isTrustedAccessibilityClient(false), held = new Set();
let last = null, dx = 0, dy = 0, keys = 0;
uIOhook.on('keydown', e => { const code = CODES.get(e.keycode) || 'Space'; if (held.has(code)) return; held.add(code); keys++; send('key', code, true, e.metaKey); });
uIOhook.on('keyup', e => { const code = CODES.get(e.keycode) || 'Space'; held.delete(code); if (/^Meta/.test(code)) held.clear(); send('key', code, false, false); });
uIOhook.on('mousemove', e => { if (last) { dx += e.x - last.x; dy += e.y - last.y; } last = e; });
uIOhook.on('mousedown', () => { if (!over) send('button', true); }); uIOhook.on('mouseup', () => send('button', false));
setInterval(() => { if (Math.abs(dx) + Math.abs(dy) >= 2) { if (!dragFrom) send('move', dx, dy); dx = dy = 0; } }, 33);
function listen() {
  const ok = trusted(); if (ok === listening) return;
  try { if (ok) uIOhook.start(); else { uIOhook.stop(); held.clear(); } listening = ok; } catch (e) { console.error('键鼠监听没有接上，过一会儿再试', e); }
  if (listening && ask) { ask.webContents.send('allowed'); setTimeout(() => ask?.close(), 2500); }
}

/* ---------- Mac 的权限说明窗口 ---------- */
let ask = null;
const outside = () => mac && app.isPackaged && !app.isInApplicationsFolder();   // 在“下载”或安装盘里直接打开时，系统记不住权限
function permit() {
  if (ask) { ask.show(); ask.focus(); return; }
  ask = panel('allow.html', 480, 352);
  ask.on('closed', () => { ask = null; });
}
ipcMain.handle('outside', outside);
ipcMain.on('again', () => { app.relaunch(); app.quit(); });
ipcMain.handle('allow', () => {
  if (outside()) { try { return app.moveToApplicationsFolder({ conflictHandler: () => true }); } catch (e) { console.error(e); return false; } }   // 成功会自己重开
  if (trusted()) return true;
  // 换过版本后，设置里的旧开关看着是开的，其实对新版本无效。先清掉桌宠自己的旧记录，再重新申请
  return new Promise(done => execFile('/usr/bin/tccutil', ['reset', 'Accessibility', BUNDLE], () => { systemPreferences.isTrustedAccessibilityClient(true); shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility'); if (ask) { const a = screen.getPrimaryDisplay().workArea; ask.setPosition(a.x + 24, a.y + 24); ask.setAlwaysOnTop(true); } done(true); }));
});

app.whenReady().then(() => {
  if (mac) app.dock?.hide();
  session.defaultSession.webRequest.onBeforeRequest((d, done) => done({ cancel: !/^(pet|devtools|data|blob):/.test(d.url) }));   // 不联网
  protocol.handle('pet', req => {
    const name = path.basename(new URL(req.url).pathname), type = /^[\w-]+\.(html|js)$/.exec(name);
    try { return new Response(fs.readFileSync(path.join(PET, type ? name : ''), null), { headers: { 'content-type': TYPES[type[1]] } }); } catch { return new Response('', { status: 404 }); }
  });
  if (asked) use(asked);
  else { const n = newest(); let had = 0; try { had = fs.statSync(mineFile()).mtimeMs; } catch {} if (n && n[1] > had) use(n[0]); }
  if (!win) { if (readPet(mineFile())) createWindow(); else welcome(); }
  setInterval(follow, 40);
  screen.on('display-removed', () => { if (!win) return; const p = place(); win.setPosition(p.x, p.y); });
  listen(); if (mac) setInterval(listen, 1500);
  if (!listening && win) permit();
  if (shot && process.env.PET_WINDOW === 'look') { adjust(); setTimeout(() => setter.webContents.executeJavaScript('for(const [i,v] of [["scale",60],["opacity",50]]){const n=document.getElementById(i);n.value=v;n.dispatchEvent(new Event("input"))}'), 2500); }
  if (shot && process.env.PET_CLICK) setTimeout(() => ask?.webContents.executeJavaScript('document.getElementById("go").click()'), 3000);
  if (shot) setTimeout(async () => { const w = process.env.PET_WINDOW === 'allow' ? ask : process.env.PET_WINDOW === 'look' ? setter : win || hello, i = await w?.webContents.capturePage(); if (i) fs.writeFileSync(shot, i.toPNG()); console.log('SHOT', !!win, 'listening', listening, 'keys', keys, 'allow window', !!ask, 'outside', outside(), 'look', JSON.stringify(getLook()), win ? JSON.stringify(win.getBounds()) + win.getOpacity() : ''); app.quit(); }, Number(process.env.PET_WAIT) || 6000);
});
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => { if (listening) uIOhook.stop(); });
