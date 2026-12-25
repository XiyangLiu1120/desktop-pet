// 制作台的流程：两张照片 → 复制给自己的 Gemini → 把 5 张图放回来 → 预览、海报、视频、安装包。
// 认图和拼装在 sheets.js，抠图在 cutout.js，动画在 pet.js，海报和视频在 film.js，指令在 gemini.json。
{
const $ = id => document.getElementById(id), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const CONFIG = window.PET_CONFIG, KINDS = ['pair', 'pet', 'me', 'walk', 'body'], LABEL = { pair: '定稿', pet: '宠物动作', me: '人的动作', walk: '宠物站着', body: '去掉腿' }, mac = /Mac/.test(navigator.userAgent);
const [one, two] = [1, 2].map(n => PetEngine({ cv: $('scene' + n), menu: $('menu' + n), acts: $('acts' + n) }));
const GEMINI = fetch('gemini.json').then(r => r.json());
let photos = {}, pics = {}, info = { kind: '', pet: '', owner: '' }, character = null, stamp = 0;   // pics[kind] = { blob, got }；stamp：换了内容，旧的海报和视频作废

/* ---------- 只存在这个浏览器里，刷新后接着做 ---------- */
const store = (() => {
  const db = new Promise((ok, no) => { try { const r = indexedDB.open('my-desktop-pet-3', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = no; } catch (e) { no(e); } }); db.catch(() => {});
  const go = async (mode, f) => { try { const r = f((await db).transaction('kv', mode).objectStore('kv')); return await new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = no; }); } catch { return undefined; } };
  return { get: k => go('readonly', s => s.get(k)), set: (k, v) => go('readwrite', s => s.put(v, k)), drop: k => go('readwrite', s => s.delete(k)), clear: () => go('readwrite', s => s.clear()) };
})();
const say = (text, bad) => { $('say').textContent = text; $('say').classList.toggle('bad', !!bad); };
const flash = (b, text) => { b.dataset.text ||= b.textContent; b.textContent = text; clearTimeout(b.timer); b.timer = setTimeout(() => b.textContent = b.dataset.text, 2500); };

/* ---------- 图片 ---------- */
async function decode(src) { const u = typeof src === 'string' ? src : URL.createObjectURL(src), i = new Image(); i.src = u; try { await i.decode(); return i; } finally { if (u !== src) setTimeout(() => URL.revokeObjectURL(u), 1000); } }
const toBlob = (c, type = 'image/png', q) => new Promise(r => c.toBlob(r, type, q));
async function take(which, file) {
  if (!file) return; let img; try { img = await decode(file); } catch { return say('这张照片打不开，请换一张 JPG 或 PNG。', true); }
  const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight)), c = el('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) }); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  photos[which] = c; const t = $(which === 'me' ? 'tileMe' : 'tilePet'), i = t.querySelector('img'); i.src = c.toDataURL('image/jpeg', .85); i.hidden = false; t.classList.add('has'); store.set('photo-' + which, file); refresh();
}
function collage() {   // 左边人、右边宠物，拼成一张
  const W = 900, H = 1000, c = el('canvas', { width: W * 2 + 40, height: H }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, H); x.imageSmoothingQuality = 'high';
  [photos.me, photos.pet].forEach((p, i) => { const s = Math.min(W / p.width, H / p.height), w = p.width * s, h = p.height * s; x.drawImage(p, i * (W + 40) + (W - w) / 2, (H - h) / 2, w, h); }); return toBlob(c);
}

