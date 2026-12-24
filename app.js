// 网站的流程：两张照片 → 自动出图 → 预览 → 下载。抠图在 cutout.js，动画在 pet.js，出图后端在 backend/。
{
const $ = id => document.getElementById(id), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const CONFIG = window.PET_CONFIG, POSES = ['lie', 'sleep', 'play', 'scratch', 'roll'], CLOTHES = { cloth: '#86aede', shade: '#6d96c9', trim: '#fff3df' };
const wait = ms => new Promise(r => setTimeout(r, ms)), oops = code => Object.assign(new Error(code), { code });
const engine = PetEngine({ cv: $('scene'), menu: $('menu'), acts: $('acts') });
const DEMO = { me: 'demo/me.webp', sit: 'demo/cat-sit.webp', lie: 'demo/cat-lie.webp', sleep: 'demo/cat-sleep.webp' };
let photos = {}, art = {}, kind = 'other', demo = null, character = null, run = 0;      // photos：原照片（画布）；art[id] = { src, made }

/* ---------- 只存在访问者自己的浏览器里，刷新后不用重画 ---------- */
const store = (() => {
  const db = new Promise((ok, no) => { try { const r = indexedDB.open('my-desktop-pet-2', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = no; } catch (e) { no(e); } }); db.catch(() => {});
  const go = async (mode, f) => { try { const r = f((await db).transaction('kv', mode).objectStore('kv')); return await new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = no; }); } catch { return undefined; } };
  return { get: k => go('readonly', s => s.get(k)), set: (k, v) => go('readwrite', s => s.put(v, k)), clear: () => go('readwrite', s => s.clear()) };
})();
// 邀请暗号在网址的 # 后面，朋友点开链接就带着，不用输入
const invite = (() => { const h = decodeURIComponent(location.hash.slice(1)); try { if (h) localStorage.setItem('pet-invite', h); return h || localStorage.getItem('pet-invite') || ''; } catch { return h; } })();

/* ---------- 图片 ---------- */
async function decode(src) { const u = typeof src === 'string' ? src : URL.createObjectURL(src), i = new Image(); i.src = u; try { await i.decode(); return i; } catch { throw oops('open'); } finally { if (u !== src) setTimeout(() => URL.revokeObjectURL(u), 1000); } }
function shrink(img, max) { const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(1, max / Math.max(w, h)), c = el('canvas', { width: Math.round(w * k), height: Math.round(h * k) }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); return c; }
const base64 = c => c.toDataURL('image/jpeg', .9).split(',')[1];
function build(id, img) {   // 抠图、找眼睛和嘴、对齐
  const cut = Cutout.cut(img), found = id === 'sleep' ? null : Cutout.findEyes(cut.img, id === 'me'), m = { ...(found || Cutout.guess(cut.img, id)), blink: !!found, flip: false, size: 1 };
  if (id === 'me') { const q = Cutout.findMouth(cut.img, m.eyes); Object.assign(m, { mouth: q.at, mouthW: q.w, mouthH: q.h }); }
  return { made: id === 'me' ? Cutout.person(cut, m) : Cutout.pose(cut, m, id), sure: !!found || id === 'sleep' };
}

