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
  function laptop(f) {   // 从桌宠的特写拉远，看到它就在电脑桌面上，还能拖到别处
    ground(PINK, 1500); const one = C.mode === 'pet', q = ease((f - 14) / 24), z = mix(1.95, 1, q), y = 230; x.save(); x.translate(540, 1280); x.scale(z, z); x.translate(mix(one ? -667 : -690, -540, q), mix(-1190, -1280, q));
    box(60, 560 + y, 960, 690, [38, 38, 0, 0], INK); x.save(); x.beginPath(); x.rect(86, 586 + y, 908, 650); x.clip(); desk(86, 586 + y, 908, 650, f, 0, .86);
    const s = .92, d = ease((f - 72) / 28), up = sin(PI * clamp((f - 68) / 36)) * 26, X = one ? mix(294, -92, d) : mix(262, 20, d); layer(0, 810, s, X, 1172 + y - 446 * s - up);
    if (f > 46) { const a = ease((f - 46) / 20), hx = X + (one ? 470 : 668) * s, hy = 1172 + y - (one ? 60 : 95) * s - up; arrow(mix(960, hx, a), mix(1230 + y, hy, a), .95); } x.restore();
    box(4, 1236 + y, 1072, 62, [8, 8, 40, 40], '#fff6ee', 6); box(450, 1240 + y, 180, 20, [0, 0, 14, 14], INK); x.restore();
    if (f >= 34) { title(['它是电脑桌宠', '就住在桌面上'], f - 34); small(f < 76 ? one ? '我敲键盘，它也跟着敲' : '我写文档，它在旁边陪着' : '想放哪儿，就拖到哪儿', f < 76 ? f - 46 : f - 76); }
  }
  const animal = () => C.kind === 'dog' || C.kind === 'cat';
  // beats：几拍；act、pet：人和宠物的动作；from：从动作的第几毫秒开始；keys：在敲键盘；k：桌宠画多大
  const SHOTS = {
    pet: [
      { beats: 6, keys: 1, k: 2.4, draw(f, n) { solo(BLUE)(f, n); title(animal() ? [`公司不让带${species()}`, `我把${species()}带进了电脑`] : [`${name()}来上班啦`, '就住在我的电脑里'], f + 7, 118); small(`${name()}的工位，就在我的桌面上`, f - 26); } },
      { beats: 8, keys: 1, k: 2.4, draw: laptop },
      ...[['boba', 1900, MINT, '喝奶茶'], ['call', 1300, PINK, '打电话'], ['lift', 1100, YELLOW, '举铁'], ['phone', 3000, BLUE, '摸鱼']].map(([act, from, bg, w], i) => ({ beats: 3, act, from, k: 2.4, draw(f, n) { solo(bg)(f, n); title(['今天不想上班', `换${name()}来坐班`], i ? 99 : f); small(w + '，它会', f - 2, 64); } })),
      { beats: 4, act: 'eat', from: 1500, k: 2.2, draw: screen(RED, () => ['一到饭点', '它比我还准时'], () => '先吃饱，再干活') },
      { beats: 6, act: 'walk', from: 4200, k: 2.4, draw(f) { park(f); title(['我离开电脑', '它就出门遛弯'], f, 122); small('动一下鼠标，它马上回来', f - 14); } },
      { beats: 5, act: 'sleep', from: 3200, k: 2.2, dark: 1, draw: screen(NIGHT, () => ['加班到睡着', '有它陪着'], () => '蜷在椅子里，睡得比我香', { dark: 1 }) },
      { beats: 7, keys: 1, k: 2.6, draw(f, n) { solo(YELLOW)(f, n); title([name(), '每天陪我上班'], f, 122); small('按照片画的电脑桌宠，Windows 和 Mac 都能用', f - 20); } },
    ],
    both: [
      { beats: 6, keys: 1, pet: 'tilt', from: 500, k: 2.2, draw(f, n) { ground(BLUE, 1380); const z = mix(1, 1.05, f / n), s = 1.42; x.save(); x.translate(540, 1500); x.scale(z, z); x.translate(-540, -1500); layer(0, 810, s, 540 - 400 * s, 1500 - 444 * s); x.restore(); title(animal() ? [`公司不让带${species()}`, `我把${species()}带进了电脑`] : [`把${name()}`, '带进了我的电脑'], f + 7, 118); small(`我和${name()}，都做成了桌宠`, f - 26); } },
      { beats: 8, keys: 1, pet: 'tilt', from: 600, k: 2.4, draw: laptop },
      { beats: 5, act: 'eat', pet: 'eat', from: 900, k: 2.2, draw: screen(RED, () => ['我吃工作餐', C.kind === 'cat' ? '它吃猫粮' : C.kind === 'dog' ? '它吃狗粮' : '它也开饭'], () => '一到饭点，它比我还准时') },
      { beats: 7, act: 'fetch', from: 900, k: 2.2, draw: screen(BLUSH, () => ['开完会很烦？', '丢个球给它'], () => '看它扑过去，气就消了一半') },
      { beats: 5, act: 'walk', from: 4200, k: 2.4, draw(f) { park(f); title(['坐了一下午', '牵它出去遛一圈'], f, 122); small(`不用离开桌面，也能遛${animal() ? species() : '弯'}`, f - 14); } },
      { beats: 4, act: 'walk', from: 17300, k: 2.4, draw(f) { park(f); title(['坐了一下午', '牵它出去遛一圈'], 99, 122); small('走到一半，还要停下来摸摸头', f - 2); } },
      { beats: 5, act: 'sleep', pet: 'sleep', from: 3000, k: 2.2, dark: 1, draw: screen(NIGHT, () => ['加班到睡着', '旁边还有它'], () => '桌面再乱，也给它留了个位置', { dark: 1 }) },
      { beats: 8, keys: 1, pet: 'rest', from: 1500, k: 2.2, draw(f) { ground(YELLOW, 1380); const s = 1.42, b = back(f / 9); layer(0, 810, s, 540 - 400 * s, 1500 - 444 * s + (1 - b) * 200); title([`我和${name()}`, '一起上班'], f, 122); small('按照片画的电脑桌宠，Windows 和 Mac 都能用', f - 20); } },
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
  async function poster(c, mode) {
    await loadFont(); setup({ ...c, mode }); const o = canvas(1080, 1440), one = mode === 'pet';
    const shot = s => { begin(s, mode); size(2.2); tick(33, s.keys); const p = canvas(E.cv.width, E.cv.height); p.getContext('2d').drawImage(E.cv, 0, 0); return p; };
    const hero = shot(one ? { keys: 1, from: 300 } : { keys: 1, pet: 'tilt', from: 1500 }), cards = one ? [['boba', 0, 2500, '喝奶茶', MINT], ['lift', 0, 1700, '举铁', PINK], ['walk', 0, 6000, '遛弯', SKY]] : [['eat', 'eat', 2500, '一起吃饭', RED], ['fetch', 0, 1500, '丢球给它', MINT], ['walk', 0, 4700, '出门遛弯', SKY]];
    const pics = cards.map(([act, pet, from]) => shot({ act, pet, from }));
    x = o.getContext('2d'); W = 1080; H = 1440; night = false; x.imageSmoothingQuality = 'high'; ground(one ? BLUE : YELLOW, 930);
    title(one ? [`${name()}来上班啦`, '就住在我的桌面上'] : ['我上班', `${name()}陪着我`], 99, 118, 64); small(one ? '敲键盘、喝奶茶、打电话，还会偷偷摸鱼' : '一起吃饭，一起加班，一起出门遛弯', 99, 48, 390);
    if (one) layer(212, 598, 1.5, 540 - 193 * 1.5, 1035 - 444 * 1.5, hero); else layer(0, 810, 1.3, 540 - 400 * 1.3, 1035 - 444 * 1.3, hero);
    cards.forEach(([act, , , label, bg], i) => {
      const w = 304, h = 236, X = 60 + i * 328, Y = 1080, s = one ? .56 : .4; box(X, Y, w, h, 26, bg[0]); x.save(); x.beginPath(); x.roundRect(X, Y, w, h, 26); x.clip(); x.fillStyle = bg[1]; x.fillRect(X, Y + h - 44, w, 44); layer(0, 810, s, X + w / 2 - (one ? 405 : 400) * s, Y + h - 22 - 444 * s, pics[i]); x.restore(); x.beginPath(); x.roundRect(X, Y, w, h, 26); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
      x.fillStyle = INK; font(38); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, X + w / 2, Y + h + 34);
    });
    font(30); x.globalAlpha = .8; x.fillText('按照片画的电脑桌宠，Windows 和 Mac 都能用', 540, 1408); x.globalAlpha = 1; x.textAlign = 'left';
    return new Promise(r => o.toBlob(r, 'image/png'));
  }

  /* ---------- 视频 ---------- */
  const oops = code => Object.assign(new Error(code), { code });
  async function sound(shots) {   // 音乐，加上每次换镜头的“啵”和敲键盘的声音
    const R = 44100, ac = new OfflineAudioContext(2, R * 24, R), music = ac.createBufferSource(); music.buffer = await ac.decodeAudioData(await (await fetch('lib/music.mp3')).arrayBuffer()); music.connect(ac.destination); music.start();
    const tone = (t, a, b, len, vol, type = 'sine') => { const s = ac.createOscillator(), g = ac.createGain(); s.type = type; s.frequency.setValueAtTime(a, t); s.frequency.linearRampToValueAtTime(b, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(g).connect(ac.destination); s.start(t); s.stop(t + len); };
    let at = 0; shots.forEach((s, i) => { if (i) tone(at, 420, 1050, .11, .13); if (s.keys && i < 2) for (let k = 0; k * .1333 < s.beats / 2 - .2; k++) if (k % 9 !== 7) tone(at + k * .1333 + .03, 1500 + k * 137 % 500, 300, .035, i ? .05 : .08, 'triangle'); at += s.beats / 2; }); return ac.startRendering();
  }
  async function video(c, mode, report = () => {}, stop = () => false) {
    if (!window.VideoEncoder) throw oops('browser'); await Promise.all([loadFont(), window.Mp4Muxer || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/mp4-muxer.js'; s.onload = ok; s.onerror = no; document.head.append(s); })]);
    setup({ ...c, mode }); const shots = SHOTS[mode], total = shots.reduce((n, s) => n + s.beats * BEAT, 0), o = canvas(1080, 1920); x = o.getContext('2d', { alpha: false }); const ctx = x, first = async (Kind, list) => { for (const q of list) try { if ((await Kind.isConfigSupported(q)).supported) return q; } catch { /* 试下一个 */ } };
    const V = await first(VideoEncoder, ['avc1.640028', 'avc1.4d0028', 'avc1.42002a', 'vp09.00.41.08'].map(codec => ({ codec, width: 1080, height: 1920, bitrate: 9e6, framerate: FPS }))); if (!V) throw oops('browser');
    const A = window.AudioEncoder && await first(AudioEncoder, ['mp4a.40.2', 'opus'].map(codec => ({ codec, sampleRate: codec === 'opus' ? 48000 : 44100, numberOfChannels: 2, bitrate: 160000 })));
    let failed = null; const fail = e => { failed ||= e; }, mux = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: V.codec.startsWith('avc') ? 'avc' : 'vp9', width: 1080, height: 1920, frameRate: FPS }, ...(A ? { audio: { codec: A.codec === 'opus' ? 'opus' : 'aac', sampleRate: A.sampleRate, numberOfChannels: 2 } } : {}) });
    const ve = new VideoEncoder({ output: (k, m) => mux.addVideoChunk(k, m), error: fail }); ve.configure(V);
    try {
      let n = 0; for (const s of shots) {
        const len = s.beats * BEAT; begin(s, mode); size(s.k);
        for (let f = 0; f < len; f++, n++) {
          if (failed) throw failed; if (stop()) throw oops('stopped'); tick(1000 / FPS, s.keys); x = ctx; W = 1080; H = 1920; x.globalAlpha = 1; x.imageSmoothingQuality = 'high'; s.draw(f, len);
          const v = new VideoFrame(o, { timestamp: round(n * 1e6 / FPS), duration: round(1e6 / FPS) }); ve.encode(v, { keyFrame: n % 60 === 0 }); v.close(); if (ve.encodeQueueSize > 6) while (ve.encodeQueueSize > 2 && !failed) await new Promise(r => setTimeout(r, 4)); if (n % 4 === 0) { report(n / total); await rest(); }
        }
      }
      await ve.flush();
      if (A) {
        let b = await sound(shots); if (b.sampleRate !== A.sampleRate) { const ac = new OfflineAudioContext(2, A.sampleRate * 24, A.sampleRate), s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(); b = await ac.startRendering(); }
        const ae = new AudioEncoder({ output: (k, m) => mux.addAudioChunk(k, m), error: fail }); ae.configure(A); const N = 4410; for (let i = 0; i < b.length; i += N) { const len = min(N, b.length - i), d = new Float32Array(len * 2); for (let k = 0; k < 2; k++) d.set(b.getChannelData(k).subarray(i, i + len), k * len); const a = new AudioData({ format: 'f32-planar', sampleRate: A.sampleRate, numberOfFrames: len, numberOfChannels: 2, timestamp: round(i / A.sampleRate * 1e6), data: d }); ae.encode(a); a.close(); } await ae.flush(); ae.close();
      }
      if (failed) throw failed; mux.finalize(); report(1); return new Blob([mux.target.buffer], { type: 'video/mp4' });
    } finally { if (ve.state !== 'closed') ve.close(); }
  }
  // 检查用：只画指定的几帧
  async function still(c, mode, i, frames) { await loadFont(); setup({ ...c, mode }); const o = canvas(1080, 1920), s = SHOTS[mode][i], pics = []; begin(s, mode); size(s.k); for (let f = 0; f < s.beats * BEAT; f++) { tick(1000 / FPS, s.keys); if (!frames.includes(f)) continue; x = o.getContext('2d'); W = 1080; H = 1920; x.globalAlpha = 1; s.draw(f, s.beats * BEAT); const p = canvas(270, 480); p.getContext('2d').drawImage(o, 0, 0, 270, 480); pics.push(p); } return pics; }
  return { poster, video, still, count: mode => SHOTS[mode].length };
})();
