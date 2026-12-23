// 网站的界面：名字、提示词、收图、校正、预览和打包。抠图在 cutout.js，动画在 pet.js。
{
const $ = id => document.getElementById(id), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const SLOTS = [
  { id: 'me', file: '头像', need: true, gives: '人物的全部动作', find: /头像|人物|本人/ },
  { id: 'sit', file: '坐着', need: true, gives: '叫、歪头、打瞌睡', find: /坐/ },
  { id: 'lie', file: '趴着', gives: '玩球、啃零食、吃饭', find: /趴/ },
  { id: 'sleep', file: '睡觉', gives: '睡觉', find: /睡/ },
  { id: 'play', file: '求玩', gives: '扭屁股、伸懒腰', find: /求玩|伸懒腰|扭屁股/ },
  { id: 'scratch', file: '挠痒痒', gives: '挠痒痒', find: /挠/ },
  { id: 'roll', file: '打滚', gives: '打滚', find: /滚/ },
];
const CLOTHES = [['蓝色', '#86aede', '#6d96c9'], ['绿色', '#8fbf9f', '#6fa583'], ['黄色', '#f1c65b', '#d9a83a'], ['粉色', '#ee9aa6', '#d67d8b'], ['灰色', '#9a9aa8', '#7e7e8e']];
const state = { owner: '', pet: '', kind: 'dog', cloth: 0 }, slots = {}, tray = [];      // slots[id] = { blob, cut, mark, note, view }
let demo = null, character = null;
const engine = PetEngine({ cv: $('scene'), menu: $('menu'), acts: $('acts') });
const names = () => ({ owner: state.owner.trim() || '我', pet: state.pet.trim() || '宠物' });
const safe = s => s.replace(/[\\/:*?"<>|\s]+/g, '') || '桌宠', fileName = (id, tail = '') => { const n = names(); return `${safe(n.owner)}_${safe(n.pet)}_${SLOTS.find(s => s.id === id).file}${tail}.png`; };

/* ---------- 存在浏览器里，刷新后还在 ---------- */
const store = (() => {
  const db = new Promise((ok, no) => { try { const r = indexedDB.open('my-desktop-pet', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = no; } catch (e) { no(e); } }); db.catch(() => {});
  const run = async (mode, f) => { try { const s = (await db).transaction('kv', mode).objectStore('kv'), r = f(s); return await new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = no; }); } catch { return undefined; } };
  return { get: k => run('readonly', s => s.get(k)), set: (k, v) => run('readwrite', s => s.put(v, k)), del: k => run('readwrite', s => s.delete(k)) };
})();
const remember = id => slots[id] ? store.set('slot-' + id, { blob: slots[id].blob, mark: slots[id].mark }) : store.del('slot-' + id);

/* ---------- 提示词 ---------- */
const SAME = '背景为均匀的纯绿色 #00FF00。不要阴影、地面、文字、其他物体，不要晃动线、速度线等任何动作线条。';
const KIND = { dog: '小狗', cat: '小猫', other: '宠物' };
function promptList() {
  const { owner, pet } = names(), k = KIND[state.kind], f = id => fileName(id);
  return [
    ['画你的头像', '上传一张你的正面照，再发这段。', `参考照片里的人，画一个原创的 Q 版卡通头像，用于桌面宠物。只画头部和头发，不画脖子、身体和手。正面朝前，睁眼，闭着嘴微微笑，刘海不要挡住眼睛。保留照片里的发型、发色、脸型、眉毛，以及眼镜等明显特征。圆润简洁的造型，深棕色均匀粗描边，平涂上色，只有很少的阴影。头部完整居中，四周留白，正方形画面。${SAME}不要模仿任何已有的卡通角色。\n\n图片命名为 ${f('me')}，给我下载。`],
    [`画${pet}坐着的样子`, `在同一个对话里上传 2 到 3 张${pet}的照片，再发这段。挑最像的一张继续。`, `参考这几张照片里的同一只${k}，用和刚才头像相同的画风，画一个原创的 Q 版卡通形象，用于桌面宠物。画出完整全身，坐姿，身体略微朝向画面左侧，脸看向前方，眼睛睁开，四肢和尾巴都清楚可见，尾巴在画面右侧。准确保留毛色、花纹位置、耳朵形状、眼睛颜色和尾巴特征。头大身小，圆润简洁的造型，深棕色均匀粗描边，平涂上色，只有很少的阴影。整只居中，四周留白，正方形画面。${SAME}不要模仿任何已有的卡通角色。\n\n图片命名为 ${f('sit')}，给我下载。`],
    [`画${pet}的 5 个姿势`, '把选好的坐姿图作为参考图上传，再发这段。', `以我上传的${k}图为参考，生成 5 张独立的图片。每张图只画一个姿势，不要拼图。

5 张图共同的要求：
- 都是参考图中的同一只${k}。毛色、花纹、耳朵和身上的配饰与参考图完全一致，配饰在画面的同一侧。
- 画风、描边粗细、头和身体的比例、上色方式与参考图相同，5 张图里头一样大。
- 画出完整全身，只有四条腿，居中，四周留白，正方形画面。${SAME}

第 1 张“趴着”：肚子贴地趴着，两只前腿向前伸，两只前爪之间留一点空隙。头抬起，在画面左侧，正脸朝前，眼睛睁开，嘴巴闭着。身体朝画面右侧延伸，尾巴在右侧完整露出。
第 2 张“睡觉”：蜷成一团趴着睡，下巴枕在前爪上，闭着眼睛。头在画面左侧，尾巴从右边绕到身前。不要画字母 Z。
第 3 张“求玩”：前身趴低，两只前腿向前伸直，后腿站直，屁股在画面右侧高高翘起，尾巴向上。头在画面左侧，脸朝前，睁眼，开心地笑。
第 4 张“挠痒痒”：坐着，抬起画面右侧的后腿，后爪伸到画面右侧耳朵的下方。头微微歪向右侧，脸朝前，尾巴完整露出。
第 5 张“打滚”：仰躺在地上，肚子朝上，四只爪子抬起来。头在画面左侧，脸朝前，睁眼，开心地张着嘴。

依次命名为：
${['lie', 'sleep', 'play', 'scratch', 'roll'].map(f).join('\n')}

全部生成后，打包成 ${safe(owner)}_${safe(pet)}_姿势图.zip 给我下载。如果你不能打包或改名，请直接告诉我，把图片分别显示出来就可以，不要给无效的链接。`],
  ];
}
let boxes = null;
function drawPrompts() {
  const list = promptList();
  if (!boxes) boxes = list.map((_, i) => {
    const h = el('h3'), p = el('p'), t = el('textarea', { id: 'prompt' + i, readOnly: true }), b = el('button', { type: 'button', textContent: '复制这段' });
    b.onclick = async () => { try { await navigator.clipboard.writeText(t.value); b.textContent = '已复制'; } catch { t.focus(); t.select(); b.textContent = '已选中，请按复制键'; } setTimeout(() => b.textContent = '复制这段', 2200); };
    $('prompts').append(el('article', {}, el('div', {}, h, p, b), t)); return { h, p, t };
  });
  list.forEach(([title, how, text], i) => { boxes[i].h.textContent = title; boxes[i].p.textContent = how; boxes[i].t.value = text; boxes[i].t.setAttribute('aria-label', title + '的提示词'); });
}

/* ---------- 收图 ---------- */
const say = t => { $('status').textContent = t; };
const WHY = { photo: '背景不是纯色，像是一张照片。请先用第二步的提示词画成卡通图。', empty: '去掉背景后几乎没有内容，请检查这张图。', open: '这张图打不开，请换成 PNG 或 JPG。' };
async function decode(blob) { const u = URL.createObjectURL(blob), i = new Image(); i.src = u; try { await i.decode(); return i; } catch { throw Object.assign(new Error('open'), { code: 'open' }); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); } }
function autoMark(cut, id) {
  const found = id === 'sleep' ? null : Cutout.findEyes(cut.img, id === 'me'), m = { ...(found || Cutout.guess(cut.img, id)), sure: !!found, blink: !!found, flip: false, size: 1 };
  if (id === 'me') { const q = Cutout.findMouth(cut.img, m.eyes); Object.assign(m, { mouth: q.at, mouthW: q.w, mouthH: q.h }); } return m;
}
async function put(id, blob, mark) {
  const cut = Cutout.cut(await decode(blob)); slots[id] = { blob, cut, mark: mark || autoMark(cut, id) }; build(id); remember(id);
}
function build(id) { const s = slots[id]; s.made = id === 'me' ? Cutout.person(s.cut, s.mark) : Cutout.pose(s.cut, s.mark, id); }
async function receive(files) {
  say('正在处理图片……'); let list = [], bad = 0, done = 0, last = '';
  for (const f of files) {
    if (/\.zip$/i.test(f.name) || /zip/.test(f.type)) { try { list.push(...await Zip.read(f)); } catch { last = '这个压缩包打不开。'; bad++; } } else list.push({ name: f.name, blob: f });
  }
  list = list.filter(f => !/闭眼/.test(f.name));
  for (const f of list) {
    const base = f.name.split('/').pop().replace(/\.\w+$/, ''), tail = base.split(/[_＿+\-\s]+/).pop();
    // 先看文件名最后一段，再看整个文件名，避免名字里的字被当成动作
    const s = SLOTS.find(s => s.find.test(tail)) || SLOTS.find(s => s.find.test(base));
    await new Promise(r => setTimeout(r)); try { if (s) { await put(s.id, f.blob); done++; } else tray.push(f); } catch (e) { bad++; last = `${base}：${WHY[e.code] || '处理时出错了。'}`; if (!e.code) console.error(e); }
  }
  refresh(); say([done && `放好了 ${done} 张。`, tray.length && `有 ${tray.length} 张认不出是哪个动作，请在下面选一下。`, bad && last].filter(Boolean).join(' ') || '没有找到图片。');
}

/* ---------- 画面 ---------- */
function view(id) {   // 小图
  const s = slots[id], img = s.made.open, c = el('canvas', { width: 300, height: 236 }), x = c.getContext('2d'), k = Math.min(290 / img.width, 226 / img.height); x.imageSmoothingQuality = 'high'; x.drawImage(img, 150 - img.width * k / 2, 118 - img.height * k / 2, img.width * k, img.height * k); return c;
}
function refresh() {
  $('slots').replaceChildren(...SLOTS.map(d => {
    const s = slots[d.id], warn = s && (s.cut.note[0] || (!s.mark.sure && d.id !== 'sleep' && '没找到眼睛，点开标一下')), b = el('button', { type: 'button', className: 'slot' + (s ? '' : ' empty') }, s ? view(d.id) : el('i', { textContent: '+' }), el('b', { textContent: d.file }), el('span', { className: warn ? 'warn' : '', textContent: warn || (s ? '点开可以调整' : (d.need ? '必需。' : '') + '用于' + d.gives) }));
    b.dataset.slot = d.id; b.onclick = () => s ? openEdit(d.id) : pick(d.id); return b;
  }));
  $('tray').replaceChildren(...tray.map(f => {
    const u = URL.createObjectURL(f.blob), i = el('img', { src: u, alt: f.name }), q = el('select', {}, el('option', { value: '', textContent: '这张是……' }), ...SLOTS.map(s => el('option', { value: s.id, textContent: s.file })), el('option', { value: 'x', textContent: '不要这张' })); i.onload = () => URL.revokeObjectURL(u); q.setAttribute('aria-label', f.name + ' 是哪张图');
    q.onchange = async () => { if (!q.value) return; tray.splice(tray.indexOf(f), 1); say(''); if (q.value !== 'x') try { await put(q.value, f.blob); say('放好了。'); } catch (e) { say(WHY[e.code] || '处理时出错了。'); } refresh(); }; return el('div', {}, i, q);
  }));
  show();
}
function show() {
  const n = names(), mine = !!(slots.me || slots.sit), [, cloth, shade] = CLOTHES[state.cloth], look = { kind: state.kind, clothes: { cloth, shade, trim: '#fff3df' } };
  if (!demo && !mine) return;
  const person = slots.me?.made || demo?.person, poses = slots.sit ? Object.fromEntries(SLOTS.slice(1).filter(s => slots[s.id]).map(s => [s.id, slots[s.id].made])) : demo?.poses;
  if (!person || !poses) return;
  character = { owner: slots.me ? n.owner : state.owner.trim() || demo.owner, pet: slots.sit ? n.pet : demo.pet, ...look, kind: slots.sit ? state.kind : demo.kind, person, poses, badge: Cutout.badge(poses.sit) };
  engine.load(character); $('hint').firstChild.data = mine && !(slots.me && slots.sit) ? `还差${slots.me ? '坐着' : '头像'}这张图，先用示例代替。` : '敲键盘、动鼠标，人物会跟着动。点一下人物或宠物是摸头，点右键选动作。';
  const group = (name, list, play) => [el('b', { textContent: name }), ...Object.entries(list).map(([id, a]) => { const b = el('button', { type: 'button', textContent: a.name }); b.dataset.play = id; b.onclick = () => play(id); return b; })];
  $('play').replaceChildren(...group(character.owner, engine.ACTIONS, engine.play), ...group(character.pet, engine.pet.list, engine.playPet));
  const ready = !!(slots.me && slots.sit); $('save').disabled = !ready; $('saved').textContent = ready ? '' : '放好头像和坐着这两张图后就能下载。'; $('clear').disabled = !Object.keys(slots).length; $('demo').hidden = mine;
}

/* ---------- 校正 ---------- */
let editing = null, wanted = null, drag = -1, scale = 1;
const pick = id => { wanted = id; $('one').value = ''; $('one').click(); };
$('one').onchange = async e => { const f = e.target.files[0], id = wanted; if (!f) return; say('正在处理图片……'); try { await put(id, f); say('放好了。'); } catch (x) { if (!x.code) console.error(x); say(WHY[x.code] || '处理时出错了。'); } refresh(); if ($('edit').open) openEdit(id); };
function openEdit(id) {
  const s = slots[id]; if (!s) return; editing = { id, mark: structuredClone(s.mark) }; const d = SLOTS.find(s => s.id === id), eyes = id !== 'sleep';
  $('editTitle').textContent = d.file; $('editHelp').textContent = !eyes ? '这张图不用标眼睛。' : id === 'me' ? '把两个圆圈拖到眼睛上，把横条拖到嘴上。' : '把两个圆圈拖到眼睛上。';
  $('blink').checked = s.mark.blink; $('flip').checked = s.mark.flip; $('radius').value = s.mark.r / s.cut.img.width * 400; $('size').value = s.mark.size * 100;
  $('blink').parentNode.hidden = $('radius').parentNode.hidden = !eyes; $('flipRow').hidden = id === 'me'; $('sizeRow').hidden = id === 'me' || id === 'sit'; if (!$('edit').open) $('edit').showModal(); drawMark();
}
function drawMark() {
  const s = slots[editing.id], m = editing.mark, img = s.cut.img, c = $('mark'), x = c.getContext('2d'); scale = Math.min(520 / img.width, 400 / img.height, 1); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  x.save(); if (m.flip) { x.translate(c.width, 0); x.scale(-1, 1); } x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
  if (editing.id !== 'sleep') { const ring = (w, col) => { x.lineWidth = w; x.strokeStyle = col; for (const [a, b] of m.eyes) { x.beginPath(); x.arc(a * scale, b * scale, Math.max(5, m.r * scale), 0, 7); x.stroke(); } if (m.mouth) { x.beginPath(); x.roundRect((m.mouth[0] - m.mouthW / 2) * scale - 4, m.mouth[1] * scale - 9, m.mouthW * scale + 8, 18, 9); x.stroke(); } }; ring(6, '#fff'); ring(3, '#d0301a'); }
  x.restore();
}
const point = e => { const c = $('mark'), r = c.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * c.width; if (editing.mark.flip) x = c.width - x; return [x / scale, (e.clientY - r.top) / r.height * c.height / scale]; };
$('mark').onpointerdown = e => { if (editing.id === 'sleep') return; const p = point(e), m = editing.mark, all = [...m.eyes, ...(m.mouth ? [m.mouth] : [])], d = all.map(q => Math.hypot(q[0] - p[0], q[1] - p[1])); drag = d.indexOf(Math.min(...d)); $('mark').setPointerCapture(e.pointerId); $('mark').onpointermove(e); };
$('mark').onpointermove = e => { if (drag < 0) return; const c = slots[editing.id].cut.img, p = point(e); p[0] = Math.max(0, Math.min(c.width, p[0])); p[1] = Math.max(0, Math.min(c.height, p[1])); if (drag < 2) { editing.mark.eyes[drag] = p; editing.mark.sure = true; $('blink').checked = true; } else editing.mark.mouth = p; drawMark(); };
$('mark').onpointerup = $('mark').onpointercancel = () => { drag = -1; };
$('radius').oninput = e => { editing.mark.r = e.target.value / 400 * slots[editing.id].cut.img.width; drawMark(); }; $('flip').onchange = e => { editing.mark.flip = e.target.checked; drawMark(); };
$('editOk').onclick = () => { const s = slots[editing.id], m = editing.mark; m.blink = $('blink').checked; m.size = $('size').value / 100; m.sure = true; m.eyes.sort((a, b) => a[0] - b[0]); s.mark = m; build(editing.id); remember(editing.id); refresh(); };
$('replace').onclick = () => pick(editing.id); $('remove').onclick = () => { delete slots[editing.id]; remember(editing.id); $('edit').close(); refresh(); };

/* ---------- 打包 ---------- */
const PAGE_CSS = ':root{color-scheme:light dark;--bg:light-dark(#f4b9a7,#3b2029);--ink:light-dark(#3b2016,#ffe9dc);--menu:light-dark(#fff6ee,#4a2a34);--edge:light-dark(#d79a86,#7d5260);--on:light-dark(#f7cfc0,#6d404d)}*{box-sizing:border-box}html,body{height:100%}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.3 "PingFang SC","Microsoft YaHei",system-ui,sans-serif;overflow:hidden}main{height:100%;padding:16px;display:grid;place-items:center}canvas{display:block;width:100%;max-width:min(900px,calc((100vh - 32px)*1.76));aspect-ratio:810/460;cursor:pointer;outline:none}.menu{position:fixed;padding:4px;border:1px solid var(--edge);border-radius:10px;background:var(--menu)}.menu[hidden]{display:none}.menu button{display:flex;justify-content:space-between;gap:24px;width:100%;min-width:112px;min-height:30px;padding:5px 11px;border:0;border-radius:6px;background:none;color:inherit;font:inherit;text-align:left;white-space:nowrap;cursor:pointer}.menu button:hover,.menu button:focus-visible,.menu button[aria-expanded=true]{background:var(--on);outline:none}';
const bytes = c => new Promise(ok => c.toBlob(async b => ok(new Uint8Array(await b.arrayBuffer())), 'image/png'));
async function pack() {
  const files = [], data = { format: 1, ...character, person: { ...character.person }, poses: {} }, inline = { ...data, person: { ...character.person }, poses: {} };
  const url = c => c.toDataURL('image/webp', .92);
  const add = async (holder, web, key, img, name) => { files.push([name, await bytes(img)]); holder[key] = name; web[key] = url(img); };
  const P = character.person; await add(data.person, inline.person, 'open', P.open, fileName('me')); await add(data.person, inline.person, 'none', P.none, fileName('me', '_闭眼底图')); await add(data.person, inline.person, 'chin', P.chin, fileName('me', '_闭眼底图嘴'));
  for (const id in character.poses) { const p = character.poses[id]; data.poses[id] = { ...p }; inline.poses[id] = { ...p }; await add(data.poses[id], inline.poses[id], 'open', p.open, fileName(id)); if (p.closed) await add(data.poses[id], inline.poses[id], 'closed', p.closed, fileName(id, '_闭眼')); }
  await add(data, inline, 'badge', character.badge, `${safe(character.owner)}_${safe(character.pet)}_闭眼底图徽章.png`);
  const esc = s => s.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), title = esc(`${character.owner}和${character.pet}`), js = s => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
  const boot = `(async()=>{const c=${JSON.stringify(inline).replace(/</g, '\\u003c')},im=u=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=u});for(const o of [c,c.person,...Object.values(c.poses)])for(const k of ['open','none','chin','closed','badge'])if(typeof o[k]==='string')o[k]=await im(o[k]);const $=i=>document.getElementById(i);window.pet=PetEngine({cv:$('scene'),menu:$('menu'),acts:$('acts'),page:true});window.pet.load(c)})()`;
  const html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${PAGE_CSS}</style></head><body><main><canvas id="scene" tabindex="0" role="img" aria-label="${title}"></canvas></main><div class="menu" id="menu" role="menu" hidden></div><div class="menu" id="acts" role="menu" hidden></div><script>${js(PetEngine.toString())}\n${boot}</` + `script></body></html>`;
  const T = s => new TextEncoder().encode(s); files.unshift(['打开我的桌宠.html', T(html)]); files.push(['角色.json', T(JSON.stringify(data, null, 1))]); return Zip.write(files);
}
$('save').onclick = async () => {
  const b = $('save'); b.disabled = true; $('saved').textContent = '正在打包……';
  try {
    const blob = await pack(), filename = `${safe(character.owner)}_${safe(character.pet)}_桌宠.zip`;
    if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) throw new Error('no-download'); await d.save({ filename, data: blob }); }
    else { const a = el('a', { href: URL.createObjectURL(blob), download: filename }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    $('saved').textContent = `已经打包：${filename}`;
  } catch (e) { $('saved').textContent = e?.code === 'declined' ? '已取消下载。' : '这里没能下载，请换电脑上的浏览器再试。'; if (e?.code !== 'declined') console.error(e); }
  b.disabled = false;
};
let sureClear = 0;
$('clear').onclick = () => { if (Date.now() - sureClear > 4000) { sureClear = Date.now(); $('clear').textContent = '再点一次就清空'; setTimeout(() => $('clear').textContent = '清空图片', 4000); return; } sureClear = 0; $('clear').textContent = '清空图片'; for (const s of SLOTS) { delete slots[s.id]; remember(s.id); } tray.length = 0; say(''); refresh(); };

/* ---------- 示例 ---------- */
async function loadDemo(d) {
  const get = async (n, id) => { const i = new Image(); i.src = d.dir + n; await i.decode(); const cut = Cutout.cut(i); return { cut, mark: autoMark(cut, id) }; }, m = await get(d.files.me, 'me'), poses = {};
  for (const id in d.files) if (id !== 'me') { const q = await get(d.files[id], id); poses[id] = Cutout.pose(q.cut, q.mark, id); }
  demo = { ...d, person: Cutout.person(m.cut, m.mark), poses }; show();
}

/* ---------- 开始 ---------- */
const DEMOS = window.PET_DEMOS || [{ name: '小明和小橘', owner: '小明', pet: '小橘', kind: 'cat', dir: 'demo/', files: { me: 'me.webp', sit: 'cat-sit.webp', lie: 'cat-lie.webp', sleep: 'cat-sleep.webp' } }];
if (DEMOS.length > 1) $('demo').append(...DEMOS.map(d => { const b = el('button', { type: 'button', textContent: '看示例：' + d.name }); b.onclick = () => loadDemo(d); return b; }));
$('clothes').append(...CLOTHES.map(([name, c], i) => { const b = el('button', { type: 'button', title: name }); b.style.background = c; b.setAttribute('aria-label', name); b.onclick = () => { state.cloth = i; changed(); }; return b; }));
function changed() { [...$('clothes').children].forEach((b, i) => b.setAttribute('aria-pressed', i === state.cloth)); drawPrompts(); show(); store.set('state', { ...state }); }
for (const k of ['owner', 'pet', 'kind']) $(k).addEventListener(k === 'kind' ? 'change' : 'input', e => { state[k] = e.target.value; clearTimeout(changed.t); changed.t = setTimeout(changed, 250); });
$('files').onchange = async e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) await receive(f); };
for (const t of ['dragover', 'dragleave', 'drop']) addEventListener(t, e => { e.preventDefault(); $('drop').classList.toggle('over', t === 'dragover'); if (t === 'drop' && e.dataTransfer.files.length) receive([...e.dataTransfer.files]); });
(async () => {
  Object.assign(state, await store.get('state')); $('owner').value = state.owner; $('pet').value = state.pet; $('kind').value = state.kind; changed();
  for (const s of SLOTS) { const v = await store.get('slot-' + s.id); if (v) try { await put(s.id, v.blob, v.mark); } catch (e) { console.error(e); } }
  refresh(); try { await loadDemo(DEMOS[0]); } catch (e) { console.error(e); }
})();
window.petSite = { slots, engine, receive, pack, get character() { return character; } };
}