/* ---------- 出图 ---------- */
async function ask(id, images) {   // 返回 { img, src, word }
  if (!CONFIG.api) { await wait(id === 'me' || id === 'sit' ? 1800 : 900); if (!DEMO[id]) throw oops('skip'); return { img: await decode(DEMO[id]), src: DEMO[id], word: 'cat' }; }
  let r; try { r = await fetch(`${CONFIG.api}/draw?step=${id}`, { method: 'POST', headers: { 'content-type': 'text/plain', 'x-invite': encodeURIComponent(invite) }, body: images.map(base64).join('\n'), signal: AbortSignal.timeout(150000) }); } catch { throw oops('net'); }
  if (!r.ok) throw oops((await r.json().catch(() => ({}))).code || 'gemini');
  const parts = (await r.json()).candidates?.[0]?.content?.parts || [], p = parts.filter(p => !p.thought), pic = p.map(p => p.inlineData || p.inline_data).filter(Boolean).at(-1); if (!pic) throw oops('no-image');
  const src = await (await fetch(`data:${/^image\/(png|jpeg|webp)$/.test(pic.mimeType || pic.mime_type) ? pic.mimeType || pic.mime_type : 'image/png'};base64,${pic.data}`)).blob();
  return { img: await decode(src), src, word: /\b(dog|cat)\b/i.exec(p.map(p => p.text || '').join(' '))?.[1].toLowerCase() };
}
async function draw(id, images) {   // 画坏了（背景不纯、找不到眼睛）自动再来一次，不用访问者管
  let spare = null, err = null, busy = 0;
  for (let i = 0; i < 2;) {
    try {
      const a = await ask(id, images), b = build(id, a.img), got = { src: a.src, img: a.img, made: b.made, word: a.word }; if (b.sure) return got; spare = got; i++;
    } catch (e) {
      err = e; if (!e.code) console.error(e);
      if ((e.code === 'busy' || e.code === 'net' || e.code === 'gemini') && busy++ < 3) await wait(CONFIG.api ? 5000 * busy : 10);
      else if (['photo', 'empty', 'no-image'].includes(e.code)) i++; else break;
    }
  }
  if (spare) return spare; throw err;
}
const WHY = {
  open: '这张照片打不开，请换一张 JPG 或 PNG。', invite: '这个链接不完整，请向发给你的朋友要完整的链接。', 'visitor-full': '你今天画的次数用完了，明天再来吧。', 'day-full': '今天做的人太多，名额用完了，明天再来吧。',
  'no-credit': '出图的额度用完了，请告诉发给你链接的朋友。', busy: '现在排队的人多，请过一分钟再点一次。', net: '网络断了，请再点一次。', 'no-image': '这张照片没画出来，请换一张清楚的正面照。', photo: '这次没画好，请再点一次。', empty: '这次没画好，请再点一次。',
  setup: '出图服务出了问题，请告诉发给你链接的朋友。', 'not-ready': '出图服务还没准备好，请过一会儿再来。',
};
const progress = (text, part) => { $('now').textContent = text; $('bar').style.width = part * 100 + '%'; };
const page = name => { for (const s of ['start', 'busy', 'done']) $(s).hidden = s !== name; };
async function make(what) {   // what：'all' | 'me' | 'pet'
  const mine = ++run, old = { ...art }, live = () => mine === run; $('error').textContent = ''; $('howto').hidden = true; page('busy'); $('lead').textContent = '别关这个页面，画好会自动出现。';
  try {
    if (what !== 'pet') { progress('正在画你……', .06); const a = await draw('me', [photos.me]); if (!live()) return; art.me = a; show(); }
    if (what !== 'me') {
      progress('正在画宠物……', .3); const a = await draw('sit', [photos.pet, shrink(art.me.img, 768)]); if (!live()) return; art = { me: art.me, sit: a }; kind = a.word || 'other'; show();
      let n = 0; progress('正在教它做动作……', .5); const ref = shrink(a.img, 1024);
      await Promise.all(POSES.map(async id => { try { const p = await draw(id, [ref]); if (live()) art[id] = p; } catch (e) { if (e.code !== 'skip') console.warn(id, e.code || e); } if (live()) progress('正在教它做动作……', .5 + ++n * .1); }));
    }
    if (!live()) return; show(); finish();
    await store.set('art', { kind, src: Object.fromEntries(Object.entries(art).map(([k, v]) => [k, v.src])) });
  } catch (e) {
    if (!live()) return; if (!e.code) console.error(e); $('error').textContent = WHY[e.code] || '出了点问题，请再点一次。';
    if (what !== 'all' && old.sit) { art = old; show(); finish(); } else { art = {}; show(); begin(); }
  }
}