/* ---------- 复制给 Gemini ---------- */
const second = g => g.intro + g.rule + ['pet', 'me', 'walk', 'body'].map((k, i) => `第${'一二三四'[i]}张，${g[k]}`).join('');
const again = (g, kind) => kind === 'pair' ? g.again : g.redo + g.rule + g[kind];
async function copyText(b, text) { try { await navigator.clipboard.writeText(await text); flash(b, '已复制，去 Gemini 粘贴'); } catch { say('没能复制，请再点一次。', true); } }
$('copy1').onclick = async () => {
  try { const text = GEMINI.then(g => new Blob([g.pair], { type: 'text/plain' })); await navigator.clipboard.write([new ClipboardItem({ 'image/png': collage(), 'text/plain': text })]); flash($('copy1'), '已复制，去 Gemini 粘贴'); say('如果粘贴后只有照片、没有文字，再点“只复制指令”粘贴一次。'); } catch (e) { console.warn(e); say('没能复制，请再点一次。', true); }
};
$('text1').onclick = () => copyText($('text1'), GEMINI.then(g => g.pair)); $('copy2').onclick = () => copyText($('copy2'), GEMINI.then(second));
// 在旁边开一个 Gemini 窗口，两个窗口并排，图可以直接拖过来
for (const b of document.querySelectorAll('.gem')) b.onclick = () => { const w = Math.round(screen.availWidth / 2); window.open('https://gemini.google.com/app', 'gemini', `popup,width=${w},height=${screen.availHeight},left=${(screen.availLeft || 0) + screen.availWidth - w},top=${screen.availTop || 0}`); };

/* ---------- 把图放回来 ---------- */
const WHY = { green: '这张不是绿色背景的图，没有收下。', count: '这张图里的形象有缺、多了或者连在一起。让 Gemini 重画这一张。', unknown: '认不出这是哪一张。让 Gemini 重画这一张。' };
let line = Promise.resolve();
const receive = (blobs, quiet) => line = line.then(async () => {
  let ok = 0; for (const blob of blobs) {
    try {
      const got = Sheets.classify(await decode(blob)); if (got.kind !== 'pair' && !pics.pair) { say('先放“定稿”那张，再放动作图。', true); continue; }
      if (got.kind === 'pair' && pics.pair) for (const k of KINDS) { delete pics[k]; store.drop('pic-' + k); }   // 换了长相，动作也要重画
      pics[got.kind] = { blob, got }; await store.set('pic-' + got.kind, blob); if (['pair', 'pet', 'me'].includes(got.kind)) delete info.cloth, delete info.collar, keepInfo(); ok++; say(`收到“${LABEL[got.kind]}”。`);
    } catch (e) { if (!quiet) { if (!e.code) console.error(e); say(WHY[e.code] || '这张图打不开，请重新复制一次。', true); } }
  }
  if (ok) { refresh(); await build(); }
});
const images = list => [...list].filter(f => f.type.startsWith('image/'));
addEventListener('paste', e => { const f = images(e.clipboardData.files); if (f.length) { e.preventDefault(); receive(f); } else if (!e.target.matches('input')) say('剪贴板里没有图。在 Gemini 的图上点“复制图片”，再回来粘贴。', true); });
let seen = '';
async function fromClipboard(quiet) {
  try {
    const out = []; for (const i of await navigator.clipboard.read()) { const t = i.types.find(t => t.startsWith('image/')); if (t) out.push(await i.getType(t)); }
    const mark = (await Promise.all(out.map(async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].join()))).join('|'); if (quiet && (!mark || mark === seen)) return; seen = mark;
    if (out.length) await receive(out, quiet); else if (!quiet) say('剪贴板里没有图。在 Gemini 的图上点“复制图片”，再回来点这里。', true);
  } catch { if (!quiet) say(`浏览器不让读剪贴板。请直接按 ${mac ? '⌘V' : 'Ctrl+V'} 粘贴。`, true); }
}
$('paste').onclick = () => fromClipboard();
// 点过一次“从剪贴板取图”、同意以后，切回这个窗口就自动收图
addEventListener('focus', async () => { if (!photos.me && !pics.pair || KINDS.every(k => pics[k])) return; try { if ((await navigator.permissions.query({ name: 'clipboard-read' })).state === 'granted') setTimeout(() => fromClipboard(true), 200); } catch { /* 有的浏览器没有这项 */ } });
$('files').onchange = e => { receive(images(e.target.files)); e.target.value = ''; };
addEventListener('dragover', e => { e.preventDefault(); $('drop').classList.toggle('over', !e.target.closest?.('.photo')); }); addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').classList.remove('over'); });
addEventListener('drop', async e => {
  e.preventDefault(); $('drop').classList.remove('over'); const f = images(e.dataTransfer.files), link = e.dataTransfer.getData('text/uri-list'), tile = e.target.closest?.('.photo'); if (tile) return f[0] && take(tile.id === 'tileMe' ? 'me' : 'pet', f[0]); if (f.length) return receive(f);
  try { receive([await (await fetch(link)).blob()]); } catch { say('这样拖不过来。请在 Gemini 的图上点“复制图片”，再回来粘贴。', true); }
});
for (const [which, input] of [['me', 'photoMe'], ['pet', 'photoPet']]) $(input).onchange = e => { take(which, e.target.files[0]); e.target.value = ''; };

