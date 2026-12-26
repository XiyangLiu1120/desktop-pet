// 做宣传：画一对虚构的人和宠物的照片，再走一遍同样的流程做成桌宠，出一条视频、6 张海报和配文，尺寸按小红书。
// 照片的指令在 draw.json（photoMe、photoPet），画面在 film.js（script、posters）。画过的留在浏览器里，换个主题再做一期不用重画。
{
const { $, el, store, decode, give, copyText, KINDS, WHY, doing, oops, series, photo, queue, end } = studio.kit;
const pick = a => a[Math.random() * a.length | 0], KEEP = 8, PHOTOS = ['photoMe', 'photoPet'], ALL = [...PHOTOS, ...KINDS], NAME = { photoMe: '人的照片', photoPet: '宠物照片', pair: '定稿', pet: '宠物动作', me: '人的动作', walk: '宠物站着', body: '去掉腿' };
const AFTER = { photoMe: KINDS, photoPet: KINDS, pair: ['pet', 'me', 'walk', 'body'], walk: ['body'] };   // 重画一张，这些也要跟着重画

/* ---------- 每次随便想一对新的人和宠物。衣服和项圈不用绿色，抠图要用 ---------- */
function person() {
  const she = Math.random() < .5, age = pick(['二十三四', '二十七八', '三十出头', '三十五六']), hair = she ? pick(['齐肩黑色短发', '黑色长直发', '深棕色长卷发', '低马尾', '丸子头', '齐刘海短发']) : pick(['黑色短发', '蓬松的黑色短发，有刘海', '深棕色微卷短发', '利落的寸头']);
  const look = pick(['中国', '中国', '中国', '韩国', '混血']), top = pick(['米白色毛衣', '浅蓝色毛衣', '酒红色卫衣', '灰色卫衣', '藏蓝色针织衫', '姜黄色毛衣', '浅粉色卫衣', '驼色针织衫']), glasses = pick(['，戴黑色细框眼镜', '，戴圆框眼镜', '', '']);
  return `${age}岁的${look}${she ? '女生' : '男生'}，${hair}${glasses}，穿${top}，${pick(['在家里的书桌旁', '在客厅沙发前', '在办公室工位旁', '在窗边'])}`;
}
const PETS = [
  ['dog', '柯基，黄白相间，胸口和四只脚是白色，额头到鼻子有一道白纹'], ['dog', '柴犬，赤色毛，脸颊、胸口和肚子是白色'], ['dog', '金毛，浅金色长毛，胸前的毛蓬松'], ['dog', '比熊，全身白色卷毛，圆圆的头'], ['dog', '棕色泰迪，全身小卷毛，胸口有一小块白色'], ['dog', '比格犬，黑棕白三色，背上是黑色，嘴和四条腿是白色'], ['dog', '小型田园犬，黄色短毛，嘴和脚尖是白色，立耳'],
  ['cat', '橘猫，橘色虎斑，胸口和四只脚是白色'], ['cat', '银灰色虎斑短毛猫，额头有 M 形花纹，绿眼睛'], ['cat', '蓝灰色英国短毛猫，脸圆，黄眼睛'], ['cat', '布偶猫，浅色长毛，耳朵和脸是灰棕色，蓝眼睛'], ['cat', '三花猫，白色底，背上和头上有橘色、黑色的斑块'], ['cat', '奶牛猫，白色底，头顶、背上和尾巴是黑色'], ['cat', '暹罗猫，奶油色身体，脸、耳朵和尾巴是深棕色，蓝眼睛'],
];
function invent(last) {
  const [kind, look] = pick(PETS.filter(p => !last || p[0] !== last.kind)), who = person();   // 猫狗轮着来
  return { id: Date.now().toString(36), kind, name: pick(['可可', '豆包', '糯米', '布丁', '团子', '年糕', '芝麻', '花卷', '汤圆', '栗子']), used: [], says: { photoMe: who, photoPet: `一只成年的${look}，戴${pick(['红色', '蓝色', '黄色', '棕色'])}细项圈` } };
}

/* ---------- 主题：字幕、动作、标题和正文。标题不超过 20 个字；用做软件的人的口气，不编顾客的话 ---------- */
const THEMES = [
  { id: 'office', name: '公司不让带', color: 'YELLOW', color2: 'BLUE', acts: ['eat', 'fetch', 'walk', 'swap'], hook: s => [`公司不让带${s}`, `那就带进电脑`], sub: '两张照片，就能把你们做成桌宠', live: ['它住进电脑', '陪着你上班'], end: ['工位再小', '也有它陪着'],
    title: s => `公司不让带${s}，我把它带进了电脑`, body: s => `想带${s}上班，公司不让，那就让它住进电脑里。\n\n你敲键盘，桌面上的小人也跟着敲，它就在旁边陪着。到饭点一起吃饭，坐久了还能带它遛一圈。\n\n发型、眼镜、毛色、花纹，都是照着照片画的。`, tags: s => ['上班搭子', '工位好物', s === '狗' ? '养狗日常' : '养猫日常'] },
  { id: 'miss', name: '上班最想它', color: 'BLUSH', color2: 'MINT', acts: ['boba', 'stroke', 'eat', 'sleep'], hook: () => ['上班的时候', '是不是最想它？'], sub: '把照片里的你们，做成桌宠', live: ['想它了', '低头就能看见'], end: ['八小时', '它都陪着你'],
    title: () => '上班最想它？让它住进你的电脑', body: s => `出门上班，最舍不得的就是家里那只${s}。\n\n所以我做了这个：一张你的照片，一张它的照片，画成一对会动的小人，住在电脑桌面上。你喝奶茶，它打滚；你离开一分钟，它也趴下睡觉。\n\n抬眼就能看见它，上班没那么难熬了。`, tags: s => ['打工人日常', '治愈系', s === '狗' ? '狗狗' : '猫咪'] },
  { id: 'lazy', name: '今天不想上班', color: 'BLUE', color2: 'YELLOW', acts: ['solo', 'lift', 'boba', 'sleep'], hook: s => ['今天不想上班', `能让${s}替我吗`], sub: '能。先把你们做成桌宠', live: ['平时你干活', '它在旁边陪着'], end: ['想歇一歇', '就换它来'],
    title: s => `不想上班？让${s}替你坐班`, body: s => `不想上班的时候，就让${s}去。\n\n这只桌宠可以陪着你干活，也可以自己坐到电脑前：你敲键盘，它的爪子跟着敲，还会打电话、举铁、偷偷摸鱼。\n\n当然，活还是得你自己干。`, tags: s => ['摸鱼', '打工人', s === '狗' ? '狗狗搞笑日常' : '猫咪搞笑日常'] },
  { id: 'late', name: '一个人加班', color: 'MINT', color2: 'BLUSH', acts: ['boba', 'eat', 'stroke', 'sleep'], hook: () => ['一个人加班', '有它就不孤单'], sub: '把你和它，一起放进电脑', live: ['办公室没人了', '它还在旁边'], end: ['忙完了', '早点回家抱它'],
    title: () => '一个人加班，桌面上有它陪着', body: s => `办公室只剩自己的时候，桌面上有个小家伙陪着，感觉真的不一样。\n\n它照着你家${s}的样子画，会吃饭、打滚、求摸头。你起身去接水，它就睡一会儿，你一动鼠标它就醒。\n\n忙完早点回家，真的那只还在等你。`, tags: () => ['加班', '独居生活', '治愈小物'] },
  { id: 'gift', name: '送给养宠的朋友', color: 'BLUSH', color2: 'YELLOW', acts: ['fetch', 'walk', 'eat', 'swap'], hook: s => ['朋友养了' + s, '送这个准没错'], sub: '把 TA 和它，做成一对桌宠', live: ['打开电脑', '他们就在桌面上'], end: ['这份礼物', '天天都能看见'],
    title: s => `送给养${s}朋友的礼物，天天能看见`, body: s => `给养${s}的朋友挑礼物，零食会吃完，玩具会咬坏。\n\n这个可以一直留着：一张 TA 的照片，一张${s}的照片，做成一对住在电脑里的小人，会一起吃饭、玩球、出门遛弯。\n\nWindows 和 Mac 都能装。`, tags: () => ['礼物推荐', '生日礼物', '小众礼物'] },
  { id: 'away', name: '离家在外', color: 'YELLOW', color2: 'MINT', acts: ['stroke', 'boba', 'fetch', 'sleep'], hook: () => ['离家在外', '带不走它怎么办'], sub: '用两张照片，把它带在身边', live: ['电脑在哪儿', '它就在哪儿'], end: ['隔得再远', '也能天天见面'],
    title: () => '离家在外带不走它，就装进电脑里', body: s => `在外地上学、工作，家里的${s}带不走。\n\n那就把它装进电脑：照着照片画，花纹、毛色都留着，会走路、会打滚，还会坐好等你摸头。\n\n电脑在哪儿，它就在哪儿。`, tags: s => ['异地生活', '留学生活', s === '狗' ? '想念我的狗' : '想念我的猫'] },
];
const animal = c => c.kind === 'dog' ? '狗' : '猫', scriptOf = (t, c) => ({ ...t, hook: t.hook(animal(c)) });
function words(t, c) { const s = animal(c); return { title: t.title(s), body: `${t.body(s)}\n\n想要你家那只？在评论区告诉我它叫什么。\n\n（图里的人和宠物照片由 AI 生成）\n\n${['桌宠', '宠物定制', '桌面宠物', ...t.tags(s)].map(x => '#' + x).join(' ')}` }; }

/* ---------- 画图 ---------- */
let casts = [], cur = null, run = 0, turns = 0, out = null, making = 0; const on = new Set();   // cur = { cast, pics }
const say = (text, bad) => { $('promoSay').textContent = text; $('promoSay').classList.toggle('bad', !!bad); }, key = (c, k) => `cast-${c.id}-${k}`, keep = () => store.set('casts', casts), full = pics => ALL.every(k => pics[k]);
const small = p => { const s = p.c || p.got.c, w = s.naturalWidth || s.width, h = s.naturalHeight || s.height, c = el('canvas', { width: 320, height: Math.round(320 * h / w) }); c.getContext('2d').drawImage(s, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8); };
async function fetchCast(cast) {
  if (cur?.cast === cast) return cur; const pics = {};
  for (const k of ALL) { const blob = await store.get(key(cast, k)); if (blob) try { const c = await decode(blob); pics[k] = PHOTOS.includes(k) ? { blob, c } : { blob, got: Sheets.classify(c) }; } catch (e) { console.warn(e); } }
  return { cast, pics };
}
async function remove(cast) { casts = casts.filter(c => c !== cast); await keep(); for (const k of ALL) await store.drop(key(cast, k)); if (cur?.cast === cast) { cur = null; making++; $('promoOut').hidden = true; say(''); } draw(); }
const drop = async (k, pics, cast) => { delete pics[k]; await store.drop(key(cast, k)); };
async function go(cast, theme) {   // 缺的图画齐，再出视频和海报
  if (run) return; if (doing.size) return say('“做桌宠”那边还在画，等它画完。', true);
  const mine = run = ++turns; making++; $('promoOut').hidden = true; $('promoKey').hidden = true; draw();
  const free = () => { if (run === mine) { run = 0; on.clear(); draw(); } };   // 出片时可以点别的，别把后来的那次停掉
  try {
    const at = cur = await fetchCast(cast), { pics } = at, live = () => cur === at, mark = (k, yes) => { on[yes ? 'add' : 'delete'](k); draw(); }, save = (k, blob) => { store.set(key(cast, k), blob); draw(); };
    if (!full(pics)) {
      if (!studio.kit.auto) throw oops('off'); say(studio.kit.way === 'gem' ? '正在画，一张一张来，大约七分钟，别关这个页面。' : '正在画，大约三四分钟，别关这个页面。'); const five = series(pics, () => pics.photoMe.c, () => [pics.photoPet.c], live, mark, save);
      const two = await Promise.allSettled(PHOTOS.map(async k => { if (pics[k]) return; mark(k, true); try { pics[k] = await photo(k, cast.says[k], live); save(k, pics[k].blob); } finally { mark(k, false); } })), bad = two.find(r => r.status === 'rejected'); if (bad) throw bad.reason;
      await five.pair(); await five.rest(); if (assemble(at).poses.walk.plain && !cast.again) { cast.again = 1; keep(); const old = pics.body; await drop('body', pics, cast); try { await five.one('body', five.ref('walk')); } catch { pics.body = old; save('body', old.blob); } }
      end();
    }
    free(); await make(at, theme || next(cast));
  } catch (e) {
    if (!e.code) console.error(e); $('promoKey').hidden = e.code !== 'invite';
    say(e.code === 'invite' ? WHY.invite : e.code === 'off' ? '画图接口现在连不上，等一会儿刷新页面再试。' : `${e.code === 'refused' ? 'Gemini 没有画这张。' : WHY[e.code] || '出了点问题。'}再点一次“接着画”，画好的不重画。`, true);
  } finally { free(); }
}
function assemble({ cast, pics }) { return Sheets.build(Object.fromEntries(KINDS.map(k => [k, pics[k].got])), { kind: cast.kind, pet: cast.name, owner: '主人' }); }
function next(cast) { const age = t => { const i = casts.flatMap(c => c.used).filter(u => u.id === t.id).map(u => u.at); return Math.max(0, ...i) + (cast.used.some(u => u.id === t.id) ? 1e15 : 0); }; return THEMES.slice().sort((a, b) => age(a) - age(b))[0]; }   // 最久没用过的，这一对用过的排后面

/* ---------- 出视频、海报和配文 ---------- */
async function make(at, theme) {
  const mine = ++making, live = () => mine === making, { cast, pics } = at, box = $('promoOut'), text = words(theme, cast), script = scriptOf(theme, cast), note = el('p', { className: 'say' }), shelf = el('div', { className: 'posters' }), film = el('div', { className: 'film' }, '视频做好会出现在这里');
  cast.used = [...cast.used.filter(u => u.id !== theme.id), { id: theme.id, at: Date.now() }]; keep(); out = { posters: [], video: null };
  const all = el('button', { type: 'button', className: 'main big', textContent: '全部下载', disabled: true }), day = new Date().toLocaleDateString('sv'), file = `${day}_${theme.name}`; all.onclick = async () => { all.disabled = true; try { give(await Zip([...(out.video ? [{ name: '视频.mp4', blob: out.video }] : []), ...out.posters.map((blob, i) => ({ name: `海报${i + 1}.png`, blob })), { name: '配文.txt', blob: new Blob(['\ufeff', text.title, '\n\n', text.body]) }]), `小红书_${file}.zip`); } finally { all.disabled = false; } };
  const copy = (what, v) => { const b = el('button', { type: 'button', textContent: '复制' + what }); b.onclick = () => copyText(b, v); return b; };
  const choose = el('div', { className: 'row themes' }, ...THEMES.map(t => { const b = el('button', { type: 'button', textContent: t.name }); b.setAttribute('aria-pressed', t === theme); b.onclick = () => make(at, t); return b; }));
  box.replaceChildren(el('h2', { textContent: `这一期：${theme.name}` }), el('p', { textContent: '换个主题，马上重做一期，不花钱：' }), choose, note, el('div', { className: 'issue' }, film, el('div', { className: 'copy' }, el('h3', { textContent: text.title }), el('p', { textContent: text.body }), el('div', { className: 'row' }, copy('标题', text.title), copy('正文', text.body)))), shelf, all,
    el('p', { className: 'hint', textContent: '发布时，在“高级选项 → 内容类型声明”里选“笔记含 AI 合成内容”。不选可能会被限流。' })); box.hidden = false; say('');
  const tell = t => { if (live()) note.textContent = t; }, link = blob => URL.createObjectURL(blob);
  try {
    tell('正在做海报……'); await new Promise(r => setTimeout(r, 30)); const c = assemble(at); c.photos = { me: pics.photoMe.c, pet: pics.photoPet.c };
    const posters = await queue(() => { if (!live()) throw oops('stopped'); return Film.posters(c, script, p => tell(`正在做海报 ${Math.round(p * 100)}%`)); }); if (!live()) return;
    out.posters = posters; shelf.replaceChildren(...posters.map((b, i) => el('img', { src: link(b), alt: `海报 ${i + 1}` })));
    const video = await queue(() => Film.video(c, 'both', p => tell(`正在做视频 ${Math.round(p * 100)}%`), () => !live(), script)); if (!live()) return;
    out.video = video; film.replaceChildren(el('video', { src: link(video), controls: true, playsInline: true })); tell('做好了：1 条视频，6 张海报，配文也写好了。'); all.disabled = false;
  } catch (e) { if (!live() || e.code === 'stopped') return; console.error(e); tell(e.code === 'browser' ? '海报做好了。这个浏览器做不了视频，请用新版 Chrome 或 Edge 打开。' : '没做成，请再点一次上面的主题。'); all.disabled = !out.posters.length; if (!out.video) film.textContent = '视频没有做出来'; }
}

/* ---------- 画面 ---------- */
function draw() {
  const part = cur && !full(cur.pics) ? cur.cast : casts.find(c => !c.done), b = $('promoNew'); for (const c of casts) if (cur?.cast === c && full(cur.pics) && !c.done) { c.done = 1; keep(); } else if (cur?.cast === c && !full(cur.pics) && c.done) { delete c.done; keep(); }
  b.disabled = !!run; b.textContent = run ? '正在画……' : part && !part.done ? '接着画' : '画一对新的，做一期'; b.cast = part && !part.done ? part : null; $('tabMake').disabled = !!run;
  $('promoCost').textContent = studio.kit.way === 'gem' ? '用的是“程序操作我的 Gemini”，不另外花钱。' : '画一对大约 0.24 美元，画坏重画会多一些。';
  const list = casts.filter(c => c.done && c.thumb); $('castBox').hidden = !list.length;
  $('casts').replaceChildren(...list.map(c => { const use = el('button', { type: 'button', className: 'cast', disabled: !!run }, el('img', { src: c.thumb, alt: `用这一对再做一期` })), x = el('button', { type: 'button', className: 'x', textContent: '×', disabled: !!run }); use.onclick = () => go(c); x.setAttribute('aria-label', '删掉这一对'); x.onclick = () => { if (x.dataset.sure) return remove(c); x.dataset.sure = 1; x.textContent = '删掉？'; setTimeout(() => { delete x.dataset.sure; x.textContent = '×'; }, 4000); }; return el('div', { className: 'castcard' }, use, x); }));
  const box = $('promoSlots'); box.hidden = !cur; if (!cur) return;
  box.replaceChildren(...ALL.map(k => { const p = cur.pics[k], s = el('div', { className: 'slot' + (p ? ' has' : '') + (on.has(k) ? ' doing' : '') }); if (p) { p.small ||= small(p); const r = el('button', { type: 'button', textContent: '重画', disabled: !!run }); r.onclick = async () => { const { cast, pics } = cur; for (const x of [k, ...(AFTER[k] || [])]) await drop(x, pics, cast); delete cast.again; go(cast); }; s.append(el('img', { src: p.small, alt: NAME[k] }), el('b', { textContent: NAME[k] }), r); } else s.append(el('b', { textContent: NAME[k] })); return s; }));
  if (full(cur.pics)) { const c = cur.cast, from = cur.pics.pair; if (c.mark !== from.blob.size) { c.mark = from.blob.size; c.thumb = from.small; keep(); draw(); } }
}
$('promoNew').onclick = async () => { let cast = $('promoNew').cast; if (!cast) { if (!studio.kit.auto) return say('画图接口现在连不上，等一会儿刷新页面再试。', true); cast = invent(casts[0]); casts.unshift(cast); while (casts.length > KEEP) await remove(casts.at(-1)); keep(); } go(cast); };
$('promoKey').onsubmit = e => { e.preventDefault(); const v = $('promoInvite').value.trim(); if (!v) return; studio.kit.code(v); $('promoInvite').value = ''; if (cur) go(cur.cast); };
const tab = promo => { $('promo').hidden = !promo; $('make').classList.toggle('away', promo); $('privacy').hidden = promo; $('tabPromo').setAttribute('aria-pressed', promo); $('tabMake').setAttribute('aria-pressed', !promo); if (promo) draw(); };
$('tabMake').onclick = () => tab(false); $('tabPromo').onclick = () => tab(true);
store.get('casts').then(v => { casts = v || []; draw(); });
window.promo = { THEMES, scriptOf, words };
}