/* ---------- 画面 ---------- */
function show() {
  if (!demo && !(art.me && art.sit)) return; const poses = art.sit ? Object.fromEntries(['sit', ...POSES].filter(id => art[id]).map(id => [id, art[id].made])) : demo.poses;
  character = { owner: '我', pet: '宠物', kind: art.sit ? kind : 'cat', clothes: CLOTHES, person: art.me?.made || demo.person, poses, badge: Cutout.badge(poses.sit) }; engine.load(character);
}
const ready = () => { $('go').disabled = !(photos.me && photos.pet); };
function begin() { page('start'); $('title').textContent = '把你和宠物做成桌宠'; $('lead').textContent = '放两张照片，点一下，等两分钟。'; ready(); }
function finish() { page('done'); $('title').textContent = CONFIG.api ? '做好了！' : '做好后就是这样'; $('lead').textContent = CONFIG.api ? '敲敲键盘，点点它们，看看会怎么动。' : '现在是演示，用的是示例图，还没有画你的照片。软件可以先下载试试。'; engine.play('boba'); if (art.roll || art.lie) engine.playPet(art.roll ? 'roll' : 'ball'); }
async function take(which, file) {
  if (!file) return; $('error').textContent = ''; const tile = $(which === 'me' ? 'tileMe' : 'tilePet');
  try { photos[which] = shrink(await decode(file), 1024); const i = tile.querySelector('img'); i.src = photos[which].toDataURL('image/jpeg', .8); i.hidden = false; tile.classList.add('has'); store.set('photo-' + which, file); } catch { $('error').textContent = WHY.open; } ready();
}
for (const [which, input, tile] of [['me', 'photoMe', 'tileMe'], ['pet', 'photoPet', 'tilePet']]) {
  $(input).onchange = e => { take(which, e.target.files[0]); e.target.value = ''; };
  for (const t of ['dragover', 'dragleave', 'drop']) $(tile).addEventListener(t, e => { e.preventDefault(); $(tile).classList.toggle('over', t === 'dragover'); if (t === 'drop') take(which, e.dataTransfer.files[0]); });
}
for (const t of ['dragover', 'drop']) addEventListener(t, e => e.preventDefault());
$('go').onclick = () => make('all'); $('redoMe').onclick = () => make('me'); $('redoPet').onclick = () => make('pet');
$('again').onclick = () => { run++; art = {}; photos = {}; store.clear(); for (const t of document.querySelectorAll('.photo')) { t.classList.remove('has'); t.querySelector('img').hidden = true; } $('error').textContent = ''; $('howto').hidden = true; show(); begin(); };