/* ---------- 画面 ---------- */
const keepInfo = () => store.set('info', info);
function refresh() {
  const ready = photos.me && photos.pet; $('copy1').disabled = !ready; $('text1').disabled = !ready; $('copy2').disabled = !pics.pair; $('turn1').classList.toggle('now', !!ready && !pics.pair); $('turn2').classList.toggle('now', !!pics.pair && !KINDS.every(k => pics[k]));
  for (const s of document.querySelectorAll('.slot')) {
    const k = s.dataset.kind, p = pics[k]; if (s.pic === p?.blob) continue; s.pic = p?.blob; s.querySelectorAll('img,button').forEach(n => n.remove()); s.classList.toggle('has', !!p); if (!p) continue;
    const c = el('canvas', { width: 320, height: Math.round(320 * p.got.c.height / p.got.c.width) }); c.getContext('2d').drawImage(p.got.c, 0, 0, c.width, c.height); const b = el('button', { type: 'button', textContent: k === 'pair' ? '不像，复制重画指令' : '复制重画指令' }); b.onclick = () => copyText(b, GEMINI.then(g => again(g, k))); s.prepend(el('img', { src: c.toDataURL('image/jpeg', .8), alt: LABEL[k] })); s.append(b);
  }
}
function show(c) { one.load(c, 'pet'); two.load(c, 'both'); }
async function build() {
  if (!KINDS.every(k => pics[k])) return; say('正在拼装……'); await new Promise(r => setTimeout(r, 30));
  try { character = Sheets.build(Object.fromEntries(KINDS.map(k => [k, pics[k].got])), { ...info, owner: info.owner || '主人', pet: info.pet || '宠物', kind: info.kind || 'other' }); }
  catch (e) { console.error(e); return say(WHY[e.code] || '没拼起来。看看哪张图不对，让 Gemini 重画那一张。', true); }
  stamp++; show(character); one.play('boba'); two.play('walk'); $('cloth').value = character.clothes.cloth; $('hasCollar').checked = !!character.collar; if (character.collar) $('collar').value = character.collar; $('collarBox').hidden = !character.collar;
  $('title3').textContent = '做好了'; $('tune').hidden = $('last').hidden = false; cards(); say(character.poses.walk.plain ? '做好了。“宠物站着”和“去掉腿”两张没对齐，走路会简单一些；想更好就重画“去掉腿”。' : '做好了，往下看。');
}
const recolor = () => { if (!character) return; info.cloth = $('cloth').value; info.collar = $('hasCollar').checked ? $('collar').value : ''; $('collarBox').hidden = !info.collar; Object.assign(character.clothes, { cloth: info.cloth, shade: Sheets.shade(info.cloth) }); character.collar = info.collar; keepInfo(); stamp++; one.load(character, 'pet'); two.load(character, 'both'); cards(); };
for (const id of ['cloth', 'collar', 'hasCollar']) $(id).onchange = recolor;
$('kind').onchange = e => { info.kind = e.target.value; keepInfo(); rename(); }; for (const [id, key] of [['petName', 'pet'], ['ownerName', 'owner']]) $(id).onchange = e => { info[key] = e.target.value.trim(); keepInfo(); rename(); };
function rename() { if (character) { Object.assign(character, { owner: info.owner || '主人', pet: info.pet || '宠物', kind: info.kind || 'other' }); stamp++; show(character); cards(); } }

