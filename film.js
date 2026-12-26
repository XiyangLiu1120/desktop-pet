// 给别人看的海报和视频：用做好的角色一帧一帧画出来，全部在浏览器里完成，不上传。
// 视频 1080×1920、30 帧、24 秒，音乐是自己合成的（lib/music.mp3）；海报 1080×1440。
const Film = (() => {
  const INK = '#3b2016', FPS = 30, BEAT = 15, { min, max, sin, cos, abs, PI, round } = Math;
  const BLUE = ['#7cc4ea', '#55a9d6'], PINK = ['#f7b7a3', '#ea9a84'], RED = ['#ff7d5c', '#e9603f'], YELLOW = ['#ffc62e', '#f0a81c'], BLUSH = ['#ffd9cf', '#f5b5a5'], MINT = ['#98d2bf', '#7dbfaa'], NIGHT = ['#28335c', '#1c2445'], SKY = ['#bfe3f2', '#b9d59f'];
  const clamp = v => max(0, min(1, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, out = v => 1 - (1 - clamp(v)) ** 3, back = v => { v = clamp(v) - 1; return 1 + 2.4 * v ** 3 + 1.4 * v * v; }, mix = (a, b, t) => a + (b - a) * t;
  let E, x, W, H, T = 0, night = false, C;
  const ink = () => night ? '#fff3df' : INK, name = () => C.pet && C.pet !== '宠物' ? C.pet : { dog: '狗狗', cat: '猫猫' }[C.kind] || '它', species = () => ({ dog: '狗', cat: '猫' }[C.kind] || '宠物');

  /* ---------- 画东西的小工具 ---------- */
  function box(X, Y, w, h, r, c, line) { x.beginPath(); x.roundRect(X, Y, w, h, r); x.fillStyle = c; x.fill(); if (line) { x.lineWidth = line; x.strokeStyle = INK; x.stroke(); } }
  function ground([a, b], y) { x.fillStyle = a; x.fillRect(0, 0, W, H); x.fillStyle = b; x.fillRect(0, y, W, H - y); }
  function layer(u0, u1, s, X, Y, cv = E.cv) { const k = cv.width / 810; x.drawImage(cv, u0 * k, 0, (u1 - u0) * k, cv.height, X, Y, (u1 - u0) * s, 460 * s); }
  const font = z => x.font = `${z}px PetFont,"PingFang SC","Microsoft YaHei",sans-serif`;
  function fit(t, z, wide) { font(z); const w = x.measureText(t).width; if (w > wide) font(z = Math.floor(z * wide / w)); return z; }
  function title(lines, f, z = 132, top = 235) {   // 大字一行一行弹出来，字太长自动缩小
    const size = min(...lines.filter(Boolean).map(t => fit(t, z, W - 140)));
    lines.forEach((t, i) => {
      const q = f - i * 7; if (!t || q < 0) return; const u = back(q / 8); x.save(); x.translate(68, top + i * size * 1.17 + size * .5); x.scale(mix(.7, 1, u), mix(.7, 1, u)); x.globalAlpha = clamp((q + 1) / 4);
      x.fillStyle = x.strokeStyle = ink(); x.lineWidth = 2.5; font(size); x.textBaseline = 'middle'; x.fillText(t, 0, 0); x.strokeText(t, 0, 0); x.restore();
    });
  }
  function small(t, f, z = 54, y = 590) { if (f < 0) return; x.save(); x.globalAlpha = clamp(f / 7); x.fillStyle = ink(); fit(t, z, W - 148); x.textBaseline = 'middle'; x.fillText(t, 74, y + (1 - out(f / 7)) * 24); x.restore(); }
  // 电脑桌面：菜单栏、正在写的文档、程序坞
  function doc(X, Y, w, h, f, dark, k) {
    box(X, Y, w, h, 18 * k, dark ? '#d9d3da' : '#fff', 5 * k); box(X, Y, w, 40 * k, [18 * k, 18 * k, 0, 0], '#f9cdbd', 5 * k);
    ['#e2674c', '#ffc62e', '#98d2bf'].forEach((c, i) => { x.beginPath(); x.arc(X + (24 + i * 26) * k, Y + 20 * k, 7 * k, 0, 7); x.fillStyle = c; x.fill(); x.lineWidth = 2.5 * k; x.strokeStyle = INK; x.stroke(); });
    box(X + 34 * k, Y + 66 * k, 210 * k, 22 * k, 8 * k, INK); let left = 520 + f * 13;
    [480, 455, 490, 380, 470].forEach((n, i) => { const g = min(n, left); left -= n; if (g > 0) box(X + 34 * k, Y + (112 + i * 38) * k, g * k, 14 * k, 7 * k, dark ? '#b9b0b8' : '#dccfc6'); if (g > 0 && left <= 0 && f % 16 < 9) { x.fillStyle = '#e2674c'; x.fillRect(X + (38 + g) * k, Y + (105 + i * 38) * k, 4 * k, 28 * k); } });
  }
  function desk(X, Y, w, h, f, dark, k = 1) {
    x.fillStyle = dark ? '#3b4a80' : '#cfe6ee'; x.fillRect(X, Y, w, h); doc(X + 26 * k, Y + 66 * k, 560 * k, 400 * k, f, dark, k);
    x.fillStyle = dark ? '#e4d9cc' : '#fffaf5'; x.fillRect(X, Y, w, 38 * k); x.fillStyle = INK; x.fillRect(X, Y + 38 * k, w, 4 * k); let q = X + 20 * k; x.beginPath(); x.arc(q + 8 * k, Y + 19 * k, 8 * k, 0, 7); x.fill(); for (const n of [54, 40, 40, 48]) { box(q + 34 * k, Y + 14 * k, n * k, 11 * k, 5 * k, '#bfaea3'); q += (n + 20) * k; }
    x.fillStyle = INK; font(24 * k); x.textBaseline = 'middle'; x.textAlign = 'right'; x.fillText(dark ? '23:40' : '15:00', X + w - 20 * k, Y + 20 * k); x.textAlign = 'left';
    const n = 6, s = 62 * k, dx = X + w / 2 - n * s / 2; box(dx - 10 * k, Y + h - 66 * k, n * s + 20 * k, 58 * k, 16 * k, dark ? '#8f98bd' : '#fffaf5', 4 * k); ['#ff7d5c', '#ffc62e', '#7cc4ea', '#98d2bf', '#f7b7a3', '#86aede'].forEach((c, i) => box(dx + i * s + 10 * k, Y + h - 58 * k, 42 * k, 42 * k, 11 * k, c, 3 * k));
  }
  function monitor(bg, f, dark, inside) {
    ground(bg, 1500); const u = mix(.94, 1, back(f / 9)); x.save(); x.translate(540, 1600); x.scale(u, u); x.translate(-540, -1600);
    x.fillStyle = 'rgba(60,30,20,.18)'; x.beginPath(); x.ellipse(540, 1660, 300, 18, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(450, 1540); x.lineTo(630, 1540); x.lineTo(655, 1645); x.lineTo(425, 1645); x.closePath(); x.fillStyle = '#d8c6ba'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); box(360, 1632, 360, 26, 13, '#fff6ee', 6);
    box(36, 672, 1008, 880, 36, INK); x.save(); x.beginPath(); x.roundRect(62, 698, 956, 800, 14); x.clip(); desk(62, 698, 956, 800, f, dark); inside(); x.restore(); x.beginPath(); x.arc(540, 1524, 8, 0, 7); x.fillStyle = '#8c6a5c'; x.fill(); x.restore();
  }
  function arrow(X, Y, s) { x.save(); x.translate(X, Y); x.scale(s, s); x.beginPath(); [[0, 0], [0, 62], [15, 49], [26, 74], [38, 68], [27, 44], [46, 43]].forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 5; x.lineJoin = 'round'; x.strokeStyle = INK; x.stroke(); x.restore(); }

  /* ---------- 每个镜头 ---------- */
  const solo = bg => (f, n) => { ground(bg, 1380); const z = mix(1, 1.05, f / n) * mix(.9, 1, f < 7 ? back(f / 7) : 1); x.save(); x.translate(540, 1500); x.scale(z, z); x.translate(-540, -1500); layer(212, 598, 2.35, 540 - 193 * 2.35, 1500 - 444 * 2.35); x.restore(); };
  const screen = (bg, lines, sub, o = {}) => f => { monitor(bg, f, o.dark, () => layer(0, 810, 1.15, 540 - 405 * 1.15, 1424 - (o.y || 444) * 1.15)); title(lines(), f, o.z); small(sub(), f - 12); };
  const park = (f, dx = 0) => { ground(SKY, 1600); const s = C.mode === 'pet' ? 2.3 : 1.8; layer(0, 810, s, 540 - (C.mode === 'pet' ? 400 : 410) * s + dx, 1600 - 447 * s); x.fillStyle = SKY[1]; x.fillRect(0, 1599, W, 330); };
  function laptop(f, own) {   // 从桌宠的特写拉远，看到它就在电脑桌面上，还能拖到别处
    ground(PINK, 1500); const one = C.mode === 'pet', q = ease((f - 14) / 24), z = mix(1.95, 1, q), y = 230; x.save(); x.translate(540, 1280); x.scale(z, z); x.translate(mix(one ? -667 : -690, -540, q), mix(-1190, -1280, q));
    box(60, 560 + y, 960, 690, [38, 38, 0, 0], INK); x.save(); x.beginPath(); x.rect(86, 586 + y, 908, 650); x.clip(); desk(86, 586 + y, 908, 650, f, 0, .86);
    const s = .92, d = own ? 0 : ease((f - 72) / 28), up = own ? 0 : sin(PI * clamp((f - 68) / 36)) * 26, X = one ? mix(294, -92, d) : mix(262, 20, d); layer(0, 810, s, X, 1172 + y - 446 * s - up);
    if (f > 46 && !own) { const a = ease((f - 46) / 20), hx = X + (one ? 470 : 668) * s, hy = 1172 + y - (one ? 60 : 95) * s - up; arrow(mix(960, hx, a), mix(1230 + y, hy, a), .95); } x.restore();
    box(4, 1236 + y, 1072, 62, [8, 8, 40, 40], '#fff6ee', 6); box(450, 1240 + y, 180, 20, [0, 0, 14, 14], INK); x.restore();
    if (own?.lines) { if (f >= 24) { title(own.lines, f - 24); small(own.sub, f - 40); } return; }
    if (f >= 34) { title(['它是电脑桌宠', '就住在桌面上'], f - 34); small(f < 76 ? one ? '我敲键盘，它也跟着敲' : '我写文档，它在旁边陪着' : '想放哪儿，就拖到哪儿', f < 76 ? f - 46 : f - 76); }
  }
  const pill = (X, Y, w, h, t, on) => { if (on) box(X, Y, w, h, 12, '#a8301b'); x.fillStyle = on ? '#fff' : INK; font(30); x.textBaseline = 'middle'; x.fillText(t, X + 18, Y + h / 2 + 1); };
  const SWAP = 52;   // 两人版：右键一点，主人下班、宠物上班
  function swap(f) {
    const done = f >= SWAP, pop = done ? mix(.82, 1, back((f - SWAP) / 9)) : 1, s = 1.15, foot = 1424;
    monitor(MINT, f, 0, () => {
      x.save(); x.translate(540, foot); x.scale(pop, pop); x.translate(-540, -foot); layer(0, 810, s, 540 - 405 * s, foot - 444 * s); x.restore();
      if (f > 16 && !done) { const X = 560, Y = 900, rows = ['一起玩', `${name()}的动作`, '换宠物上班']; font(30); const w = max(...rows.map(t => x.measureText(t).width)) + 60; box(X, Y, w, rows.length * 58 + 20, 18, '#fff6ee', 5); rows.forEach((t, i) => pill(X + 10, Y + 10 + i * 58, w - 20, 58, t, i === 2 && f > 34)); }
      if (!done) { const a = ease((f - 4) / 11), b = ease((f - 24) / 11); arrow(mix(mix(900, 552, a), 660, b), mix(mix(1380, 892, a), 1052, b), .9); }
    });
    if (done) { title(['换它来坐班', '我去休息'], f - SWAP); small('想换回来，再点一下就好', f - SWAP - 12); } else { title(['今天不想上班？', '右键点一下'], f + 4); small('谁来上班，随时能换', f - 10); }
  }
  const animal = () => C.kind === 'dog' || C.kind === 'cat';
  // beats：几拍；act、pet：人和宠物的动作；from：从动作的第几毫秒开始；keys：在敲键盘；k：桌宠画多大
  const SHOTS = {
    pet: [
      { beats: 6, keys: 1, k: 2.4, draw(f, n) { solo(BLUE)(f, n); title(animal() ? [`公司不让带${species()}`, `我把${species()}带进了电脑`] : [`${name()}来上班啦`, '就住在我的电脑里'], f + 7, 118); small(`${name()}的工位，就在我的桌面上`, f - 26); } },
      { beats: 8, keys: 1, k: 2.4, draw: f => laptop(f) },
      ...[['boba', 1900, MINT, '喝奶茶'], ['call', 1300, PINK, '打电话'], ['lift', 1100, YELLOW, '举铁'], ['phone', 3000, BLUE, '摸鱼']].map(([act, from, bg, w], i) => ({ beats: 3, act, from, k: 2.4, draw(f, n) { solo(bg)(f, n); title(['今天不想上班', `换${name()}来坐班`], i ? 99 : f); small(w + '，它会', f - 2, 64); } })),
      { beats: 4, act: 'eat', from: 1500, k: 2.2, draw: screen(RED, () => ['一到饭点', '它比我还准时'], () => '先吃饱，再干活') },
      { beats: 6, act: 'walk', from: 4200, k: 2.4, draw(f) { park(f); title(['坐久了', '它也想出门溜达'], f, 122); small('右键点一下，它就去公园走走', f - 14); } },
      { beats: 5, act: 'sleep', from: 3200, k: 2.2, dark: 1, draw: screen(NIGHT, () => ['离开一分钟', '它就睡着了'], () => '动一下鼠标，它马上醒来', { dark: 1 }) },
      { beats: 7, keys: 1, k: 2.6, draw(f, n) { solo(YELLOW)(f, n); title([name(), '每天陪我上班'], f, 122); small('按照片画的电脑桌宠，Windows 和 Mac 都能用', f - 20); } },
    ],
    both: [
      { beats: 6, keys: 1, pet: 'tilt', from: 500, k: 2.2, draw(f, n) { ground(BLUE, 1380); const z = mix(1, 1.05, f / n), s = 1.42; x.save(); x.translate(540, 1500); x.scale(z, z); x.translate(-540, -1500); layer(0, 810, s, 540 - 400 * s, 1500 - 444 * s); x.restore(); title(animal() ? [`公司不让带${species()}`, `我把${species()}带进了电脑`] : [`把${name()}`, '带进了我的电脑'], f + 7, 118); small(`我和${name()}，都做成了桌宠`, f - 26); } },
      { beats: 7, keys: 1, pet: 'tilt', from: 600, k: 2.4, draw: f => laptop(f) },
      { beats: 7, keys: 1, pet: 'rest', from: 1500, k: 2.4, swap: SWAP, draw: swap },
      { beats: 4, act: 'eat', pet: 'eat', from: 900, k: 2.2, draw: screen(RED, () => ['我吃工作餐', C.kind === 'cat' ? '它吃猫粮' : C.kind === 'dog' ? '它吃狗粮' : '它也开饭'], () => '一到饭点，它比我还准时') },
      { beats: 6, act: 'fetch', from: 1200, k: 2.2, draw: screen(BLUSH, () => ['开完会很烦？', '丢个球给它'], () => '看它扑过去，气就消了一半') },
      { beats: 4, act: 'walk', from: 4200, k: 2.4, draw(f) { park(f); title(['坐了一下午', '带它出去遛一圈'], f, 122); small(`不用离开桌面，也能遛${animal() ? species() : '弯'}`, f - 14); } },
      { beats: 3, act: 'walk', from: 17500, k: 2.4, draw(f) { park(f); title(['坐了一下午', '带它出去遛一圈'], 99, 122); small('走到一半，还要停下来摸摸头', f - 2); } },
      { beats: 5, act: 'sleep', pet: 'sleep', from: 3000, k: 2.2, dark: 1, draw: screen(NIGHT, () => ['离开一分钟', '我们就睡着了'], () => '动一下鼠标，马上醒来接着干', { dark: 1 }) },
      { beats: 6, keys: 1, pet: 'rest', from: 1500, k: 2.2, draw(f) { ground(YELLOW, 1380); const s = 1.42, b = back(f / 9); layer(0, 810, s, 540 - 400 * s, 1500 - 444 * s + (1 - b) * 200); title([`我和${name()}`, '一起上班'], f, 122); small('按照片画的电脑桌宠，Windows 和 Mac 都能用', f - 20); } },
    ],
  };

  /* ---------- 推着桌宠一帧一帧走 ---------- */
  const KEYS = 'KeyD KeyK KeyS KeyL KeyF KeyO KeyA KeyJ'.split(' '); let count = 0, since = 0, last = '';
  function setup(c) { if (!E) { const div = () => Object.assign(document.createElement('div'), { hidden: true }); E = PetEngine({ cv: document.createElement('canvas'), menu: div(), acts: div(), still: true }); } C = c; }
  const size = k => { const w = round(810 * k), h = round(460 * k); if (E.cv.width !== w) { E.cv.width = w; E.cv.height = h; } };
  function tick(ms, keys) { if (keys) { since += ms; if (since >= count * 133.34) { if (last) E.lift(last); last = KEYS[count++ % KEYS.length]; E.press(last); } } E.step(T += ms, ms); }
  function begin(s, mode) {   // 先在小画布上快进到这个镜头开始的时刻
    E.load(C, mode); E.reset(); T = max(T, performance.now() + 100); count = since = 0; last = ''; size(.2); for (let e = 0; e < 900; e += 30) tick(30, s.keys && e > 450); if (s.act) E.play(s.act); if (s.pet) E.playPet(s.pet); for (let e = 0; e < (s.from || 0); e += 33.333) tick(33.333, s.keys); night = !!s.dark;
  }
  let fontReady; const loadFont = () => fontReady ||= (async () => { const f = new FontFace('PetFont', 'url(fonts/LXGWMarkerGothic-Regular.ttf)'); try { document.fonts.add(await f.load()); } catch (e) { fontReady = null; console.warn(e); } })();
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), rest = () => new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = r; m.port2.postMessage(0); });

  /* ---------- 海报 ---------- */
  function shot(mode, s) { begin(s, s.as || mode); size(2.2); tick(33, s.keys); const p = canvas(E.cv.width, E.cv.height); p.getContext('2d').drawImage(E.cv, 0, 0); return p; }
  function card(X, Y, w, h, [bg, floor], one, pic, s) { box(X, Y, w, h, 24, bg); x.save(); x.beginPath(); x.roundRect(X, Y, w, h, 24); x.clip(); x.fillStyle = floor; x.fillRect(X, Y + h - 36, w, 36); layer(0, 810, s, X + w / 2 - (one ? 405 : 415) * s, Y + h - 16 - 444 * s, pic); x.restore(); x.beginPath(); x.roundRect(X, Y, w, h, 24); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); }
  const png = o => new Promise(r => o.toBlob(r, 'image/png'));
  async function poster(c, mode, own) {   // own：宣传用的标题和底色
    await loadFont(); setup({ ...c, mode }); const o = canvas(1080, 1440), one = mode === 'pet', snack = { dog: '喂它啃骨头', cat: '喂它吃鱼干' }[C.kind] || '喂它小饼干';
    const hero = shot(mode, one ? { keys: 1, from: 300 } : { keys: 1, pet: 'tilt', from: 1500 }), cards = (one ? [
      [{ act: 'boba', from: 2500 }, '喝奶茶', MINT], [{ act: 'eat', from: 2500 }, '吃饭', RED], [{ act: 'call', from: 1900 }, '打电话', PINK], [{ act: 'phone', from: 2000 }, '摸鱼', YELLOW],
      [{ act: 'lift', from: 1700 }, '举铁', BLUSH], [{ act: 'stretch', from: 1900 }, '伸懒腰', MINT], [{ act: 'sleep', from: 4000 }, '睡觉', PINK], [{ act: 'walk', from: 6000 }, '遛弯', SKY]] : [
      [{ act: 'eat', pet: 'eat', from: 2500 }, '一起吃饭', RED], [{ act: 'fetch', from: 1500 }, '丢球给它', MINT], [{ act: 'treat', from: 4800 }, snack, BLUSH], [{ act: 'walk', from: 4700 }, '出门遛弯', SKY],
      [{ act: 'walk', from: 18600 }, '摸摸头', SKY], [{ act: 'boba', pet: 'roll', from: 2500 }, '看它打滚', PINK], [{ act: 'sleep', pet: 'sleep', from: 4000 }, '一起睡觉', BLUE], [{ keys: 1, from: 300, as: 'pet' }, '换它上班', MINT]]).map(([s, label, bg]) => [shot(mode, s), label, bg, one || s.as === 'pet']);
    x = o.getContext('2d'); W = 1080; H = 1440; night = false; x.imageSmoothingQuality = 'high'; ground(own?.bg || (one ? BLUE : YELLOW), 770);
    title(own ? own.lines : one ? [`${name()}来上班啦`, '就住在我的桌面上'] : ['我上班', `${name()}陪着我`], 99, 112, 56); small(own ? own.sub : one ? '我敲键盘，它也跟着敲。我走开，它就偷懒' : '一起吃饭，一起加班，一起出门遛弯', 99, 44, 356);
    if (one) layer(212, 598, 1.12, 540 - 193 * 1.12, 850 - 444 * 1.12, hero); else layer(0, 810, 1.02, 540 - 400 * 1.02, 850 - 444 * 1.02, hero);
    cards.forEach(([pic, label, bg, single], i) => { const w = 228, h = 176, X = 60 + i % 4 * 244, Y = 890 + (i >> 2) * 244; card(X, Y, w, h, bg, single, pic, single ? .42 : .3); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(label, 34, w); x.fillText(label, X + w / 2, Y + h + 30); });
    font(28); x.globalAlpha = .8; x.fillText('按照片画的电脑桌宠，Windows 和 Mac 都能用', 540, 1404); x.globalAlpha = 1; x.textAlign = 'left'; return png(o);
  }

  /* ---------- 操作手册：给收到桌宠的人看，内容要和 desktop/ 的软件一致 ---------- */
  function para(t, X, Y, wide, z = 32, draw = true) {   // 自动换行，返回下一行的位置
    font(z); x.fillStyle = INK; x.textBaseline = 'middle'; let line = ''; const put = () => { if (draw) x.fillText(line, X, Y + z * .7); Y += z * 1.42; };
    for (const w of t.match(/“?[A-Za-z0-9.]+|“?./gu)) { if (line && x.measureText(line + w).width > wide && !/[，。、：”）]/.test(w)) { put(); line = ''; } line += w; } put(); return Y;
  }
  function steps(list, X, Y, wide, draw) { list.forEach((t, i) => { if (draw) { x.beginPath(); x.arc(X + 22, Y + 23, 22, 0, 7); x.fillStyle = '#a8301b'; x.fill(); x.fillStyle = '#fff'; font(28); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, X + 22, Y + 24); x.textAlign = 'left'; } Y = para(t, X + 60, Y, wide - 60, 32, draw) + 14; }); return Y; }
  function head(t, Y) { font(52); x.fillStyle = x.strokeStyle = INK; x.lineWidth = 1.5; x.textBaseline = 'middle'; x.fillText(t, 60, Y + 30); x.strokeText(t, 60, Y + 30); return Y + 82; }
  async function manual(c, mode) {
    await loadFont(); setup({ ...c, mode }); const one = mode === 'pet', n = name(), owner = C.owner && C.owner !== '主人' ? C.owner : '', file = C.pet && C.pet !== '宠物' ? C.pet.replace(/[\\/:*?"<>|\s]+/g, '') : '桌宠';
    const win = ['把收到的压缩包解压到“下载”文件夹。', '双击“安装桌宠.exe”。', '出现蓝色提示，先点“更多信息”，再点“仍要运行”。', `装好后，${n}会出现在屏幕右下角。`];
    const mac = ['双击压缩包解压，留在“下载”文件夹里。', '打开“安装桌宠.dmg”，把图标拖进“应用程序”，再从那里打开。', '提示打不开时，去“系统设置”的“隐私与安全性”，拉到下面点“仍要打开”。', '问能不能读取“下载”文件夹时，点允许。', '弹出小窗口时点“打开设置”，打开“桌宠”的开关，它才能跟着你敲键盘。'];
    const plays = [
      [{ keys: 1, from: 300 }, '敲键盘、动鼠标', one ? `你敲哪个键，${n}就敲哪个键。` : `你敲哪个键，桌面上的你也敲哪个键，${n}在旁边陪着。`, BLUE],
      [{ act: 'boba', from: 2500 }, '右键：挑动作', one ? '喝奶茶、吃饭、打电话、举铁、摸鱼、出去溜达，想看哪个点哪个。' : `“一起玩”里有遛弯、扔球、${{ dog: '喂骨头', cat: '喂鱼干' }[C.kind] || '喂小饼干'}。你和${n}也各有自己的动作。`, MINT],
      ...(one ? [] : [[{ keys: 1, from: 300, as: 'pet' }, '右键：换宠物上班', `你休息，${n}坐到电脑前替你敲键盘。再点一次就换回来。`, YELLOW]]),
      [{ keys: 1, from: 900 }, '右键：大小和透明度', '拖两个滑块就能调，下次打开还是你调好的样子。', PINK, true],
      [{ act: 'sleep', pet: 'sleep', from: 4000 }, '走开一分钟', `${one ? '它' : '你们'}会睡着，或者开始摸鱼。动一下鼠标或键盘，马上回来上班。`, BLUSH],
      [{ keys: 1, from: 900 }, '左键：摸头和搬家', `点一下${n}，它会很开心。按住拖动，可以放到屏幕任何地方。`, MINT],
    ].map(([s, ...rest]) => [shot(mode, s), s.as === 'pet' || one, ...rest]);
    const help = [`${n}没有出现？双击压缩包里的“${file}.deskpet”。`, 'Mac 上不跟着敲键盘？右键点它，选“允许响应键盘和鼠标”，再打开一次开关。换新版本后也要再开一次。', '想关掉它？右键点它，选“退出”。想再打开，在电脑的应用里找“桌宠”，Mac 上也可能叫 MyDesktopPet。', '按键只用来做动画，不保存，也不联网。'];
    const hero = shot(mode, one ? { keys: 1, from: 300 } : { keys: 1, pet: 'tilt', from: 1500 });
    let o = canvas(1080, 10), H1; const lay = draw => {
      const wide = 468, box2 = Y => { const end = max(...[win, mac].map(l => steps(l, 0, Y + 96, wide - 48, false))) + 14; if (draw) [['Windows', win, 60], ['Mac', mac, 552]].forEach(([t, l, X]) => { box(X, Y, wide, end - Y, 26, '#fff8f2', 5); font(40); x.fillStyle = '#a8301b'; x.textBaseline = 'middle'; x.fillText(t, X + 24, Y + 48); steps(l, X + 24, Y + 96, wide - 48, true); }); return end; };
      let Y = 900; if (draw) head('一、装到电脑上', Y); Y = box2(Y + 82) + 56; if (draw) head('二、怎么玩', Y); Y += 82;
      for (const [pic, single, t, text, bg, sizes] of plays) { if (draw) { if (sizes) { card(60, Y, 300, 210, bg, single, canvas(1, 1), .1); [[-92, .2, .35], [-30, .3, .65], [70, .42, 1]].forEach(([dx, s, a]) => { x.globalAlpha = a; layer(one ? 212 : 95, one ? 598 : 475, s, 210 + dx - 193 * s, Y + 194 - 444 * s, pic); }); x.globalAlpha = 1; } else card(60, Y, 300, 210, bg, single, pic, single ? .52 : .39); font(42); x.fillStyle = '#a8301b'; x.textBaseline = 'middle'; x.fillText(t, 396, Y + 48); para(text, 396, Y + 84, 624, 34); } Y += 236; }
      Y += 34; if (draw) head('三、遇到问题', Y); Y = steps(help, 60, Y + 88, 960, draw); return Y + 70;
    };
    x = o.getContext('2d'); H1 = Math.ceil(lay(false)); o = canvas(1080, H1); x = o.getContext('2d'); W = 1080; H = H1; night = false; x.imageSmoothingQuality = 'high'; x.fillStyle = '#fbe3d8'; x.fillRect(0, 0, W, H);
    const [sky, floor] = one ? BLUE : YELLOW; x.fillStyle = sky; x.fillRect(0, 0, W, 760); x.fillStyle = floor; x.fillRect(0, 760, W, 90); x.fillStyle = INK; x.fillRect(0, 850, W, 6);
    title([`${n}的操作手册`], 99, 112, 56); small(owner && !one ? `${owner}和${n}的专属桌宠` : `${n}的专属桌宠`, 99, 48, 226);
    if (one) layer(212, 598, 1.25, 540 - 193 * 1.25, 822 - 444 * 1.25, hero); else layer(0, 810, 1.2, 540 - 400 * 1.2, 822 - 444 * 1.2, hero);
    { const X = 950, Y = 130, r = 78; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = '#fff8f2'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#a8301b'; x.stroke(); const b = C.badge, k = min(108 / b.width, 108 / b.height); x.drawImage(b, X - b.width * k / 2, Y - b.height * k / 2, b.width * k, b.height * k); box(X - 62, Y + r - 26, 124, 46, 23, '#a8301b'); font(30); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('专属', X, Y + r - 2); x.textAlign = 'left'; }
    lay(true); return png(o);
  }

  /* ---------- 宣传：先放两张照片，再变成桌宠。C.photos = { me, pet }；o 是这一期的文案和底色（promo.js） ---------- */
  const COLORS = { BLUE, PINK, RED, YELLOW, BLUSH, MINT }, AI = '人物和宠物照片由 AI 生成', AI2 = '照片和解说声音由 AI 生成';
  const trims = new WeakMap(), figure = w => {   // 去掉四周的空白，人和宠物才能一样撑满相纸
    const i = w === 'me' ? C.walker.u || C.walker.g : C.poses.sit.open; if (trims.has(i)) return trims.get(i); const d = i.getContext('2d').getImageData(0, 0, i.width, i.height).data; let a = i.width, b = i.height, c = 0, e = 0;
    for (let y = 0; y < i.height; y++) for (let u = 0; u < i.width; u++) if (d[(y * i.width + u) * 4 + 3] > 40) { a = min(a, u); c = max(c, u); b = min(b, y); e = max(e, y); }
    const p = canvas(c - a + 1, e - b + 1); p.getContext('2d').drawImage(i, -a, -b); trims.set(i, p); return p;
  };
  function cover(i, X, Y, w, h) { const iw = i.naturalWidth || i.width, ih = i.naturalHeight || i.height, s = max(w / iw, h / ih); x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.drawImage(i, X + (w - iw * s) / 2, Y + (h - ih * s) * .35, iw * s, ih * s); x.restore(); }
  function inside(i, X, Y, w, h) { const s = min(w / i.width, h / i.height); x.drawImage(i, X + (w - i.width * s) / 2, Y + h - i.height * s, i.width * s, i.height * s); }
  function polaroid(who, cx, cy, w, tilt, flip = 0, bg = MINT[0]) {   // 相纸。flip：0 是照片，1 翻过来是卡通
    const h = w * 1.27, p = w * .06, ph = h - p * 2 - w * .13, sx = abs(cos(PI * flip)); x.save(); x.translate(cx, cy); x.rotate(tilt); x.scale(max(.02, sx), 1); x.fillStyle = 'rgba(60,30,20,.2)'; x.beginPath(); x.roundRect(-w / 2 + 10, -h / 2 + 14, w, h, 14); x.fill();
    box(-w / 2, -h / 2, w, h, 14, '#fffaf5', 6); if (flip < .5) cover(C.photos[who], -w / 2 + p, -h / 2 + p, w - p * 2, ph); else { x.fillStyle = bg; x.fillRect(-w / 2 + p, -h / 2 + p, w - p * 2, ph); inside(figure(who), -w / 2 + p * 2, -h / 2 + p * 2, w - p * 4, ph - p * 1.6); } x.restore();
  }
  function spark(cx, cy, r, f) { if (f < 0 || f > 18) return; const u = out(f / 18); x.save(); x.lineCap = 'round'; x.lineWidth = 14 * (1 - u) + 2; for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; x.strokeStyle = ['#ffc62e', '#fffaf5', '#ff7d5c'][i % 3]; x.beginPath(); x.moveTo(cx + cos(a) * r * mix(.7, 1.05, u), cy + sin(a) * r * mix(.7, 1.05, u)); x.lineTo(cx + cos(a) * r * mix(.8, 1.3, u), cy + sin(a) * r * mix(.8, 1.3, u)); x.stroke(); } x.restore(); }
  const mark = (X, Y, z = 36, t = AI) => { x.save(); x.globalAlpha = .75; font(z); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, X, Y); x.restore(); };
  const scene2 = (s, foot) => layer(0, 810, s, 540 - 400 * s, foot - 444 * s);
  // 能挑的动作镜头。beats 由 script 分配；say 是解说，跟画面上的大字说同一件事
  const PARTS = {
    eat: { say: '到饭点了，它陪你一起吃。', act: 'eat', pet: 'eat', from: 900, k: 2.2, draw: screen(RED, () => ['到饭点了', '它陪你一起吃'], () => '你吃工作餐，它也开饭') },
    fetch: { say: '开会开烦了？丢个球给它。', act: 'fetch', from: 1200, k: 2.2, draw: screen(BLUSH, () => ['开会开烦了？', '丢个球给它'], () => '看它扑过去，气就消了一半') },
    roll: { say: '累了喝口奶茶，它打滚逗你笑。', act: 'boba', pet: 'roll', from: 1500, k: 2.2, draw: screen(MINT, () => ['累了喝口奶茶', '它打滚逗你笑'], () => '就在你的桌面上，一低头就看见') },
    walk: { say: '坐久了，带它出去遛一圈。', act: 'walk', from: 4200, k: 2.4, draw(f) { park(f); title(['坐久了', '带它出去遛一圈'], f, 122); small('不用离开桌面，也能出门走走', f - 14); } },
    stroke: { say: '走到一半，停下来摸摸头。', act: 'walk', from: 17500, k: 2.4, draw(f) { park(f); title(['走到一半', '停下来摸摸头'], f, 122); small('它会坐好，等你摸完再走', f - 14); } },
    sleep: { say: '你走开一会儿，它就先睡一觉。', act: 'sleep', pet: 'sleep', from: 3000, k: 2.2, dark: 1, draw: screen(NIGHT, () => ['你走开一会儿', '它就先睡一觉'], () => '动一下鼠标，马上醒来', { dark: 1 }) },
    // 宠物自己上班。type 总是第一个，换它坐到电脑前；o.turn 是这个主题的说法
    ...Object.fromEntries([
      ['type', 0, 300, YELLOW, ['你去歇会儿', '换它来上班'], '右键点一下，谁来上班随时换'], ['boba', 'boba', 1900, MINT, ['先来口奶茶', '干活才有劲'], '杯子一端，谁也不理'], ['call', 'call', 1300, PINK, ['电话一响', '它比你还忙'], '嗯嗯，好的，马上改'],
      ['lift', 'lift', 1100, BLUE, ['它比你自律', '上班还举铁'], '左一下，右一下'], ['phone', 'phone', 2600, BLUSH, ['老板一走', '它就摸鱼'], '还会抬头看看有没有人来'], ['lunch', 'eat', 1500, RED, ['一到饭点', '它准时开饭'], '先吃饱，再干活'], ['stretch', 'stretch', 300, SKY, ['坐久了', '伸个大懒腰'], '伸完接着干'],
    ].map(([id, act, from, bg, lines, sub]) => [id, { alone: 1, as: 'pet', lines, ...(act ? { act } : { keys: 1 }), from, k: 2.4, draw(f, n, own) { if (act) solo(bg)(f, n); else monitor(bg, f, 0, () => layer(0, 810, 1.15, 540 - 400 * 1.15, 1424 - 444 * 1.15)); title(own, f, 122); small(sub, f - 12); } }])),
  };
  const aloud = l => l.join('，').replace('？，', '？').replace(/([^？])$/, '$1。');
  function script(o) {   // 一共 48 拍，24 秒：照片 6 + 变身 6 + 两个人一起 6 + 5 + 宠物自己上班 4 × 5 + 结尾 5
    const bg = COLORS[o.color], other = COLORS[o.color2];
    return [
      { beats: 6, still: 1, k: .2, say: aloud(o.hook), draw(f, n) {
        ground(bg, 1500); const z = mix(1, 1.04, f / n), drop = (d, who, X, Y, w, t) => { const q = f - d; if (q < 0) return; const u = back(q / 10); polaroid(who, X, mix(Y - 260, Y, u), w, mix(t * 3, t, u)); };
        x.save(); x.translate(540, 1100); x.scale(z, z); x.translate(-540, -1100); drop(-4, 'me', 330, 980, 520, -.07); drop(16, 'pet', 740, 1160, 520, .06); x.restore(); mark(540, 1590, 36, o.spoken ? AI2 : AI); title(o.hook, f + 7, 122); small(o.sub, f - 24, 54, 560);
      } },
      { beats: 6, still: 1, k: .2, say: '用两张照片，把你们做成桌宠。', draw(f) {
        ground(other, 1500); const a = ease((f - 16) / 16), b = ease((f - 24) / 16); polaroid('me', 330, 1040, 480, mix(-.07, -.03, a), a, '#fff0c9'); polaroid('pet', 750, 1040, 480, mix(.06, .03, b), b, '#fff0c9'); spark(330, 1040, 420, f - 30); spark(750, 1040, 420, f - 38);
        const late = f >= 24; title(late ? ['把你们', '做成一对桌宠'] : ['用两张照片', '一张你，一张它'], late ? f - 24 : f + 5, 122); small('发型、眼镜、毛色和花纹，都照着照片画', f - 48);
      } },
      { beats: 6, keys: 1, pet: 'tilt', from: 600, k: 2.4, say: aloud(o.live), lead: .55, draw: f => laptop(f, { lines: o.live, sub: '你敲键盘，桌面上的你也跟着敲' }) },
      ...o.acts.map(a => { const p = PARTS[a], lines = a === 'type' && o.turn || p.lines; return { ...p, beats: 5, ...(lines ? { say: aloud(lines), draw: (f, n) => p.draw(f, n, lines) } : {}) }; }),
      { beats: 5, keys: 1, pet: 'rest', from: 1500, k: 2.2, say: aloud(o.end), draw(f) { ground(bg, 1380); const b = back(f / 9); x.save(); x.translate(0, (1 - b) * 200); scene2(1.42, 1500); x.restore(); title(o.end, f, 122); small('想要你家那只？评论区告诉我它叫什么', f - 8); } },
    ];
  }
  // 小红书图文：6 张 1080×1440
  async function posters(c, o, report = () => {}) {
    await loadFont(); setup({ ...c, mode: 'both' }); const pic = { both: shot('both', { keys: 1, pet: 'tilt', from: 1500 }), pet: shot('pet', { keys: 1, from: 300 }) }, bg = COLORS[o.color], other = COLORS[o.color2], list = [];
    const page = async (floor, col, f) => { const p = canvas(1080, 1440); x = p.getContext('2d'); W = 1080; H = 1440; night = false; x.imageSmoothingQuality = 'high'; ground(col, floor); f(); list.push(await png(p)); report(list.length / 6); await rest(); };
    const arrowDown = (X, Y) => { x.save(); x.translate(X, Y); x.beginPath(); x.moveTo(-22, -46); x.lineTo(22, -46); x.lineTo(22, 0); x.lineTo(54, 0); x.lineTo(0, 54); x.lineTo(-54, 0); x.lineTo(-22, 0); x.closePath(); x.fillStyle = '#a8301b'; x.fill(); x.lineWidth = 6; x.lineJoin = 'round'; x.strokeStyle = INK; x.stroke(); x.restore(); };
    await page(1290, bg, () => { polaroid('me', 318, 610, 350, -.07); polaroid('pet', 762, 610, 350, .06); title(o.hook, 99, 140, 52); arrowDown(540, 860); layer(0, 810, 1.02, 540 - 400 * 1.02, 1370 - 444 * 1.02, pic.both); mark(540, 1410, 28); });
    await page(1330, other, () => { title(['照片长这样', '桌宠就长这样'], 99, 112, 56); [['me', 600], ['pet', 1080]].forEach(([w, Y]) => { polaroid(w, 290, Y, 340, -.03); polaroid(w, 790, Y, 340, .03, 1, '#fff0c9'); x.save(); x.translate(540, Y); x.rotate(-PI / 2); arrowDown(0, 0); x.restore(); }); x.fillStyle = INK; mark(540, 1396, 28); });
    await page(1250, bg, () => { title(o.live, 99, 112, 56); small('想放哪儿，就拖到哪儿', 99, 46, 352); x.translate(0, -262); box(36, 672, 1008, 880, 36, INK); x.save(); x.beginPath(); x.roundRect(62, 698, 956, 800, 14); x.clip(); desk(62, 698, 956, 800, 60, 0); layer(0, 810, 1.15, 540 - 405 * 1.15, 1424 - 444 * 1.15, pic.both); x.restore(); x.beginPath(); x.arc(540, 1524, 8, 0, 7); x.fillStyle = '#8c6a5c'; x.fill(); x.beginPath(); x.moveTo(450, 1552); x.lineTo(630, 1552); x.lineTo(655, 1645); x.lineTo(425, 1645); x.closePath(); x.fillStyle = '#d8c6ba'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); box(360, 1632, 360, 26, 13, '#fff6ee', 6); });
    list.push(await poster({ ...c }, 'both', { bg: other, lines: ['不只是坐着', '它会陪你做很多事'], sub: '右键点一下，动作随便挑' })); report(4 / 6);
    list.push(await poster({ ...c }, 'pet', { bg, lines: ['不想上班？', '换它来坐班'], sub: '你去休息，它坐到电脑前替你敲键盘' })); report(5 / 6); setup({ ...c, mode: 'both' });
    await page(1310, other, () => {
      title(['三步，把它', '接到你的电脑里'], 99, 112, 56); const rows = ['一张你的照片\n一张它的照片', '画成你们的样子\n眼镜、花纹都照着画', '装到电脑上\nWindows 和 Mac 都能用'];
      rows.forEach((t, i) => { const Y = 370 + i * 304; box(60, Y, 960, 278, 30, '#fff8f2', 6); if (i === 0) { polaroid('me', 200, Y + 139, 160, -.05); polaroid('pet', 370, Y + 139, 160, .05); } else if (i === 1) { inside(figure('me'), 100, Y + 28, 170, 224); inside(figure('pet'), 270, Y + 70, 190, 182); } else { const s = .49; layer(0, 810, s, 280 - 405 * s, Y + 246 - 444 * s, pic.both); }
        x.beginPath(); x.arc(540, Y + 92, 34, 0, 7); x.fillStyle = '#a8301b'; x.fill(); font(42); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, 540, Y + 94); x.textAlign = 'left'; const [p, q] = t.split('\n'); x.fillStyle = INK; fit(p, 50, 400); x.fillText(p, 594, Y + 94); fit(q, i ? 38 : 50, 400); x.fillText(q, 594, Y + 176); });
      font(42); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('想要你家那只？评论区告诉我它叫什么', 540, 1370); x.textAlign = 'left';
    }); return list;
  }

  /* ---------- 视频 ---------- */
  const oops = code => Object.assign(new Error(code), { code });
  // 解说是一整段，句子之间有停顿：在停顿的地方切成一句一句。停得越久越像句子之间，每句的长短也要和字数差不多
  function cut(d, R, says) {
    const S = round(R * .01), n = Math.floor(d.length / S), e = new Float32Array(n); for (let i = 0; i < n; i++) { let q = 0; for (let k = i * S; k < (i + 1) * S; k++) q += d[k] * d[k]; e[i] = Math.sqrt(q / S); }
    const loud = e.slice().sort()[Math.floor(n * .9)] || 0, on = Array.from(e, v => v > loud * .06), a = on.indexOf(true), z = on.lastIndexOf(true) + 1; if (a < 0 || loud < .001) return null;
    const gaps = []; for (let i = a, g = -1; i < z; i++) if (!on[i]) { if (g < 0) g = i; } else if (g >= 0) { if (i - g >= 10) gaps.push([g, i]); g = -1; }
    const N = says.length, w = says.map(s => s.replace(/[，。？！、]/g, '').length + 1), sum = w.reduce((p, q) => p + q), quiet = gaps.map(g => g[1] - g[0]).sort((p, q) => q - p).slice(0, N - 1).reduce((p, q) => p + q, 0), unit = (z - a - quiet) / sum; if (gaps.length < N - 1) return null;
    const ends = [[a, a], ...gaps, [z, z]], best = ends.map(() => []); best[0][0] = { v: 0 };   // best[j][k]：前 k 句在第 j 个停顿处结束，最合理的切法
    for (let j = 1; j < ends.length; j++) for (let k = 1; k <= N; k++) for (let i = 0; i < j; i++) {
      const p = best[i][k - 1]; if (!p || (k === N) !== (j === ends.length - 1)) continue; const off = (ends[j][0] - ends[i][1]) / (w[k - 1] * unit) - 1, v = p.v + min(ends[j][1] - ends[j][0], 120) / 60 - off * off * 4; if (!best[j][k] || v > best[j][k].v) best[j][k] = { v, i };
    }
    const list = []; for (let j = ends.length - 1, k = N; k > 0; k--) { const b = best[j][k]; if (!b) return null; list.unshift([max(0, ends[b.i][1] - 3) * S, min(n, ends[j][0] + 8) * S]); j = b.i; } return list;
  }
  function tighten(d, R) {   // 一句里面的停顿最多留 0.12 秒
    const S = round(R * .01), keep = []; let top = 0, still = 0; for (const v of d) top = max(top, abs(v)); for (let i = 0; i < d.length; i += S) { let m = 0; for (let k = i; k < min(d.length, i + S); k++) m = max(m, abs(d[k])); still = m < top * .03 ? still + 1 : 0; if (still <= 12) keep.push(i); }
    const o = new Float32Array(keep.length * S); keep.forEach((i, n) => o.set(d.subarray(i, i + S), n * S)); return o;
  }
  function hurry(d, R, k) {   // 念快一点，音高不变：切成小段再接起来，每段挑和前一段最合拍的位置
    if (k < 1.01) return d; const L = round(R * .03) & ~1, H = L / 2, F = round(R * .008), o = new Float32Array(Math.ceil(d.length / k) + L), add = (from, to) => { for (let i = 0; i < L && to + i < o.length; i++) o[to + i] += (d[from + i] || 0) * (to || i >= H ? .5 - .5 * cos(2 * PI * i / L) : 1); }; add(0, 0);
    for (let to = H, last = 0; to + L < o.length; to += H) { const want = round(to * k); let b = want, top = -Infinity; for (let q = max(0, want - F); q <= want + F; q += 2) { let c = 0; for (let i = 0; i < H; i += 4) c += (d[last + H + i] || 0) * (d[q + i] || 0); if (c > top) { top = c; b = q; } } add(b, to); last = b; }
    return o.subarray(0, Math.floor(d.length / k));
  }
  async function narrate(blob, shots) {   // 每一句放到自己的镜头上；念得慢就整体快一点，再不够就稍微拖到下一个镜头
    const R = 44100, d = (await new OfflineAudioContext(1, R, R).decodeAudioData(await blob.arrayBuffer())).getChannelData(0), parts = cut(d, R, shots.map(s => s.say)); if (!parts) throw oops('voice');
    const starts = [], total = shots.reduce((t, s) => { starts.push(t + (s.lead || .12)); return t + s.beats / 2; }, 0); let bits = parts.map(([a, z]) => d.subarray(a, z)), long = bits.map(b => b.length / R);
    const plan = k => { let end = 0, late = 0; const at = long.map((l, i) => { const t = max(starts[i], end + .04); late = max(late, t - starts[i]); end = t + l / k; return t; }); return { k, at, end, ok: late < .4 && end < total - .15 }; };
    let p = plan(1); if (!p.ok) { bits = bits.map(b => tighten(b, R)); long = bits.map(b => b.length / R); } for (let k = 1; k < 1.6; k += .03) { p = plan(k); if (p.ok) break; } if (p.end > total + .1) throw oops('voice');
    let q = 0, m = 1, top = .01; for (const b of bits) for (let i = 0; i < b.length; i++) { const v = abs(b[i]); if (v > .01) { q += v * v; m++; } if (v > top) top = v; }
    return { k: p.k, gain: min(.17 / Math.sqrt(q / m), 1.6 / top), lines: bits.map((b, i) => ({ at: p.at[i], long: long[i] / p.k, d: hurry(b, R, p.k) })) };
  }
  async function sound(shots, told) {   // 音乐，加上每次换镜头的“啵”和敲键盘的声音。told：解说，说话时音乐变轻
    const R = 44100, ac = new OfflineAudioContext(2, R * 24, R), music = ac.createBufferSource(); music.buffer = await ac.decodeAudioData(await (await fetch('lib/music.mp3')).arrayBuffer()); const main = ac.createGain(); main.gain.value = told ? .84 : 1; main.connect(ac.destination); const bed = ac.createGain(), soft = told ? .45 : 1; music.connect(bed).connect(main); music.start();
    if (told) {
      const v = ac.createGain(), c = ac.createDynamicsCompressor(); v.gain.value = told.gain; c.threshold.value = -14; c.ratio.value = 4; c.attack.value = .004; c.release.value = .12; v.connect(c).connect(main); bed.gain.setValueAtTime(1, 0);
      told.lines.forEach(({ at, long, d }, i) => {
        const b = ac.createBuffer(1, d.length, R), s = ac.createBufferSource(), last = told.lines[i - 1], next = told.lines[i + 1], end = at + long; b.copyToChannel(d, 0); s.buffer = b; s.connect(v); s.start(at);
        if (!last || at - last.at - last.long > .7) { bed.gain.setValueAtTime(1, max(0, at - .15)); bed.gain.linearRampToValueAtTime(.24, at); } if (!next || next.at - end > .7) { bed.gain.setValueAtTime(.24, end); bed.gain.linearRampToValueAtTime(1, end + .4); }
      });
    }
    const tone = (t, a, b, len, vol, type = 'sine') => { const s = ac.createOscillator(), g = ac.createGain(); s.type = type; s.frequency.setValueAtTime(a, t); s.frequency.linearRampToValueAtTime(b, t + len); g.gain.setValueAtTime(vol * soft, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(g).connect(main); s.start(t); s.stop(t + len); };
    let at = 0; shots.forEach((s, i) => { if (i) tone(at, 420, 1050, .11, .13); if (s.keys && i < 2) for (let k = 0; k * .1333 < s.beats / 2 - .2; k++) if (k % 9 !== 7) tone(at + k * .1333 + .03, 1500 + k * 137 % 500, 300, .035, i ? .05 : .08, 'triangle'); at += s.beats / 2; }); return ac.startRendering();
  }
  async function video(c, mode, report = () => {}, stop = () => false, own) {   // own：宣传视频的文案；own.voice 是解说；own.reel 留着画好的画面，换声音不用重画
    if (!window.VideoEncoder) throw oops('browser'); await Promise.all([loadFont(), window.Mp4Muxer || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/mp4-muxer.js'; s.onload = ok; s.onerror = no; document.head.append(s); })]);
    setup({ ...c, mode }); const shots = own ? script(own) : SHOTS[mode], total = shots.reduce((n, s) => n + s.beats * BEAT, 0), o = canvas(1080, 1920); x = o.getContext('2d', { alpha: false }); const ctx = x, first = async (Kind, list) => { for (const q of list) try { if ((await Kind.isConfigSupported(q)).supported) return q; } catch { /* 试下一个 */ } };
    const V = await first(VideoEncoder, ['avc1.640028', 'avc1.4d0028', 'avc1.42002a', 'vp09.00.41.08'].map(codec => ({ codec, width: 1080, height: 1920, bitrate: 9e6, framerate: FPS }))); if (!V) throw oops('browser');
    const A = window.AudioEncoder && await first(AudioEncoder, ['mp4a.40.2', 'opus'].map(codec => ({ codec, sampleRate: codec === 'opus' ? 48000 : 44100, numberOfChannels: 2, bitrate: 160000 })));
    const told = own?.voice ? await narrate(own.voice, shots) : null, kept = own?.reel?.spoken === !!own?.spoken ? own?.reel : null, frames = kept ? kept.frames : [];
    let failed = null; const fail = e => { failed ||= e; }, mux = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: V.codec.startsWith('avc') ? 'avc' : 'vp9', width: 1080, height: 1920, frameRate: FPS }, ...(A ? { audio: { codec: A.codec === 'opus' ? 'opus' : 'aac', sampleRate: A.sampleRate, numberOfChannels: 2 } } : {}) });
    const ve = new VideoEncoder({ output: (k, m) => { if (own) frames.push([k, m]); mux.addVideoChunk(k, m); }, error: fail }); ve.configure(V);
    try {
      let n = 0; if (kept) for (const [k, m] of frames) mux.addVideoChunk(k, m); else for (const s of shots) {
        const len = s.beats * BEAT; begin(s, s.as || mode); size(s.k);
        for (let f = 0; f < len; f++, n++) {
          if (failed) throw failed; if (stop()) throw oops('stopped'); if (f === s.swap) E.setMode('pet'); tick(1000 / FPS, s.keys); x = ctx; W = 1080; H = 1920; x.globalAlpha = 1; x.imageSmoothingQuality = 'high'; s.draw(f, len);
          const v = new VideoFrame(o, { timestamp: round(n * 1e6 / FPS), duration: round(1e6 / FPS) }); ve.encode(v, { keyFrame: n % 60 === 0 }); v.close(); if (ve.encodeQueueSize > 6) while (ve.encodeQueueSize > 2 && !failed) await new Promise(r => setTimeout(r, 4)); if (n % 4 === 0) { report(n / total); await rest(); }
        }
      }
      await ve.flush(); if (failed) throw failed; if (own && !kept) own.reel = { frames, spoken: !!own.spoken };
      if (A) {
        let b = await sound(shots, told); if (b.sampleRate !== A.sampleRate) { const ac = new OfflineAudioContext(2, A.sampleRate * 24, A.sampleRate), s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(); b = await ac.startRendering(); }
        const ae = new AudioEncoder({ output: (k, m) => mux.addAudioChunk(k, m), error: fail }); ae.configure(A); const N = 4410; for (let i = 0; i < b.length; i += N) { const len = min(N, b.length - i), d = new Float32Array(len * 2); for (let k = 0; k < 2; k++) d.set(b.getChannelData(k).subarray(i, i + len), k * len); const a = new AudioData({ format: 'f32-planar', sampleRate: A.sampleRate, numberOfFrames: len, numberOfChannels: 2, timestamp: round(i / A.sampleRate * 1e6), data: d }); ae.encode(a); a.close(); } await ae.flush(); ae.close();
      }
      if (failed) throw failed; mux.finalize(); report(1); return new Blob([mux.target.buffer], { type: 'video/mp4' });
    } finally { if (ve.state !== 'closed') ve.close(); }
  }
  // 检查用：只画指定的几帧
  async function still(c, mode, i, frames, own) { await loadFont(); setup({ ...c, mode }); const o = canvas(1080, 1920), s = (own ? script(own) : SHOTS[mode])[i], pics = []; begin(s, s.as || mode); size(s.k); for (let f = 0; f < s.beats * BEAT; f++) { if (f === s.swap) E.setMode('pet'); tick(1000 / FPS, s.keys); if (!frames.includes(f)) continue; x = o.getContext('2d'); W = 1080; H = 1920; x.globalAlpha = 1; s.draw(f, s.beats * BEAT); const p = canvas(270, 480); p.getContext('2d').drawImage(o, 0, 0, 270, 480); pics.push(p); } return pics; }
  return { poster, posters, manual, video, lines: o => script(o).map(s => s.say), narrate: (blob, o) => narrate(blob, script(o)), sound: async (blob, o) => { const s = script(o); return sound(s, blob && await narrate(blob, s)); }, PARTS: Object.keys(PARTS), still, count: mode => SHOTS[mode].length };
})();
