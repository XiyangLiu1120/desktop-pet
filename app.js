// 制作台的流程：两张照片 → 自动画 5 张图 → 预览、海报、视频、安装包。画图走 backend/，指令在 draw.json；
// 也可以复制给自己的 Gemini，再把图放回来。
// 认图和拼装在 sheets.js，抠图在 cutout.js，动画在 pet.js，海报和视频在 film.js，指令在 gemini.json。
{
const $ = id => document.getElementById(id), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const CONFIG = window.PET_CONFIG, KINDS = ['pair', 'pet', 'me', 'walk', 'body'], LABEL = { pair: '定稿', pet: '宠物动作', me: '人的动作', walk: '宠物站着', body: '去掉腿' }, mac = /Mac/.test(navigator.userAgent);
const [one, two] = [1, 2].map(n => PetEngine({ cv: $('scene' + n), menu: $('menu' + n), acts: $('acts' + n) }));
const GEMINI = fetch('gemini.json').then(r => r.json());
let auto = false, api = false, way = 'api', run = 0, photos = {}, pics = {}, info = { kind: '', pet: '', owner: '' }, character = null, stamp = 0;   // pics[kind] = { blob, got }；stamp：换了内容，旧的海报和视频作废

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
async function shrink(file) { let img; try { img = await decode(file); } catch { say('这张照片打不开，请换一张 JPG 或 PNG。', true); return null; } const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = el('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c; }
const renew = () => { run++; doing.clear(); for (const k of KINDS) forget(k); say(''); };   // 换了照片，全部重画
async function take(which, file, kept) {
  if (!file) return; const c = await shrink(file); if (!c) return;
  const had = photos[which]; photos[which] = c; const t = $(which === 'me' ? 'tileMe' : 'tilePet'), i = t.querySelector('img'); i.src = c.toDataURL('image/jpeg', .85); i.hidden = false; t.classList.add('has'); store.set('photo-' + which, file); if (!kept) { if (which === 'pet' && had) { info.kind = ''; keepInfo(); for (const r of document.querySelectorAll('[name=kind]')) r.checked = false; } renew(); } refresh();   // 换了宠物，是狗是猫要重新点
}
let more = [];   // 宠物的其他角度：{ file, c }
async function takeMore(files, kept) {
  let n = 0; for (const file of files) { if (more.length >= 3) break; const c = await shrink(file); if (c) { more.push({ file, c }); n++; } } if (n && !kept) saveMore(); showMore();
}
function saveMore() { store.set('photo-more', more.map(m => m.file)); renew(); refresh(); }
function showMore() {
  $('moreList').replaceChildren(...more.map(m => { const b = el('button', { type: 'button', title: '去掉这张' }), i = el('img', { alt: '宠物照片，点击去掉' }), t = el('canvas', { width: 104, height: 104 }), s = Math.max(104 / m.c.width, 104 / m.c.height); t.getContext('2d').drawImage(m.c, 52 - m.c.width * s / 2, 52 - m.c.height * s / 2, m.c.width * s, m.c.height * s); i.src = t.toDataURL('image/jpeg', .8); b.append(i); b.onclick = () => { if (doing.size) return; more = more.filter(o => o !== m); saveMore(); showMore(); }; return b; }));
  $('moreTip').hidden = more.length > 0; $('photoMore').disabled = more.length >= 3; $('photoMore').parentElement.hidden = more.length >= 3;
}
$('photoMore').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (!doing.size) takeMore(f); };
const forget = k => { delete pics[k]; store.drop('pic-' + k); };
function grid(list, X, Y, W, H, x) {   // 几张照片排进一个格子里，不裁切
  const n = list.length, cols = n > 1 && W >= H * .8 || n > 2 ? 2 : 1, rows = Math.ceil(n / cols), w = W / cols, h = H / rows;
  list.forEach((p, i) => { const s = Math.min((w - 12) / p.width, (h - 12) / p.height); x.drawImage(p, X + i % cols * w + (w - p.width * s) / 2, Y + (i / cols | 0) * h + (h - p.height * s) / 2, p.width * s, p.height * s); });
}
const paper = (w, h) => { const c = el('canvas', { width: w, height: h }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; return [c, x]; };
const pets = () => [photos.pet, ...more.map(m => m.c)];
function collage(me = photos.me, pet = pets()) { const [c, x] = paper(1840, 1000); grid([me], 0, 0, 900, 1000, x); grid(pet, 940, 0, 900, 1000, x); return c; }   // 左边人、右边宠物，拼成一张
function petSheet(pet = pets()) { const [c, x] = paper(1600, 1400); grid(pet, 0, 0, 1600, 1400, x); return c; }   // 只有宠物，画得大，花纹看得清

/* ---------- 复制给 Gemini ---------- */
const second = g => g.intro + g.rule + ['pet', 'me', 'walk', 'body'].map((k, i) => `第${'一二三四'[i]}张，${g[k]}`).join('');
const again = (g, kind) => kind === 'pair' ? g.again : g.redo + g.rule + g[kind];
// Gemini 一次只收剪贴板里的一样东西（图和文字放一起时只收图），所以照片和指令分两次复制
async function copyText(b, text) { try { await navigator.clipboard.writeText(await text); flash(b, '已复制，去粘贴'); } catch { say('没能复制，请再点一次。', true); } }
$('copy1').onclick = async () => {
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': toBlob(collage()) })]); flash($('copy1'), '已复制，去粘贴'); } catch (e) { console.warn(e); say('没能复制，请再点一次。', true); }
};
$('text1').onclick = () => copyText($('text1'), GEMINI.then(g => g.pair)); $('copy2').onclick = () => copyText($('copy2'), GEMINI.then(second));
// 在旁边开一个 Gemini 窗口，两个窗口并排，图可以直接拖过来
for (const b of document.querySelectorAll('.gem')) b.onclick = () => { const w = Math.round(screen.availWidth / 2); window.open('https://gemini.google.com/app', 'gemini', `popup,width=${w},height=${screen.availHeight},left=${(screen.availLeft || 0) + screen.availWidth - w},top=${screen.availTop || 0}`); };

/* ---------- 自动画图 ---------- */
let invite = ''; try { invite = decodeURIComponent(location.hash.slice(1)) || localStorage.getItem('pet-invite') || ''; if (invite) localStorage.setItem('pet-invite', invite); } catch { /* 没有存储也能用 */ }
const wait = ms => new Promise(r => setTimeout(r, ms)), oops = code => Object.assign(new Error(code), { code });
const DRAW = fetch('draw.json').then(r => r.json()); DRAW.catch(() => {});
const jpeg = c => c.toDataURL('image/jpeg', .9), helper = () => document.documentElement.dataset.petHelper, helped = () => !!helper() && helper() !== '1.0.0';   // 装了 helper/ 里的插件；1.0.0 一次只能传一张图，要换新的
let turn = Promise.resolve(), asked = 0;
const byHelper = (kind, refs, live, who) => turn = turn.catch(() => {}).then(async () => {   // 一次只画一张；一张停了，后面的也不画
  if (!live() || halted) throw oops(halted || 'stopped'); const id = ++asked, prompt = (await DRAW).prompts[kind] + (who ? `\n这次要拍的是：「${who}」。` : note && note.kind === kind ? `\n上次画得不对的地方：「${note.text}」。这次照着改好，其余要求都不变，仍然以原照片为准。` : '');
  return new Promise((ok, no) => {
    const end = (f, v) => { removeEventListener('message', hear); clearTimeout(late); f(v); }, late = setTimeout(() => { halted = 'gem-slow'; end(no, oops(halted)); }, 330000);
    const hear = e => { const m = e.data; if (e.source !== window || m?.from !== 'pet-helper' || m.id && m.id !== id) return; if (m.code) { halted = m.code; return end(no, oops(m.code)); } if (/^data:image\//.test(m.image)) end(ok, fetch(m.image).then(r => r.blob())); };
    addEventListener('message', hear); window.postMessage({ from: 'pet-studio', type: 'draw', id, prompt, images: refs.map(jpeg) }, location.origin);
  });
});
let halted = '';
let note = '';   // 重画时写的“哪里不对”，只用在点重画的那一张上
async function ask(kind, refs, live, who) {   // who：宣传用的照片只按这句话画，不带图
  if (way === 'gem') return byHelper(kind, refs, live, who);
  let r; try { r = await fetch(`${CONFIG.api}/draw?step=${kind}`, { method: 'POST', headers: { 'content-type': 'text/plain', 'x-invite': encodeURIComponent(invite) }, body: [...refs.map(c => jpeg(c).split(',')[1]), ...(who ? ['!' + encodeURIComponent(who)] : note && note.kind === kind ? ['!' + encodeURIComponent(note.text)] : [])].join('\n'), signal: AbortSignal.timeout(180000) }); } catch { throw oops('net'); }
  if (!r.ok) throw oops((await r.json().catch(() => ({}))).code || 'gemini');
  const p = ((await r.json()).candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.inlineData || p.inline_data).filter(Boolean).at(-1); if (!p) throw oops('refused');
  return (await fetch(`data:${p.mimeType || p.mime_type};base64,${p.data}`)).blob();
}
async function speak(lines, voice) {   // 解说：返回一段 wav
  let r; try { r = await fetch(`${CONFIG.api}/say?voice=${voice}`, { method: 'POST', headers: { 'content-type': 'text/plain', 'x-invite': encodeURIComponent(invite) }, body: lines.join('\n'), signal: AbortSignal.timeout(90000) }); } catch { throw oops('net'); }
  if (!r.ok) throw oops((await r.json().catch(() => ({}))).code || 'gemini');
  const p = ((await r.json()).candidates?.[0]?.content?.parts || []).map(p => p.inlineData || p.inline_data).filter(Boolean)[0]; if (!p) throw oops('refused');
  const raw = await (await fetch(`data:application/octet-stream;base64,${p.data}`)).blob(); if (await raw.slice(0, 4).text() === 'RIFF') return raw;
  const h = new DataView(new ArrayBuffer(44)), rate = +(/rate=(\d+)/.exec(p.mimeType || p.mime_type || '')?.[1] || 24000), put = (at, s) => [...s].forEach((c, i) => h.setUint8(at + i, c.charCodeAt()));   // 没带文件头的，补一个
  put(0, 'RIFF'); h.setUint32(4, 36 + raw.size, true); put(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, rate, true); h.setUint32(28, rate * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); put(36, 'data'); h.setUint32(40, raw.size, true); return new Blob([h.buffer, raw]);
}
async function draw(kind, refs, live, who) {   // 画坏了自动重画，每张最多画 3 次；网络忙时等一等再试
  let err; for (let tries = 0, busy = 0; tries < 3 && live();) {
    try { const blob = await ask(kind, refs, live, who); tries++; if (who) return { blob, c: await decode(blob) }; const got = Sheets.classify(await decode(blob)); if (got.kind !== kind || kind === 'walk' && tries < 3 && Sheets.reversed(got)) throw oops('unknown'); return { blob, got }; }
    catch (e) { err = e; if (['busy', 'net', 'gemini'].includes(e.code)) { if (busy++ > 2) break; await wait(5000 * busy); } else if (e.code === 'refused') tries++; else if (!['green', 'count', 'unknown'].includes(e.code)) break; }
  }
  throw err || oops('stopped');
}
const doing = new Set();
// 按顺序画 5 张。set：画好的放这里；已经有的不重画，断了可以接着来
function series(set, me, pet, live, mark, save) {
  const one = async (kind, from) => { if (set[kind]) return; mark(kind, true); try { const p = await draw(kind, from(), live); if (!live()) throw oops('stopped'); set[kind] = p; save(kind, p.blob); } finally { mark(kind, false); } }, ref = k => () => [set[k].got.c], both = () => [set.pair.got.c, petSheet(pet())];
  return { one, ref, pair: () => one('pair', () => [collage(me(), pet()), petSheet(pet())]), rest: async () => { const all = await Promise.allSettled([one('pet', both), one('me', ref('pair')), one('walk', both).then(() => one('body', ref('walk')))]), bad = all.find(r => r.status === 'rejected'); if (bad) throw bad.reason; } };
}
async function start() {
  const mine = ++run, live = () => mine === run, { one, ref, pair, rest } = series(pics, () => photos.me, pets, live, (kind, on) => { doing[on ? 'add' : 'delete'](kind); if (on || live()) refresh(); }, (kind, blob) => store.set('pic-' + kind, blob));
  say(way === 'gem' ? '正在画，一张一张来，大约五分钟。画好会自动出现，别关这个页面。' : '正在画，大约两三分钟。画好会自动出现，别关这个页面。'); doing.clear(); halted = '';
  try {
    const fresh = !pics.pair; await pair(); if (fresh) { delete info.cloth; delete info.collar; keepInfo(); }
    await rest(); await build(); if (live() && character?.poses.walk.plain) { say('走路的图没对齐，再画一次……'); const old = pics.body; forget('body'); try { await one('body', ref('walk')); } catch { if (!live()) return; pics.body = old; store.set('pic-body', old.blob); } await build(); }
    if (live()) $('step3').scrollIntoView({ behavior: 'smooth' });
  } catch (e) { if (!live()) return; if (!e.code) console.error(e); $('keyBox').hidden = e.code !== 'invite'; say((WHY[e.code] || '出了点问题。') + (e.code === 'invite' ? '' : '再点一次会接着画，画好的不重画。'), true); }
  finally { if (way === 'gem' && live() && !halted) window.postMessage({ from: 'pet-studio', type: 'end' }, location.origin); if (live()) { run++; doing.clear(); refresh(); } }
}
$('go').onclick = () => { if (!info.kind) { $('kind').scrollIntoView({ behavior: 'smooth', block: 'center' }); return say('先点一下宠物是狗、是猫还是其他：狗喂骨头，猫喂鱼干。', true); } note = ''; start(); };
function choose(v) {   // 默认用接口；另一种要自己选
  way = v; auto = way === 'gem' ? helped() : api; document.querySelector(`[name=way][value=${way}]`).checked = true; $('risk').hidden = way !== 'gem'; $('install').hidden = helped(); $('old').hidden = !helper() || helped(); $('installed').hidden = !helped();
  $('privacy').textContent = auto ? '点“开始画”后，照片会发给 Google Gemini 画图。这个网站不保存照片，画好的图只存在这个浏览器里。' : '照片和图片只存在这个浏览器里，不会上传到这个网站。'; $('manual').open = way === 'api' && !api;
  for (const s of document.querySelectorAll('#step2 .slot')) s.pic = null; refresh();
}
for (const r of document.querySelectorAll('[name=way]')) r.onchange = () => { try { localStorage.setItem('pet-way', r.value); } catch { /* 这次能用就行 */ } choose(r.value); };
$('helper').onclick = async () => { try { give(await Zip(await Promise.all(['manifest.json', 'site.js', 'background.js', 'gemini.js'].map(async f => { const r = await fetch('helper/' + f, { cache: 'no-cache' }); if (!r.ok) throw 0; return { name: '桌宠助手/' + f, blob: await r.blob() }; }))), '桌宠助手.zip'); } catch { say('插件没下载成功，再点一次。', true); } };
 $('keyBox').onsubmit = e => { e.preventDefault(); invite = $('invite').value.trim(); if (!invite) return; try { localStorage.setItem('pet-invite', invite); } catch { /* 这次能用就行 */ } $('invite').value = ''; $('keyBox').hidden = true; start(); };

/* ---------- 自己在 Gemini 里画好，把图放回来 ---------- */
const WHY = { 'gem-login': 'Gemini 要登录或验证，已经停下。请在打开的窗口里处理好。', 'gem-limit': 'Gemini 今天的画图额度用完了。可以改用接口，或者明天再来。', 'gem-none': 'Gemini 没有画图，已经停下。它说了什么，看打开的窗口。', 'gem-slow': 'Gemini 太久没画好，已经停下。', 'gem-page': '插件在 Gemini 网页上没找到该点的地方，可能是网页改版了。可以先改用接口。', 'gem-pick': '图画好了，但没能取回来。可以从打开的窗口里复制，再粘贴到这里。', 'gem-closed': 'Gemini 窗口被关掉了。', 'gem-lost': '和插件断开了，刷新这个页面再试。', 'gem-busy': '插件正在画另一对，等它画完。',
  invite: '填一次暗号，就是你在 Cloudflare 里设的那个。以后不用再填。', 'visitor-full': '今天画的张数到上限了，明天再来。', 'day-full': '今天画的张数到上限了，明天再来。', 'no-credit': '接口的余额用完了，请到 Google AI Studio 看一下。', busy: '现在画图的人多。', net: '网络断了。', gemini: 'Gemini 出错了。', refused: 'Gemini 没有画这张，换一张清楚的照片试试。', setup: '画图接口的设置有问题。', 'not-ready': '画图接口还没设置好。',  green: '这张不是绿色背景的图，没有收下。', count: '这张图里的形象有缺、多了或者连在一起。让 Gemini 重画这一张。', unknown: '认不出这是哪一张。让 Gemini 重画这一张。' };
let line = Promise.resolve();
const receive = (blobs, quiet) => line = line.then(async () => {
  if (doing.size) return; let ok = 0; for (const blob of blobs) {
    try {
      const got = Sheets.classify(await decode(blob)); if (got.kind !== 'pair' && !pics.pair) { say('先放“定稿”那张，再放动作图。', true); continue; }
      if (got.kind === 'pair' && pics.pair) for (const k of KINDS) forget(k);   // 换了长相，动作也要重画
      pics[got.kind] = { blob, got }; await store.set('pic-' + got.kind, blob); if (['pair', 'pet', 'me'].includes(got.kind)) delete info.cloth, delete info.collar, keepInfo(); ok++; say(`收到“${LABEL[got.kind]}”。`);
    } catch (e) { if (!quiet) { if (!e.code) console.error(e); say(WHY[e.code] || '这张图打不开，请重新复制一次。', true); } }
  }
  if (ok) { refresh(); await build(); }
});
const images = list => [...list].filter(f => f.type.startsWith('image/'));
const away = () => !$('promo').hidden;   // 在“做宣传”那一页时，不收图
addEventListener('paste', e => { if (away()) return; const f = images(e.clipboardData.files); if (f.length) { e.preventDefault(); receive(f); } else if (!e.target.matches('input')) say('剪贴板里没有图。在 Gemini 的图上点“复制图片”，再回来粘贴。', true); });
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
addEventListener('focus', async () => { if (away() || !photos.me && !pics.pair || KINDS.every(k => pics[k])) return; try { if ((await navigator.permissions.query({ name: 'clipboard-read' })).state === 'granted') setTimeout(() => fromClipboard(true), 200); } catch { /* 有的浏览器没有这项 */ } });
$('files').onchange = e => { receive(images(e.target.files)); e.target.value = ''; };
addEventListener('dragover', e => { e.preventDefault(); $('drop').classList.toggle('over', !e.target.closest?.('.photo')); }); addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').classList.remove('over'); });
addEventListener('drop', async e => {
  e.preventDefault(); if (away()) return; $('drop').classList.remove('over'); const f = images(e.dataTransfer.files), link = e.dataTransfer.getData('text/uri-list'), tile = e.target.closest?.('.photo'); if (tile) return f[0] && take(tile.id === 'tileMe' ? 'me' : 'pet', f[0]); if (f.length) return receive(f);
  try { receive([await (await fetch(link)).blob()]); } catch { say('这样拖不过来。请在 Gemini 的图上点“复制图片”，再回来粘贴。', true); }
});
for (const [which, input] of [['me', 'photoMe'], ['pet', 'photoPet']]) $(input).onchange = e => { take(which, e.target.files[0]); e.target.value = ''; };

/* ---------- 画面 ---------- */
const keepInfo = () => store.set('info', info);
function refresh() {
  const going = doing.size > 0; $('go').hidden = !auto || KINDS.every(k => pics[k]); for (const r of document.querySelectorAll('[name=way]')) r.disabled = going; $('go').disabled = going || !photos.me || !photos.pet; $('go').textContent = going ? '正在画……' : pics.pair ? '接着画' : '开始画';
  const ready = photos.me && photos.pet; $('copy1').disabled = !ready; $('text1').disabled = !ready; $('copy2').disabled = !pics.pair; $('turn1').classList.toggle('now', !!ready && !pics.pair); $('turn2').classList.toggle('now', !!pics.pair && !KINDS.every(k => pics[k]));
  $('kind').classList.toggle('ask', !!photos.pet && !info.kind); $('wrong').hidden = !auto || !pics.pair || going;
  for (const s of document.querySelectorAll('#step2 .slot')) {
    const k = s.dataset.kind, p = pics[k]; s.classList.toggle('doing', doing.has(k)); for (const b of s.querySelectorAll('button')) b.disabled = doing.size > 0; if (s.pic === p?.blob) continue; s.pic = p?.blob; s.querySelectorAll('img,button').forEach(n => n.remove()); s.classList.toggle('has', !!p); if (!p) continue;
    const c = el('canvas', { width: 320, height: Math.round(320 * p.got.c.height / p.got.c.width) }); c.getContext('2d').drawImage(p.got.c, 0, 0, c.width, c.height); const b = el('button', { type: 'button', textContent: auto ? k === 'pair' ? '不像，重画' : '重画' : '复制重画指令', disabled: doing.size > 0 }); b.onclick = () => { if (!auto) return copyText(b, GEMINI.then(g => again(g, k))); for (const x of k === 'pair' ? KINDS : k === 'walk' ? ['walk', 'body'] : [k]) forget(x); const text = $('note').value.trim(); note = text ? { kind: k, text } : ''; $('note').value = ''; start(); }; s.prepend(el('img', { src: c.toDataURL('image/jpeg', .8), alt: LABEL[k] })); s.append(b);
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
$('kind').onchange = e => { info.kind = e.target.value; keepInfo(); rename(); refresh(); if (/先点一下宠物/.test($('say').textContent)) say(''); }; for (const [id, key] of [['petName', 'pet'], ['ownerName', 'owner']]) $(id).onchange = e => { info[key] = e.target.value.trim(); keepInfo(); rename(); };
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
  win: name => `怎么装（Windows）\r\n\r\n1. 先把这个压缩包解压到“下载”文件夹。\r\n2. 双击“安装桌宠.exe”。出现蓝色提示时，点“更多信息”，再点“仍要运行”。\r\n3. ${name}会自己出现在屏幕右下角。\r\n\r\n没有出现的话，双击“${name}.deskpet”。\r\n右键点它可以挑动作、调大小和透明度、退出。拖着它可以换位置。\r\n`,
  mac: name => `怎么装（Mac）\n\n1. 双击压缩包解压，留在“下载”文件夹里。\n2. 打开“安装桌宠.dmg”，把里面的图标拖进“应用程序”，再打开它。\n3. 提示打不开时，到“系统设置 → 隐私与安全性”，拉到下面点“仍要打开”。\n4. 系统问能不能读取“下载”文件夹时，点允许。${name}会出现在屏幕右下角。\n5. 想让它跟着你敲键盘，要给一次权限：在弹出的窗口里点“打开设置”，打开“桌宠”的开关。换新版本后要再开一次。\n\n没有出现的话，双击“${name}.deskpet”。\n右键点它可以挑动作、调大小和透明度、退出。拖着它可以换位置。\n`,
};
const installers = {};
async function installer(system, report) {   // 装过一次就记着，不再重新下载
  if (installers[system]) return installers[system]; const r = await fetch(CONFIG.pack + system); if (!r.ok) throw new Error('pack ' + r.status);
  const total = +r.headers.get('content-length') || 0, parts = [], reader = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); n += value.length; report(total ? n / total : 0); }
  if (n < 1e6 || total && n !== total) throw new Error('short'); return installers[system] = new Blob(parts);
}
async function pack(mode, system, report) {
  const book = film.then(() => Film.manual(character, mode)); film = book.catch(() => {}); const paper = await book.catch(e => { console.warn(e); return null; });
  const name = safe(info.pet || '') || '桌宠', pet = new Blob([JSON.stringify(bundle(mode))], { type: 'application/octet-stream' });
  try { const app = await installer(system, report); give(await Zip([{ name: system === 'win' ? '安装桌宠.exe' : '安装桌宠.dmg', blob: app }, { name: name + '.deskpet', blob: pet }, { name: '说明.txt', blob: new Blob(['\ufeff', GUIDE[system](name)]) }, ...(paper ? [{ name: '操作手册.png', blob: paper }] : [])]), `${prefix()}_${mode === 'pet' ? '单独版' : '两人版'}_${system === 'win' ? 'Windows' : 'Mac'}.zip`); return ''; }
  catch (e) { console.warn(e); give(pet, name + '.deskpet'); await new Promise(r => setTimeout(r, 600)); location.href = CONFIG.apps[system]; return '没能打成一个包，改成了两个文件：形象文件和安装包。发给别人时两个都要发。'; }
}
let busy = false, film = Promise.resolve();   // 海报和视频共用一个画面引擎，一个一个做
function cards() { for (const [card, mode] of [['card1', 'pet'], ['card2', 'both']]) card$(card, mode); }
function card$(id, mode) {   // 每个版本下面：海报、视频、两种安装包
  const box = $(id).querySelector('.make'), mine = stamp, title = mode === 'pet' ? '单独版' : '两人版', still = el('div', { className: 'view' }), note = el('p', { className: 'note' }), view = el('div', { className: 'view' }); box.hidden = false; note.setAttribute('role', 'status');
  const job = (text, f) => { const b = el('button', { type: 'button', textContent: text }); b.onclick = async () => { if (busy) { note.textContent = '上一个还没做完，请等一下。'; return; } busy = true; note.textContent = ''; const report = p => b.textContent = `${text} ${Math.round(p * 100)}%`; b.textContent = '正在做……'; try { note.textContent = await f(report) || ''; } catch (e) { if (e.code !== 'stopped') { console.error(e); note.textContent = e.code === 'browser' ? '这个浏览器做不了视频，请用新版 Chrome 或 Edge 打开。' : '没做成，请再点一次。'; } } finally { busy = false; b.textContent = text; } }; return b; };
  const book = el('div', { className: 'view' }), put = (where, node, blob, what) => { const b = el('button', { type: 'button', className: 'main', textContent: '下载' + what }); b.onclick = () => give(blob, `${prefix()}_${title}${what}.${node.tagName === 'VIDEO' ? 'mp4' : 'png'}`); where.replaceChildren(node, b); };
  film = film.then(async () => { if (mine !== stamp) return; const b = await Film.poster(character, mode); if (mine === stamp) put(still, el('img', { src: URL.createObjectURL(b), alt: title + '海报' }), b, '海报'); }).catch(e => { console.error(e); note.textContent = '海报没做成，刷新页面再试。'; });
  const video = async report => { const job = film.then(() => Film.video(character, mode, report, () => mine !== stamp)); film = job.catch(() => {}); const b = await job; if (mine === stamp) put(view, el('video', { src: URL.createObjectURL(b), controls: true, autoplay: true, playsInline: true }), b, '视频'); };
  const manual = async () => { const job = film.then(() => Film.manual(character, mode)); film = job.catch(() => {}); const b = await job; if (mine === stamp) put(book, el('img', { src: URL.createObjectURL(b), alt: title + '操作手册' }), b, '操作手册'); };
  box.replaceChildren(el('h4', { textContent: '给别人看' }), still, el('div', { className: 'row' }, job('做视频', video)), view, el('h4', { textContent: '给用它的人看' }), el('div', { className: 'row' }, job('做操作手册', manual)), book, el('h4', { textContent: '满意就下载安装包' }), el('div', { className: 'row' }, job('Windows', r => pack(mode, 'win', r)), job('Mac', r => pack(mode, 'mac', r))), note);
}
$('originals').onclick = async () => give(await Zip(KINDS.map(k => ({ name: `${prefix()}_${LABEL[k]}.${pics[k].blob.type === 'image/jpeg' ? 'jpg' : pics[k].blob.type === 'image/webp' ? 'webp' : 'png'}`, blob: pics[k].blob }))), prefix() + '_原图.zip');
$('fresh').onclick = async () => { if (!$('fresh').dataset.sure) { $('fresh').dataset.sure = 1; $('fresh').textContent = '这一对会清掉，再点一次确认'; setTimeout(() => { delete $('fresh').dataset.sure; $('fresh').textContent = '开始做下一对'; }, 4000); return; } for (const k of ['info', 'photo-me', 'photo-pet', 'photo-more', ...KINDS.map(k => 'pic-' + k)]) await store.drop(k); location.reload(); };

/* ---------- 开始 ---------- */
if (mac) $('pasteKey').textContent = '⌘V';
(async () => {
  if (CONFIG.api) try { const r = await (await fetch(CONFIG.api + '/ready', { signal: AbortSignal.timeout(8000) })).json(); api = r.key && r.invite && r.gemini === 200; } catch { /* 接口不通就自己画 */ }
  let last = 'api'; try { last = localStorage.getItem('pet-way') === 'gem' ? 'gem' : 'api'; } catch { /* 默认用接口 */ } choose(last);
  refresh(); Object.assign(info, await store.get('info')); $('petName').value = info.pet; $('ownerName').value = info.owner; const k = document.querySelector(`[name=kind][value="${info.kind}"]`); if (k) k.checked = true;
  for (const w of ['me', 'pet']) { const f = await store.get('photo-' + w); if (f) await take(w, f, true); } await takeMore(await store.get('photo-more') || [], true);
  for (const id of KINDS) { const blob = await store.get('pic-' + id); if (blob) try { pics[id] = { blob, got: Sheets.classify(await decode(blob)) }; } catch (e) { console.warn(e); } }
  refresh(); if (KINDS.every(k => pics[k])) return build();
  // 还没做好时，先放小明和小橘
  const cut = async id => { const c = Cutout.cut(await decode(`demo/${id === 'me' ? 'me' : 'cat-' + id}.webp`)), e = id === 'sleep' ? null : Cutout.findEyes(c.img, id === 'me'), m = { ...(e || Cutout.guess(c.img, id === 'face' ? 'me' : id)), blink: !!e, size: 1 }; if (id === 'me') { const q = Cutout.findMouth(c.img, m.eyes); Object.assign(m, { mouth: q.at, mouthW: q.w, mouthH: q.h }); } return id === 'me' ? Cutout.person(c, m) : id === 'face' ? Cutout.person(c, m, true) : Cutout.pose(c, m, id); };
  const person = await cut('me'), petHead = await cut('face'), poses = {}; for (const id of ['sit', 'lie', 'sleep', 'play', 'scratch', 'roll', 'walk']) poses[id] = await cut(id); if (!character) show({ owner: '小明', pet: '小橘', kind: 'cat', clothes: { cloth: '#86aede', shade: '#6d96c9', trim: '#fff3df' }, person, petHead, poses, badge: Cutout.badge(poses.sit) });
})().catch(e => console.error(e));
// 宣传（promo.js）用同一套画图、存储和画面引擎
const kit = {
  $, el, store, decode, give, copyText, flash, KINDS, WHY, doing, oops, series: (...a) => { halted = note = ''; return series(...a); }, photo: (kind, who, live) => draw(kind, [], live, who),
  queue: f => { const job = film.then(f); film = job.catch(() => {}); return job; }, end: () => { if (way === 'gem' && !halted) window.postMessage({ from: 'pet-studio', type: 'end' }, location.origin); }, get auto() { return auto; }, speak, get canSpeak() { return api; }, get way() { return way; }, fresh: () => { halted = ''; },
  code: v => { invite = v; try { localStorage.setItem('pet-invite', v); } catch { /* 这次能用就行 */ } },
};
window.studio = { kit, receive, bundle, pack, one, two, get character() { return character; } };
}