/* ---------- 海报、视频、安装包 ---------- */
const safe = s => s.replace(/[\\/:*?"<>|\s]+/g, ''), prefix = () => [info.owner, info.pet || '宠物'].filter(Boolean).map(safe).join('_');
function give(blob, name) { const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 600000); }
const url = c => c.toDataURL('image/webp', .92);
function bundle(mode) {   // 形象文件：画好的图和位置，都在一个 JSON 里。单独版里不放人的图
  const pack = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v instanceof HTMLCanvasElement ? url(v) : v])), { person, walker, petHead, poses, badge, ...rest } = character;
  return { format: 1, ...rest, mode, petHead: pack(petHead), poses: Object.fromEntries(Object.entries(poses).map(([k, v]) => [k, pack(v)])), badge: url(badge), ...(mode === 'both' ? { person: pack(person), walker: pack(walker) } : { owner: '' }) };
}
const GUIDE = {
  win: name => `怎么装（Windows）\r\n\r\n1. 先把这个压缩包解压到“下载”文件夹。\r\n2. 双击“安装桌宠.exe”。出现蓝色提示时，点“更多信息”，再点“仍要运行”。\r\n3. ${name}会自己出现在屏幕右下角。\r\n\r\n没有出现的话，双击“${name}.deskpet”。\r\n右键点它可以挑动作、退出。拖着它可以换位置。\r\n`,
  mac: name => `怎么装（Mac）\n\n1. 双击压缩包解压，留在“下载”文件夹里。\n2. 打开“安装桌宠.dmg”，把里面的图标拖进“应用程序”，再打开它。\n3. 提示打不开时，到“系统设置 → 隐私与安全性”，拉到下面点“仍要打开”。\n4. 系统问能不能读取“下载”文件夹、使用“辅助功能”时，都点允许。${name}会出现在屏幕右下角。\n\n没有出现的话，双击“${name}.deskpet”。\n右键点它可以挑动作、退出。拖着它可以换位置。\n`,
};
const installers = {};
async function installer(system, report) {   // 装过一次就记着，不再重新下载
  if (installers[system]) return installers[system]; const r = await fetch(CONFIG.pack + system); if (!r.ok) throw new Error('pack ' + r.status);
  const total = +r.headers.get('content-length') || 0, parts = [], reader = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); n += value.length; report(total ? n / total : 0); }
  if (n < 2e7 || total && n !== total) throw new Error('short'); return installers[system] = new Blob(parts);
}
async function pack(mode, system, report) {
  const name = safe(info.pet || '') || '桌宠', pet = new Blob([JSON.stringify(bundle(mode))], { type: 'application/octet-stream' });
  try { const app = await installer(system, report); give(await Zip([{ name: system === 'win' ? '安装桌宠.exe' : '安装桌宠.dmg', blob: app }, { name: name + '.deskpet', blob: pet }, { name: '说明.txt', blob: new Blob(['\ufeff', GUIDE[system](name)]) }]), `${prefix()}_${mode === 'pet' ? '单独版' : '两人版'}_${system === 'win' ? 'Windows' : 'Mac'}.zip`); return ''; }
  catch (e) { console.warn(e); give(pet, name + '.deskpet'); await new Promise(r => setTimeout(r, 600)); location.href = CONFIG.apps[system]; return '没能打成一个包，改成了两个文件：形象文件和安装包。发给别人时两个都要发。'; }
}
let busy = false;
function cards() { for (const [card, mode] of [['card1', 'pet'], ['card2', 'both']]) card$(card, mode); }
function card$(id, mode) {   // 每个版本下面：海报、视频、两种安装包
  const box = $(id).querySelector('.make'), mine = stamp, title = mode === 'pet' ? '单独版' : '两人版', note = el('p', { className: 'note' }), view = el('div', { className: 'view' }); box.hidden = false; note.setAttribute('role', 'status');
  const job = (text, f) => { const b = el('button', { type: 'button', textContent: text }); b.onclick = async () => { if (busy) { note.textContent = '上一个还没做完，请等一下。'; return; } busy = true; note.textContent = ''; const report = p => b.textContent = `${text} ${Math.round(p * 100)}%`; report(0); try { note.textContent = await f(report) || ''; } catch (e) { if (e.code !== 'stopped') { console.error(e); note.textContent = e.code === 'browser' ? '这个浏览器做不了视频，请用新版 Chrome 或 Edge 打开。' : '没做成，请再点一次。'; } } finally { busy = false; b.textContent = text; } }; return b; };
  const put = (node, blob, name) => { const b = el('button', { type: 'button', className: 'main', textContent: '下载' + (node.tagName === 'VIDEO' ? '视频' : '海报') }); b.onclick = () => give(blob, name); view.replaceChildren(node, b); };
  const poster = async () => { const b = await Film.poster(character, mode); if (mine === stamp) put(el('img', { src: URL.createObjectURL(b), alt: title + '海报' }), b, `${prefix()}_${title}海报.png`); };
  const video = async report => { const b = await Film.video(character, mode, report, () => mine !== stamp); if (mine === stamp) put(el('video', { src: URL.createObjectURL(b), controls: true, autoplay: true, loop: true, playsInline: true }), b, `${prefix()}_${title}视频.mp4`); };
  box.replaceChildren(el('h4', { textContent: '给别人看' }), el('div', { className: 'row' }, job('做海报', poster), job('做视频', video)), view, el('h4', { textContent: '安装包' }), el('div', { className: 'row' }, job('Windows', r => pack(mode, 'win', r)), job('Mac', r => pack(mode, 'mac', r))), note);
}
$('originals').onclick = async () => give(await Zip(KINDS.map(k => ({ name: `${prefix()}_${LABEL[k]}.${pics[k].blob.type === 'image/jpeg' ? 'jpg' : pics[k].blob.type === 'image/webp' ? 'webp' : 'png'}`, blob: pics[k].blob }))), prefix() + '_原图.zip');
$('fresh').onclick = async () => { if (!$('fresh').dataset.sure) { $('fresh').dataset.sure = 1; $('fresh').textContent = '这一对会清掉，再点一次确认'; setTimeout(() => { delete $('fresh').dataset.sure; $('fresh').textContent = '开始做下一对'; }, 4000); return; } await store.clear(); location.reload(); };