/* ---------- 下载 ---------- */
const url = c => c.toDataURL('image/webp', .92);
function bundle() {   // 角色文件：画好的图和位置，都在一个 JSON 里
  const pics = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v instanceof HTMLCanvasElement ? url(v) : v]));
  return { format: 1, ...character, person: pics(character.person), poses: Object.fromEntries(Object.entries(character.poses).map(([k, v]) => [k, pics(v)])), badge: url(character.badge) };
}
async function give(blob, filename) {
  if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) throw oops('download'); return d.save({ filename, data: blob }); }
  const a = el('a', { href: URL.createObjectURL(blob), download: filename }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const PAGE_CSS = ':root{color-scheme:light dark;--bg:light-dark(#f4b9a7,#3b2029);--ink:light-dark(#3b2016,#ffe9dc);--menu:light-dark(#fff6ee,#4a2a34);--edge:light-dark(#d79a86,#7d5260);--on:light-dark(#f7cfc0,#6d404d)}*{box-sizing:border-box}html,body{height:100%}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.3 "PingFang SC","Microsoft YaHei",system-ui,sans-serif;overflow:hidden}main{height:100%;padding:16px;display:grid;place-items:center}canvas{display:block;width:100%;max-width:min(900px,calc((100vh - 32px)*1.76));aspect-ratio:810/460;cursor:pointer;outline:none}.menu{position:fixed;padding:4px;border:1px solid var(--edge);border-radius:10px;background:var(--menu)}.menu[hidden]{display:none}.menu button{display:flex;justify-content:space-between;gap:24px;width:100%;min-width:112px;min-height:30px;padding:5px 11px;border:0;border-radius:6px;background:none;color:inherit;font:inherit;text-align:left;white-space:nowrap;cursor:pointer}.menu button:hover,.menu button:focus-visible,.menu button[aria-expanded=true]{background:var(--on);outline:none}';
const LOAD = `async c=>{const im=u=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=u});for(const o of [c,c.person,...Object.values(c.poses)])for(const k of ['open','none','chin','closed','badge'])if(typeof o[k]==='string')o[k]=await im(o[k]);const $=i=>document.getElementById(i);window.pet=PetEngine({cv:$('scene'),menu:$('menu'),acts:$('acts'),page:true});window.pet.load(c)}`;
const offline = data => `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>我和宠物</title><style>${PAGE_CSS}</style></head><body><main><canvas id="scene" tabindex="0" role="img" aria-label="我和宠物"></canvas></main><div class="menu" id="menu" role="menu" hidden></div><div class="menu" id="acts" role="menu" hidden></div><script>${PetEngine.toString().replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--')}\n(${LOAD})(${JSON.stringify(data).replace(/</g, '\\u003c')})</` + `script></body></html>`;
const system = /Windows/.test(navigator.userAgent) ? 'win' : /Macintosh/.test(navigator.userAgent) && !navigator.maxTouchPoints ? 'mac' : '';
const STEPS = {
  win: ['打开刚下载的 <b>desktop-pet-setup.exe</b>。', '如果出现蓝色提示，点“更多信息”，再点“仍要运行”。', '桌宠会自己出现在屏幕右下角。'],
  mac: ['打开刚下载的 <b>desktop-pet.dmg</b>，把里面的图标拖进“应用程序”，再打开它。', '如果提示打不开：到“系统设置 → 隐私与安全性”，拉到下面点“仍要打开”。', '系统问能不能读取“下载”文件夹、使用“辅助功能”时，都点允许。桌宠会出现在屏幕右下角。'],
};
async function save(which) {
  const app = CONFIG.apps[which], box = $('howto');
  try {
    if (app) { await give(new Blob([JSON.stringify(bundle())], { type: 'application/octet-stream' }), '我的桌宠.deskpet'); await wait(600); location.href = app; }
    else await give(new Blob([offline(bundle())], { type: 'text/html' }), '我的桌宠.html');
  } catch (e) { if (e.code !== 'declined') { console.error(e); $('error').textContent = '没能下载，请再点一次。'; } return; }
  box.replaceChildren(); box.hidden = false;
  if (app) {
    box.append(el('ol', {}, ...STEPS[which].map(s => el('li', { innerHTML: s })))); const other = which === 'win' ? 'mac' : 'win', b = el('button', { type: 'button', textContent: other === 'win' ? '我用的是 Windows' : '我用的是 Mac' }); b.onclick = () => save(other);
    box.append(el('p', { textContent: '“我的桌宠.deskpet”是你们俩的形象，留在“下载”文件夹里别删，软件会自动找到它。' }), el('div', { className: 'row' }, b));
  } else box.append(el('p', { textContent: '下载好了。双击“我的桌宠.html”就能看到它们，不联网也行。' }));
}
$('save').onclick = () => { if (system) save(system); else if (CONFIG.apps.win) { $('howto').replaceChildren(el('p', { textContent: '桌宠要装在电脑上。请在电脑上打开这个网址再做一次。' })); $('howto').hidden = false; } else save(''); };

/* ---------- 开始 ---------- */
const sayNote = () => $('note').textContent = CONFIG.api ? '点“开始制作”后，照片会发给 Google Gemini 画图，本网站不保存。请只用自己的照片，或对方同意过的照片。年满 18 岁才能使用。' : '现在是演示：照片不会离开你的浏览器，出来的是示例图。';
(async () => {
  // 后端还没准备好时，自动退回演示
  if (CONFIG.api) try { const r = await (await fetch(CONFIG.api + '/ready', { signal: AbortSignal.timeout(8000) })).json(); if (!r.key || !r.invite) CONFIG.api = ''; } catch { CONFIG.api = ''; }
  sayNote();
  try { const one = async id => build(id, await decode(DEMO[id])).made, person = await one('me'), poses = {}; for (const id of ['sit', 'lie', 'sleep']) poses[id] = await one(id); demo = { person, poses }; } catch (e) { console.error(e); }
  for (const w of ['me', 'pet']) { const f = await store.get('photo-' + w); if (f) await take(w, f); }
  const kept = CONFIG.api && await store.get('art');
  if (kept) try { for (const id in kept.src) { const img = await decode(kept.src[id]); art[id] = { src: kept.src[id], img, made: build(id, img).made }; } kind = kept.kind; show(); finish(); return; } catch (e) { console.error(e); art = {}; }
  if (run) return; show(); begin();
})();
window.petSite = { engine, take, make, bundle, offline, save, get character() { return character; }, get art() { return art; } };
}
