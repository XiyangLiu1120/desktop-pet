// 做宣传：画一对虚构的人和宠物的照片，再走一遍同样的流程做成桌宠，出海报、视频和宣传文字（选哪样做哪样），尺寸按小红书。
// 照片的指令在 draw.json（photoMe、photoPet），画面在 film.js（script、posters）。画过的留在浏览器里，换个主题再做一期不用重画。
{
const { $, el, store, decode, give, copyText, KINDS, WHY, doing, oops, series, photo, queue, end } = studio.kit;
const pick = a => a[Math.random() * a.length | 0], KEEP = 8, PHOTOS = ['photoMe', 'photoPet'], ALL = [...PHOTOS, ...KINDS], NAME = { photoMe: '人的照片', photoPet: '宠物照片', pair: '定稿', pet: '宠物动作', me: '人的动作', walk: '宠物站着', body: '去掉腿' };
const AFTER = { photoMe: KINDS, photoPet: KINDS, pair: ['pet', 'me', 'walk', 'body'], walk: ['body'] };   // 重画一张，这些也要跟着重画

/* ---------- 每次随便想一对新的人和宠物。衣服和项圈不用绿色，抠图要用 ---------- */
function person() {
  const she = Math.random() < .5, age = pick(['二十三四岁', '二十七八岁', '三十出头', '三十五六岁']), hair = she ? pick(['齐肩黑色短发', '黑色长直发', '深棕色长卷发', '低马尾', '丸子头', '齐刘海短发']) : pick(['黑色短发', '蓬松的黑色短发，有刘海', '深棕色微卷短发', '利落的寸头']);
  const look = pick(['中国', '中国', '中国', '韩国', '混血']), top = pick(['米白色毛衣', '浅蓝色毛衣', '酒红色卫衣', '灰色卫衣', '藏蓝色针织衫', '姜黄色毛衣', '浅粉色卫衣', '驼色针织衫']), glasses = pick(['，戴黑色细框眼镜', '，戴圆框眼镜', '', '']);
  return `${age}的${look}${she ? '女生' : '男生'}，${hair}${glasses}，穿${top}，${pick(['在家里的书桌旁', '在客厅沙发前', '在办公室工位旁', '在窗边'])}`;
}
const PETS = [
  ['dog', '柯基，黄白相间，胸口和四只脚是白色，额头到鼻子有一道白纹'], ['dog', '柴犬，赤色毛，脸颊、胸口和肚子是白色'], ['dog', '金毛，浅金色长毛，胸前的毛蓬松'], ['dog', '比熊，全身白色卷毛，圆圆的头'], ['dog', '棕色泰迪，全身小卷毛，胸口有一小块白色'], ['dog', '比格犬，黑棕白三色，背上是黑色，嘴和四条腿是白色'], ['dog', '小型田园犬，黄色短毛，嘴和脚尖是白色，立耳'],
  ['cat', '橘猫，橘色虎斑，胸口和四只脚是白色'], ['cat', '银灰色虎斑短毛猫，额头有 M 形花纹，绿眼睛'], ['cat', '蓝灰色英国短毛猫，脸圆，黄眼睛'], ['cat', '布偶猫，浅色长毛，耳朵和脸是灰棕色，蓝眼睛'], ['cat', '三花猫，白色底，背上和头上有橘色、黑色的斑块'], ['cat', '奶牛猫，白色底，头顶、背上和尾巴是黑色'], ['cat', '暹罗猫，奶油色身体，脸、耳朵和尾巴是深棕色，蓝眼睛'],
];
function invent(last, only) {
  const [kind, look] = pick(PETS.filter(p => only ? p[0] === only : !last || p[0] !== last.kind)), who = person();   // 猫狗轮着来
  return { id: Date.now().toString(36), kind, name: pick(['可可', '豆包', '糯米', '布丁', '团子', '年糕', '芝麻', '花卷', '汤圆', '栗子']), used: [], says: { photoMe: who, photoPet: `一只成年的${look}，戴${pick(['红色', '蓝色', '黄色', '棕色'])}细项圈` } };
}

/* ---------- 主题：字幕、动作、标题和正文。acts：先一个一起的，再四个宠物自己上班的（第一个是 type，turn 换它的说法）。标题不超过 20 个字；用做软件的人的口气，不编顾客的话 ---------- */
const THEMES = [
  { id: 'office', name: '公司不让带', color: 'YELLOW', color2: 'BLUE', acts: ['eat', 'type', 'boba', 'call', 'phone'], hook: s => [`谁说上班不能带${s}？`, '我就带来了'], sub: '换个办法，把它带到工位上', live: ['你敲键盘', '它就坐在旁边陪'], end: ['有它陪着', '上班都有盼头了'],
    title: s => `公司不让带${s}，我把它带进了电脑`, body: s => `想带${s}上班，公司不让，那就让它住进电脑里。\n\n你敲键盘，桌面上的小人也跟着敲，它就在旁边陪着。到饭点一起吃饭，坐久了还能带它遛一圈。\n\n发型、眼镜、毛色、花纹，都是照着照片画的。`, tags: s => ['上班搭子', '工位好物', s === '狗' ? '养狗日常' : '养猫日常'] },
  { id: 'miss', name: '上班最想它', color: 'BLUSH', color2: 'MINT', acts: ['roll', 'type', 'call', 'lift', 'stretch'], hook: s => ['上班八小时', `你想${s}几次？`], sub: '想它的时候，不用再翻相册', live: ['现在一低头', '就能看见它'], end: ['上班八小时', '它都陪着你'],
    title: () => '上班最想它？让它住进你的电脑', body: s => `出门上班，最舍不得的就是家里那只${s}。\n\n所以我做了这个：一张你的照片，一张它的照片，画成一对会动的小人，住在电脑桌面上。你喝奶茶，它打滚；你离开一分钟，它也趴下睡觉。\n\n抬眼就能看见它，上班没那么难熬了。`, tags: s => ['打工人日常', '治愈系', s === '狗' ? '狗狗' : '猫咪'] },
  { id: 'lazy', name: '今天不想上班', color: 'BLUE', color2: 'YELLOW', acts: ['fetch', 'type', 'phone', 'lift', 'boba'], turn: ['你接着躺', '换它去上班'], hook: s => ['今天不想上班？', `让你家${s}替你去`], sub: '它坐到电脑前，敲得比你还认真', live: ['平时你干活', '它在旁边陪着你'], end: ['有它陪着', '上班没那么难熬'],
    title: s => `不想上班？让${s}替你坐班`, body: s => `不想上班的时候，就让${s}去。\n\n这只桌宠可以陪着你干活，也可以自己坐到电脑前：你敲键盘，它的爪子跟着敲，还会打电话、举铁、偷偷摸鱼。\n\n当然，活还是得你自己干。`, tags: s => ['摸鱼', '打工人', s === '狗' ? '狗狗搞笑日常' : '猫咪搞笑日常'] },
  { id: 'late', name: '一个人加班', color: 'MINT', color2: 'BLUSH', acts: ['stroke', 'type', 'call', 'stretch', 'phone'], turn: ['你歇一会儿', '换它来加班'], hook: () => ['这么晚还在加班', '谁来陪你？'], sub: '灯都关了，桌面上还有它', live: s => ['不是同事', `是你家的${s}`], end: ['忙完这一点', '就回家抱它'],
    title: () => '一个人加班，桌面上有它陪着', body: s => `办公室只剩自己的时候，桌面上有个小家伙陪着，感觉真的不一样。\n\n它照着你家${s}的样子画，会吃饭、打滚、求摸头。你起身去接水，它就睡一会儿，你一动鼠标它就醒。\n\n忙完早点回家，真的那只还在等你。`, tags: () => ['加班', '独居生活', '治愈小物'] },
  { id: 'gift', name: '送给养宠的朋友', color: 'BLUSH', color2: 'YELLOW', acts: ['walk', 'type', 'boba', 'lift', 'lunch'], hook: s => [`养${s}的人上班`, '心都在家里'], sub: '送一个能陪 TA 上班的礼物', live: ['打开电脑', '它就陪在桌面上'], end: ['这份礼物', '天天陪着上班'],
    title: s => `送给养${s}朋友的礼物，天天能看见`, body: s => `给养${s}的朋友挑礼物，零食会吃完，玩具会咬坏。\n\n这个可以一直留着：一张 TA 的照片，一张${s}的照片，做成一对住在电脑里的小人，会一起吃饭、玩球、出门遛弯。\n\nWindows 和 Mac 都能装。`, tags: () => ['礼物推荐', '生日礼物', '小众礼物'] },
  { id: 'away', name: '离家在外', color: 'YELLOW', color2: 'MINT', acts: ['sleep', 'type', 'lunch', 'call', 'boba'], hook: s => ['离家再远', `也能天天带${s}上班`], sub: '把它带在身边，走到哪儿都行', live: ['电脑在哪儿', '它就跟到哪儿'], end: ['隔得再远', '也有它陪你上班'],
    title: () => '离家在外带不走它，就装进电脑里', body: s => `在外地上学、工作，家里的${s}带不走。\n\n那就把它装进电脑：照着照片画，花纹、毛色都留着，会走路、会打滚，还会坐好等你摸头。\n\n电脑在哪儿，它就在哪儿。`, tags: s => ['异地生活', '留学生活', s === '狗' ? '想念我的狗' : '想念我的猫'] },
];
const animal = c => c.kind === 'dog' ? '狗' : '猫', scriptOf = (t, c) => { const s = animal(c), v = f => typeof f === 'function' ? f(s) : f; return { ...t, hook: v(t.hook), live: v(t.live) }; };   // 大字就是解说要念的话，每个镜头十来个字，念得完才行
function words(t, c, alone, told) {   // alone：只有文字，没有配图；told：视频里有解说
  const s = animal(c); return { title: t.title(s), body: `${t.body(s)}\n\n想要你家那只？在评论区告诉我它叫什么。\n\n${alone ? '' : `（人和宠物的照片${told ? '、解说声音' : ''}由 AI 生成）\n\n`}${['桌宠', '宠物定制', '桌面宠物', ...t.tags(s)].map(x => '#' + x).join(' ')}` }; }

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
async function go(cast) {   // 缺的图画齐，再出视频和海报
  if (run) return; if (doing.size) return say('“做桌宠”那边还在画，等它画完。', true);
  const theme = out && !out.at ? out.theme : null, mine = run = ++turns;   // 刚写过文字，就接着用那个主题
  making++; $('promoOut').hidden = true; $('promoKey').hidden = true; draw();
  const free = () => { if (run === mine) { run = 0; on.clear(); draw(); } };   // 出片时可以点别的，别把后来的那次停掉
  try {
    const at = cur = await fetchCast(cast), { pics } = at, live = () => cur === at, mark = (k, yes) => { on[yes ? 'add' : 'delete'](k); draw(); }, save = (k, blob) => { store.set(key(cast, k), blob); draw(); };
    if (!full(pics)) {
      if (!studio.kit.auto) throw oops('off'); say(studio.kit.way === 'gem' ? '正在画，一张一张来，大约七分钟，别关这个页面。' : '正在画，大约三四分钟，别关这个页面。'); const five = series(pics, () => pics.photoMe.c, () => [pics.photoPet.c], live, mark, save);
      const two = await Promise.allSettled(PHOTOS.map(async k => { if (pics[k]) return; mark(k, true); try { pics[k] = await photo(k, cast.says[k], live); save(k, pics[k].blob); } finally { mark(k, false); } })), bad = two.find(r => r.status === 'rejected'); if (bad) throw bad.reason;
      await five.pair(); await five.rest(); if (assemble(at).poses.walk.plain && !cast.again) { cast.again = 1; keep(); const old = pics.body; await drop('body', pics, cast); try { await five.one('body', five.ref('walk')); } catch { pics.body = old; save('body', old.blob); } }
      end();
    }
    free(); if (!want.size) return say('画好了。选一下要做什么，再点一下这一对的图。'); await make(at, theme || next(cast), want);
  } catch (e) {
    if (!e.code) console.error(e); $('promoKey').hidden = e.code !== 'invite';
    say(e.code === 'invite' ? WHY.invite : e.code === 'off' ? '画图接口现在连不上，等一会儿刷新页面再试。' : `${e.code === 'refused' ? 'Gemini 没有画这张。' : WHY[e.code] || '出了点问题。'}再点一次“接着画”，画好的不重画。`, true);
  } finally { free(); }
}
function assemble({ cast, pics }) { return Sheets.build(Object.fromEntries(KINDS.map(k => [k, pics[k].got])), { kind: cast.kind, pet: cast.name, owner: '主人' }); }
function next(cast) { const age = t => { const i = [...casts, written].flatMap(c => c.used).filter(u => u.id === t.id).map(u => u.at); return Math.max(0, ...i) + (cast.used.some(u => u.id === t.id) ? 1e15 : 0); }; return THEMES.slice().sort((a, b) => age(a) - age(b))[0]; }   // 最久没用过的，这一对用过的排后面

/* ---------- 解说：Gemini 接口念的中文，念过的留在浏览器里，同一段不再花钱 ---------- */
const VOICES = [['Sulafat', '温暖女声'], ['Leda', '年轻女声'], ['Achird', '亲切男声'], ['', '不要解说']]; let voice = 'Sulafat'; try { voice = VOICES.some(v => v[0] === localStorage.getItem('pet-voice')) ? localStorage.getItem('pet-voice') : voice; } catch { /* 用默认的 */ }
async function speech(o) {   // 切不出一句一句的，算念坏了，再念一次
  const lines = Film.lines(o.script), text = lines.join('\n'), at = `say-${voice}-${o.theme.id}-${o.cast.kind}`, old = await store.get(at); if (old?.text === text && !o.reread) return old.blob; if (!studio.kit.canSpeak) throw oops('off');
  let err; for (let i = 0; i < 3; i++) try { const blob = await studio.kit.speak(lines, voice); await Film.narrate(blob, o.script); store.set(at, { text, blob }); return blob; } catch (e) { err = e.code ? e : oops('voice'); if (i > 1 || !['voice', 'busy', 'net', 'gemini', 'refused'].includes(err.code)) break; if (err.code !== 'voice') await new Promise(r => setTimeout(r, 4000 * (i + 1))); }
  throw err;
}
function tellIn(o, v, reread) { voice = v; try { localStorage.setItem('pet-voice', v); } catch { /* 这次能用就行 */ } o.turn++; o.reread = reread; o.sorry = ''; o.video = null; o.film.replaceChildren('正在换解说……'); $('promoKey').hidden = true; lay(o); draw(); work(o); }

/* ---------- 出海报、视频和文字：只做选中的，同一期以后还能补做别的 ---------- */
const PARTS = { posters: '海报', video: '视频', words: '宣传文字' }, IDS = Object.keys(PARTS), want = new Set(), names = set => IDS.filter(k => set.has(k)).map(k => PARTS[k]).join('、');   // want：上面选中的
let written = { kind: 'cat', used: [] };   // 只写文字时不需要画过的人和宠物，只记写过哪些主题
const press = (b, yes) => { b.setAttribute('aria-pressed', yes); return b; }, plain = (text, f) => { const b = el('button', { type: 'button', textContent: text }); b.onclick = () => f(b); return b; };
function make(at, theme, parts) {   // at 为空：只写文字
  making++; const cast = at ? at.cast : written; cast.used = [...cast.used.filter(u => u.id !== theme.id), { id: theme.id, at: Date.now() }]; at ? keep() : store.set('written', written);
  out = { at, cast, theme, want: new Set(parts), script: scriptOf(theme, cast), turn: 0, told: false, posters: null, video: null, busy: false, note: el('p', { className: 'say' }), film: el('div', { className: 'film' }, '视频做好会出现在这里'), shelf: el('div', { className: 'posters' }), all: el('button', { type: 'button', className: 'main big', textContent: '下载' }) };
  out.all.onclick = () => download(out); say(''); lay(out); return work(out);
}
function lay(o) {
  const { at, cast, theme } = o, has = k => o.want.has(k), text = words(theme, cast, !at, has('video') && !!voice), left = IDS.filter(k => !has(k));
  const row = el('div', { className: 'row themes' }, ...THEMES.map(t => press(plain(t.name, () => make(at, t, o.want.size ? o.want : want)), t === theme)));
  const kind = at ? [] : [el('div', { className: 'row themes' }, ...[['dog', '写狗'], ['cat', '写猫']].map(([k, n]) => press(plain(n, () => { written.kind = k; make(null, theme, o.want); }), k === cast.kind)))];
  const told = has('video') ? [el('div', { className: 'row themes' }, el('span', { textContent: '解说声音：' }), ...VOICES.map(([v, n]) => press(plain(n, () => { if (v !== voice || !o.told && v) tellIn(o, v); }), v === voice)), ...(voice ? [plain('重读一遍', () => tellIn(o, voice, true))] : [])),
    el('p', { className: 'hint', textContent: '解说每念一次大约 0.01 美元，同一段念过就不再花钱。换声音不用重画。' })] : [];
  const copy = has('words') ? [el('div', { className: 'copy' }, el('h3', { textContent: text.title }), el('p', { textContent: text.body }), el('div', { className: 'row' }, plain('复制标题', b => copyText(b, text.title)), plain('复制正文', b => copyText(b, text.body))))] : [];
  const extra = !at ? [el('p', { className: 'hint', textContent: '想给这段文字配图或视频：在上面选“海报”或“视频”，会用同一个主题来做。' })]
    : [...(left.length ? [el('div', { className: 'row again' }, el('span', { textContent: '这一期还可以补做，不用重画：' }), ...left.map(k => plain('做' + PARTS[k], () => { o.want.add(k); lay(o); work(o); })))] : []), ...(has('posters') || has('video') ? [el('p', { className: 'hint', textContent: '发布时，在“高级选项 → 内容类型声明”里选“笔记含 AI 合成内容”。不选可能会被限流。' })] : [])];
  o.all.hidden = !has('posters') && !has('video');
  $('promoOut').replaceChildren(el('h2', { textContent: `这一期：${theme.name}` }), el('p', { textContent: at ? `换个主题，${names(o.want)}马上重做，不用重画：` : '换个主题，或者换一种宠物，不花钱：' }), row, ...kind, ...told, o.note,
    ...(has('video') || copy.length ? [el('div', { className: 'issue' + (has('video') && copy.length ? '' : ' single') }, ...(has('video') ? [o.film] : []), ...copy)] : []), ...(has('posters') ? [o.shelf] : []), o.all, ...extra); $('promoOut').hidden = false;
}
async function work(o) {   // 缺哪样做哪样，做的时候又点了别的，接着做
  if (o.busy) return; o.busy = true; const mine = making, live = () => mine === making, tell = t => { if (live()) o.note.textContent = t; }, link = blob => URL.createObjectURL(blob);
  try {
    for (let k; k = ['posters', 'video'].find(x => o.want.has(x) && !o[x]);) {
      o.all.disabled = true; tell(`正在做${PARTS[k]}……`); await new Promise(r => setTimeout(r, 30)); if (!live()) return;
      try {
        if (!o.c) { o.c = assemble(o.at); o.c.photos = { me: o.at.pics.photoMe.c, pet: o.at.pics.photoPet.c }; } const script = o.script, turn = o.turn, report = p => tell(`正在做${PARTS[k]} ${Math.round(p * 100)}%`);
        if (k === 'video') {
          script.voice = null; if (voice) { tell('正在配解说……'); try { script.voice = await speech(o); } catch (e) { if (!live()) return; if (turn === o.turn) { console.warn(e); if (e.code === 'invite') { o.key = true; $('promoKey').hidden = false; } o.sorry = `但解说没配上：${e.code === 'invite' ? '要先在上面填一次暗号。' : e.code === 'off' ? '接口现在连不上。' : e.code === 'voice' ? '念出来的长短不对。' : { busy: '接口现在忙。', refused: '这次没念出来。', 'day-full': '今天念的次数到上限了。' }[e.code] || WHY[e.code] || '接口出了点问题。'}这条先只有音乐，点一下声音可以再试。`; } } }
          if (!live()) return; if (turn !== o.turn) continue; o.reread = false; script.spoken = !!script.voice;
        }
        const made = await queue(() => { if (!live()) throw oops('stopped'); return k === 'posters' ? Film.posters(o.c, script, report) : Film.video(o.c, 'both', report, () => !live(), script); }); if (!live()) return; if (k === 'video') { if (turn !== o.turn) continue; o.told = script.spoken; } o[k] = made;
        if (k === 'posters') o.shelf.replaceChildren(...made.map((b, i) => el('img', { src: link(b), alt: `海报 ${i + 1}` }))); else o.film.replaceChildren(el('video', { src: link(made), controls: true, playsInline: true }));
      } catch (e) {   // 没做成的放回“补做”里
        if (!live() || e.code === 'stopped') return; console.error(e); o.want.delete(k); o.sorry = e.code === 'browser' ? '这个浏览器做不了视频，请用新版 Chrome 或 Edge 打开。' : `${PARTS[k]}没做成，请再点一次。`; lay(o);
      }
    }
    const done = o.want.size ? `${names(o.want)}做好了${o.sorry ? '，' : '。'}` : ''; tell(done + (o.sorry || '')); o.sorry = ''; o.all.disabled = !o.posters && !o.video; if (!o.posters && !o.video) o.all.hidden = true;
  } finally { o.busy = false; }
}
async function download(o) {
  const name = `小红书_${new Date().toLocaleDateString('sv')}_${o.theme.name}`, text = words(o.theme, o.cast, false, o.told); if (o.want.size === 1 && o.video) return give(o.video, name + '.mp4');
  o.all.disabled = true; try { give(await Zip([...(o.video ? [{ name: '视频.mp4', blob: o.video }] : []), ...(o.posters || []).map((blob, i) => ({ name: `海报${i + 1}.png`, blob })), ...(o.want.has('words') ? [{ name: '配文.txt', blob: new Blob(['\ufeff', text.title, '\n\n', text.body]) }] : [])]), name + '.zip'); } finally { o.all.disabled = false; }
}

/* ---------- 画面 ---------- */
function draw() {
  const part = cur && !full(cur.pics) ? cur.cast : casts.find(c => !c.done), b = $('promoNew'); for (const c of casts) if (cur?.cast === c && full(cur.pics) && !c.done) { c.done = 1; keep(); } else if (cur?.cast === c && !full(cur.pics) && c.done) { delete c.done; keep(); }
  const only = want.size === 1 && want.has('words'); b.disabled = !!run || !want.size; b.textContent = run ? '正在画……' : !want.size ? '先选要做什么' : only ? '写宣传文字' : part && !part.done ? '接着画' : `画一对新的，做${names(want)}`; b.only = only; b.cast = part && !part.done ? part : null; $('tabMake').disabled = !!run;
  $('promoCost').textContent = only ? '只写文字，不画图，不花钱。' : (studio.kit.way === 'gem' ? '画图用的是“程序操作我的 Gemini”，不另外花钱。' : '画一对大约 0.24 美元，画坏重画会多一些。') + (want.has('video') && voice ? '视频的解说用接口，每条大约 0.01 美元。' : '');
  const list = casts.filter(c => c.done && c.thumb); $('castBox').hidden = !list.length;
  $('casts').replaceChildren(...list.map(c => { const use = el('button', { type: 'button', className: 'cast', disabled: !!run }, el('img', { src: c.thumb, alt: `用这一对再做一期` })), x = el('button', { type: 'button', className: 'x', textContent: '×', disabled: !!run }); use.onclick = () => { if (want.size) return go(c); $('wants').scrollIntoView({ behavior: 'smooth', block: 'center' }); say('先在上面选要做什么。', true); }; x.setAttribute('aria-label', '删掉这一对'); x.onclick = () => { if (x.dataset.sure) return remove(c); x.dataset.sure = 1; x.textContent = '删掉？'; setTimeout(() => { delete x.dataset.sure; x.textContent = '×'; }, 4000); }; return el('div', { className: 'castcard' }, use, x); }));
  const box = $('promoSlots'); box.hidden = !cur; if (!cur) return;
  box.replaceChildren(...ALL.map(k => { const p = cur.pics[k], s = el('div', { className: 'slot' + (p ? ' has' : '') + (on.has(k) ? ' doing' : '') }); if (p) { p.small ||= small(p); const r = el('button', { type: 'button', textContent: '重画', disabled: !!run }); r.onclick = async () => { const { cast, pics } = cur; for (const x of [k, ...(AFTER[k] || [])]) await drop(x, pics, cast); delete cast.again; go(cast); }; s.append(el('img', { src: p.small, alt: NAME[k] }), el('b', { textContent: NAME[k] }), r); } else s.append(el('b', { textContent: NAME[k] })); return s; }));
  if (full(cur.pics)) { const c = cur.cast, from = cur.pics.pair; if (c.mark !== from.blob.size) { c.mark = from.blob.size; c.thumb = from.small; keep(); draw(); } }
}
for (const i of document.querySelectorAll('#wants input')) { i.checked = false; i.onchange = () => { want[i.checked ? 'add' : 'delete'](i.value); if (!run) say(''); draw(); }; }
$('promoNew').onclick = async () => { if ($('promoNew').only) { if (written.used.length) written.kind = written.kind === 'dog' ? 'cat' : 'dog'; return make(null, next(written), want); }
  let cast = $('promoNew').cast; if (!cast) { if (!studio.kit.auto) return say('画图接口现在连不上，等一会儿刷新页面再试。', true); cast = invent(casts[0], out && !out.at && out.cast.kind); casts.unshift(cast); while (casts.length > KEEP) await remove(casts.at(-1)); keep(); } go(cast); };
$('promoKey').onsubmit = e => { e.preventDefault(); const v = $('promoInvite').value.trim(); if (!v) return; studio.kit.code(v); $('promoInvite').value = ''; if (out?.key) { out.key = false; return tellIn(out, voice); } if (cur) go(cur.cast); };
const tab = promo => { $('promo').hidden = !promo; $('make').classList.toggle('away', promo); $('privacy').hidden = promo; $('tabPromo').setAttribute('aria-pressed', promo); $('tabMake').setAttribute('aria-pressed', !promo); if (promo) draw(); };
$('tabMake').onclick = () => tab(false); $('tabPromo').onclick = () => tab(true);
Promise.all([store.get('casts'), store.get('written')]).then(([v, w]) => { casts = v || []; if (w) written = w; draw(); });
window.promo = { THEMES, scriptOf, words, get out() { return out; } };
}