/* ---------- 开始 ---------- */
if (mac) $('pasteKey').textContent = '⌘V';
(async () => {
  refresh(); Object.assign(info, await store.get('info')); $('petName').value = info.pet; $('ownerName').value = info.owner; const k = document.querySelector(`[name=kind][value="${info.kind}"]`); if (k) k.checked = true;
  for (const w of ['me', 'pet']) { const f = await store.get('photo-' + w); if (f) await take(w, f); }
  for (const id of KINDS) { const blob = await store.get('pic-' + id); if (blob) try { pics[id] = { blob, got: Sheets.classify(await decode(blob)) }; } catch (e) { console.warn(e); } }
  refresh(); if (KINDS.every(k => pics[k])) return build();
  // 还没做好时，先放示例
  const cut = async id => { const c = Cutout.cut(await decode(`demo/${id === 'me' ? 'me' : 'cat-' + id}.webp`)), e = id === 'sleep' ? null : Cutout.findEyes(c.img, id === 'me'), m = { ...(e || Cutout.guess(c.img, id === 'face' ? 'me' : id)), blink: !!e, size: 1 }; if (id === 'me') { const q = Cutout.findMouth(c.img, m.eyes); Object.assign(m, { mouth: q.at, mouthW: q.w, mouthH: q.h }); } return id === 'me' ? Cutout.person(c, m) : id === 'face' ? Cutout.person(c, m, true) : Cutout.pose(c, m, id); };
  const person = await cut('me'), petHead = await cut('face'), poses = {}; for (const id of ['sit', 'lie', 'sleep', 'play', 'scratch', 'roll', 'walk']) poses[id] = await cut(id); if (!character) show({ owner: '小明', pet: '小橘', kind: 'cat', clothes: { cloth: '#86aede', shade: '#6d96c9', trim: '#fff3df' }, person, petHead, poses, badge: Cutout.badge(poses.sit) });
})().catch(e => console.error(e));
window.studio = { receive, bundle, pack, one, two, get character() { return character; } };
}
