// 把 Gemini 画好的几张图认出来、拆开、对齐，拼成动画用的角色。全部在浏览器里完成，图片不离开这台电脑。
// 一共 5 张：定稿（人和宠物站在一起）、宠物动作表（6 格）、人的动作表（6 格）、侧身站立、同一张去掉腿
const Sheets = (() => {
  const { min, max, abs, round, hypot } = Math, WIDE = 1456;   // 所有图先统一到这个宽度
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: max(1, round(w)), height: max(1, round(h)) });
  const ctx = c => c.getContext('2d', { willReadFrequently: true });
  const median = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 0;
  const bad = code => Object.assign(new Error(code), { code });

  function norm(img) { const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, c = canvas(WIDE, h * WIDE / w), x = ctx(c); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c; }
  function blobs(m, w, h) {
    const id = new Int32Array(w * h), list = [null], st = [];
    for (let s = 0; s < m.length; s++) {
      if (!m[s] || id[s]) continue; const n = list.length, b = { i: n, n: 0, x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0 }; id[s] = n; st.push(s);
      while (st.length) {
        const p = st.pop(), x = p % w, y = (p - x) / w; b.n++; b.sx += x; b.sy += y; if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
        for (const q of [x && p - 1, x < w - 1 && p + 1, y && p - w, y < h - 1 && p + w]) if (q !== false && q !== 0 && m[q] && !id[q]) { id[q] = n; st.push(q); }
      }
      list.push(b);
    }
    return { id, list: list.slice(1) };
  }
  // r 个点的方形膨胀（v=1）或腐蚀（v=0）
  function spread(m, w, h, r, v = 1) {
    const run = (src, step, n, lines, jump) => { const o = new Uint8Array(src.length); for (let l = 0; l < lines; l++) { let last = -1e9; const at = l * jump; for (let i = 0; i < n; i++) { if (src[at + i * step] === v) last = i; o[at + i * step] = i - last <= r ? v : 1 - v; } last = 1e9; for (let i = n - 1; i >= 0; i--) { if (src[at + i * step] === v) last = i; if (last - i <= r) o[at + i * step] = v; } } return o; };
    return run(run(m, 1, w, h, w), w, h, w, 1);
  }
  const open = (m, w, h, r) => spread(spread(m, w, h, r, 0), w, h, r, 1);

  // 绿底上的几个主体
  function parts(c) {
    const w = c.width, h = c.height, d = ctx(c).getImageData(0, 0, w, h).data, N = w * h, m = new Uint8Array(N); let green = 0;
    for (let p = 0, i = 0; p < N; p++, i += 4) { const e = d[i + 1] - max(d[i], d[i + 2]); if (e > 90) green++; else if (d[i + 3] > 128) m[p] = 1; }
    if (green < N * .2) throw bad('green');
    // 截图边上可能带一条黑边，去掉贴边的细条
    const b = blobs(m, w, h), big = max(...b.list.map(q => q.n)), list = b.list.filter(q => q.n > big * .12 && q.x1 - q.x0 > 40 && q.y1 - q.y0 > 40);
    if (!list.length || big < N * .008) throw bad('green'); return { w, h, d, m, id: b.id, list };
  }
  // 按“上排从左到右、下排从左到右”排好
  function order(list) { const mid = q => (q.y0 + q.y1) / 2, s = [...list].sort((a, b) => mid(a) - mid(b)), up = s.slice(0, 3), low = s.slice(3); for (const r of [up, low]) r.sort((a, b) => a.x0 + a.x1 - b.x0 - b.x1); return [...up, ...low]; }
  // 单独取出一块，四周补上绿底。胡须之类离得近的小碎块一起带上，别的主体涂掉
  function lift(c, P, q, pad = 26) {
    const w = q.x1 - q.x0 + 1 + pad * 2, h = q.y1 - q.y0 + 1 + pad * 2, X = q.x0 - pad, Y = q.y0 - pad, o = canvas(w, h), x = ctx(o); x.fillStyle = '#00ff00'; x.fillRect(0, 0, w, h); x.drawImage(c, -X, -Y);
    const im = x.getImageData(0, 0, w, h), d = im.data, own = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let u = 0; u < w; u++) { const a = u + X, b = y + Y; if (a >= 0 && b >= 0 && a < P.w && b < P.h && P.id[b * P.w + a] === q.i) own[y * w + u] = 1; }
    const near = spread(own, w, h, 5); for (let p = 0; p < near.length; p++) if (!near[p]) { d[p * 4] = d[p * 4 + 2] = 0; d[p * 4 + 1] = d[p * 4 + 3] = 255; } x.putImageData(im, 0, 0); return { img: o, x: X, y: Y };
  }

  /* ---------- 认出是哪一张 ---------- */
  function classify(img) {
    const c = norm(img), P = parts(c), n = P.list.length, tall = q => (q.y1 - q.y0) / (q.x1 - q.x0);
    if (n === 2) return { kind: 'pair', c, P };
    if (n === 6) { const t = P.list.filter(q => tall(q) > 1.25).length; return { kind: t >= 4 ? 'me' : 'pet', c, P }; }
    if (n === 1) {   // 有腿的那张：靠近底部的一行会分成几段
      if (c.width < c.height * 1.3 || tall(P.list[0]) > 1.2) throw bad('unknown');   // 这两张都是横图、侧身的宠物，别的单个形象不收
      const q = P.list[0], runs = f => { const y = round(q.y0 + (q.y1 - q.y0) * f); let r = 0, on = 0, len = 0; for (let x = q.x0; x <= q.x1 + 1; x++) { const v = P.id[y * P.w + x] === q.i; if (v) len++; else { if (on && len > 8) r++; len = 0; } on = v; } return r; };
      return { kind: max(runs(.86), runs(.9), runs(.94)) >= 2 ? 'walk' : 'body', c, P };
    }
    throw bad(n > 2 ? 'count' : 'unknown');
  }

  /* ---------- 宠物 ---------- */
  const gap = e => hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]);
  function pose(c, P, q, id) {
    const l = lift(c, P, q), cut = Cutout.cut(l.img), e = id === 'sleep' ? null : Cutout.findEyes(cut.img, false), m = { ...(e || Cutout.guess(cut.img, id)), blink: !!e && id !== 'scratch', size: 1 };
    cut.unit = 1; const o = Cutout.pose(cut, m, id); o.gap = e ? gap(e.eyes) : 0; o.scale = o.unit; o.found = !!e; return o;
  }
  // 腿连在一起时：从最下面的四只脚出发，各自往上长。先走浅色的地方，再走描边，所以会停在两条腿之间的描边上
  function part(m, c, q, wide) {
    const w = c.width, h = c.height, d = ctx(c).getImageData(0, 0, w, h).data, dark = p => d[p * 4] + d[p * 4 + 1] + d[p * 4 + 2] < 260; let feet = null;
    for (let f = .97; f > .86 && !feet; f -= .01) { const y = round(q.y0 + (q.y1 - q.y0) * f), runs = []; let a = -1; for (let x = q.x0; x <= q.x1 + 1; x++) { const v = m[y * w + x]; if (v && a < 0) a = x; else if (!v && a >= 0) { if (x - a > wide) runs.push([a, x, y]); a = -1; } } if (runs.length === 4 && runs.every(([a, b]) => { let n = 0; for (let x = a; x < b; x++) if (!dark(y * w + x)) n++; return n > wide; })) feet = runs; } if (!feet) return null;
    const id = new Int32Array(w * h), step = new Uint16Array(w * h), grow = (line, ok) => { for (let i = 0; i < line.length; i++) { const p = line[i]; for (const n of [p - 1, p + 1, p - w, p + w]) if (m[n] && !id[n] && ok(n, p)) { id[n] = id[p]; line.push(n); } } return line; }, start = [];
    feet.forEach(([a, b, y], i) => { for (let x = a; x < b; x++) { id[y * w + x] = i + 1; start.push(y * w + x); } }); grow(grow(start, p => !dark(p)).slice(), (n, p) => (step[n] = step[p] + 1) <= wide);   // 描边最多长到它自己那么粗
    const list = [1, 2, 3, 4].map(i => ({ i, n: 0, x0: w, y0: h, x1: 0, y1: 0 })); for (let p = 0; p < id.length; p++) if (id[p]) { const b = list[id[p] - 1], x = p % w, y = (p - x) / w; b.n++; b.x0 = min(b.x0, x); b.x1 = max(b.x1, x); b.y0 = min(b.y0, y); b.y1 = max(b.y1, y); }
    return { id, list };
  }
  function legs(walk, body) {   // 四条腿：有腿的图减去没有腿的图。画法照 local/src/tests/prep.py
    const w = walk.c.width, h = walk.c.height, q = walk.P.list[0], b = walk.c.height === body.c.height ? body.c : (() => { const o = canvas(w, h); ctx(o).drawImage(body.c, 0, 0, w, h); return o; })();
    const B0 = parts(b), W = Uint8Array.from(walk.P.id, v => v === q.i ? 1 : 0), B = Uint8Array.from(B0.id, v => v === B0.list[0].i ? 1 : 0), S = (q.y1 - q.y0) / 600, px = v => max(1, round(v * S));
    // 两张图的上半部分必须对得上
    let same = 0, all = 0; for (let y = q.y0; y < q.y0 + (q.y1 - q.y0) * .45; y++) for (let x = q.x0; x <= q.x1; x++) { const p = y * w + x; if (W[p] || B[p]) { all++; if (W[p] === B[p]) same++; } } if (same / all < .93) throw bad('legs');
    const grown = spread(B, w, h, px(2)), diff = open(Uint8Array.from(W, (v, p) => v && !grown[p] ? 1 : 0), w, h, px(4)), pick = D => D.list.filter(o => o.y1 > q.y0 + (q.y1 - q.y0) * .8).sort((x, y) => y.n - x.n).slice(0, 4); let D = blobs(diff, w, h), low = pick(D);
    if (low.length < 4 || low[3].n < low[0].n * .12) { D = part(diff, walk.c, q, px(15)) || D; low = pick(D); }   // 有两条腿画得挨在一起
    if (low.length < 4 || low[3].n < low[0].n * .12) throw bad('legs');
    for (const o of low) { let a = w, z = 0; for (let y = o.y1 - px(25); y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) if (D.id[y * w + x] === o.i) { a = min(a, x); z = max(z, x); } o.cx = (a + z) / 2; }
    low.sort((a, z) => a.cx - z.cx); const by = (a, z) => z.y1 - a.y1, hind = low.slice(0, 2).sort(by), fore = low.slice(2).sort(by), bottom = new Int32Array(w); for (let x = 0; x < w; x++) for (let y = h - 1; y >= 0; y--) if (B[y * w + x]) { bottom[x] = y; break; }
    const key = Cutout.cut(walk.c, WIDE), K = canvas(w, h); ctx(K).drawImage(key.img, key.at[0], key.at[1]); const kd = ctx(K).getImageData(0, 0, w, h).data, thin = spread(B, w, h, 1, 0), out = [];
    [hind[0], fore[0], hind[1], fore[1]].forEach((o, k) => {
      const far = k > 1, r = px(9), own = Uint8Array.from(D.id, v => v === o.i ? 1 : 0), m = spread(own, w, h, r); let x0 = w, x1 = 0; for (let p = 0; p < m.length; p++) { m[p] = m[p] && W[p] && !thin[p] && (!D.id[p] || own[p]) ? 1 : 0; if (m[p]) { const x = p % w; x0 = min(x0, x); x1 = max(x1, x); } }
      let line = 0; for (let x = x0; x < x1; x++) { let has = false; for (let y = o.y0; y <= o.y1; y++) if (own[y * w + x]) { has = true; break; } if (has) line = max(line, bottom[x]); }
      let full = round(min(line + 4 * S, o.y1 - 45 * S)); for (let n = 0; full < o.y1 - 45 * S; full++, n = 0) { for (let x = x0; x <= x1; x++) n += m[full * w + x]; if (n > px(20)) break; } let xl = w, xr = 0; for (let x = 0; x < w; x++) if (m[full * w + x]) { xl = min(xl, x); xr = max(xr, x); } if (xr <= xl) throw bad('legs');
      const top = far ? full - px(75) : full - px(108), pad = px(18), X = max(0, min(x0, xl) - pad), Z = min(w, max(x1, xr) + pad), Y = max(0, top), H = min(h, o.y1 + 6) - Y, L = canvas(Z - X, H), x = ctx(L), im = x.createImageData(Z - X, H), d = im.data, smooth = v => { v = min(1, max(0, v)); return v * v * (3 - 2 * v); };
      const soft = spread(m, w, h, 1);
      for (let y = 0; y < H; y++) for (let u = 0; u < Z - X; u++) {
        const gx = u + X, gy = y + Y; let from = gy * w + gx, a = 0; if (far && gy < full) from = full * w + gx;   // 远处的腿：把露出来的第一行往上接长，藏在身体后面
        a = m[from] ? 1 : soft[from] ? .45 : 0;
        if (!far && gy < full && W[gy * w + gx]) { const side = min(1, max(0, (gx - xl + 16 * S) / (14 * S))) * min(1, max(0, (xr + 4 * S - gx) / (14 * S))); a = max(a, smooth((gy - top) / (52 * S)) * side); }   // 近处的腿：往上接进身体，边上慢慢变淡
        const i = (y * (Z - X) + u) * 4, j = from * 4; d[i] = kd[j]; d[i + 1] = min(kd[j + 1], kd[j] * .45 + kd[j + 2] * .55 + (kd[j + 3] > 250 ? 255 : 0)); d[i + 2] = kd[j + 2]; d[i + 3] = kd[j + 3] * a;
      }
      x.putImageData(im, 0, 0); let a = w, z = 0; const fy = o.y1 - px(40); for (let gx = o.x0; gx <= o.x1; gx++) if (own[fy * w + gx]) { a = min(a, gx); z = max(z, gx); } if (z < a) { a = o.x0; z = o.x1; }
      out.push({ img: L, x: X, y: Y, hip: [(xl + xr) / 2, top + (far ? 25 : 52) * S], foot: [(a + z) / 2, o.y1 - 38 * S] });
    });
    return { legs: out, key, body: Cutout.cut(b, WIDE) };
  }
  function walkPose(walk, body) {
    if (!body) { const o = pose(walk.c, walk.P, walk.P.list[0], 'walk'); return o; }
    let L; try { L = legs(walk, body); } catch (e) { if (e.code !== 'legs') throw e; const o = pose(walk.c, walk.P, walk.P.list[0], 'walk'); o.plain = true; return o; }
    const { key, body: b } = L, e = Cutout.findEyes(key.img, false), base = canvas(key.img.width, key.img.height); ctx(base).drawImage(b.img, b.at[0] - key.at[0], b.at[1] - key.at[1]);
    const o = Cutout.pose({ img: base, unit: 1 }, { ...(e || Cutout.guess(key.img, 'walk')), blink: !!e, size: 1 }, 'walk'), s = o.unit, P = ([x, y]) => [(x - key.at[0]) * s, (y - key.at[1]) * s]; o.gap = e ? gap(e.eyes) : 0; o.scale = s; o.found = !!e;
    o.rig = L.legs.map((l, i) => { const c = canvas(l.img.width * s, l.img.height * s), x = ctx(c); x.imageSmoothingQuality = 'high'; x.drawImage(l.img, 0, 0, c.width, c.height); o['l' + i] = c; const [X, Y] = P([l.x, l.y]); return { x: X, y: Y, hip: P(l.hip), foot: P(l.foot) }; }); return o;
  }

  /* ---------- 人 ---------- */
  // 两个小人的头对齐：在小范围里试，挑差别最小的位置。返回 b 相对 a 要移动多少
  function align(a, b) {
    const f = .5, get = c => { const o = canvas(c.width * f, c.height * f); ctx(o).drawImage(c, 0, 0, o.width, o.height); return { w: o.width, h: o.height, d: ctx(o).getImageData(0, 0, o.width, o.height).data }; }, A = get(a), B = get(b), top = o => { for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x += 2) if (o.d[(y * o.w + x) * 4 + 3] > 200) return y; return 0; };
    const mid = o => { const y1 = top(o) + round(o.h * .3); let s = 0, n = 0; for (let y = top(o); y < y1; y += 2) for (let x = 0; x < o.w; x += 2) if (o.d[(y * o.w + x) * 4 + 3] > 200) { s += x; n++; } return s / n; };
    const sx = round(mid(A) - mid(B)), sy = top(A) - top(B); let best = null;
    for (let dy = sy - 5; dy <= sy + 5; dy++) for (let dx = sx - 9; dx <= sx + 9; dx++) { let s = 0, n = 0; for (let y = top(A); y < A.h * .42; y += 3) for (let x = 0; x < A.w; x += 3) { const u = x - dx, v = y - dy, i = (y * A.w + x) * 4, j = u >= 0 && v >= 0 && u < B.w && v < B.h ? (v * B.w + u) * 4 : -1, p = A.d[i + 3] > 128, q = j >= 0 && B.d[j + 3] > 128; if (!p && !q) continue; n++; s += p && q ? min(120, abs(A.d[i] - B.d[j]) + abs(A.d[i + 1] - B.d[j + 1]) + abs(A.d[i + 2] - B.d[j + 2])) : 120; } s /= n; if (!best || s < best.s) best = { s, dx: dx / f, dy: dy / f }; }
    return best;
  }
  function walker(sheet, pair) {
    const L = order(sheet.P.list), cut = i => Cutout.cut(lift(sheet.c, sheet.P, L[i]).img).img, src = { b: cut(1), s: cut(2), g: cut(3), gc: cut(4), p: cut(5) }, tallOf = c => c.height, H = tallOf(src.g);
    const q = pair.P.list.slice().sort((a, b) => a.x0 - b.x0)[0], u0 = Cutout.cut(lift(pair.c, pair.P, q).img).img, k = H / u0.height, u = canvas(u0.width * k, H), ux = ctx(u); ux.imageSmoothingQuality = 'high'; ux.drawImage(u0, 0, 0, u.width, H); src.u = u;
    const M = 90, W = max(...Object.values(src).map(c => c.width)) + M * 2, T = H + 60, frame = (c, dx, dy) => { const o = canvas(W, T); ctx(o).drawImage(c, dx, dy); return o; }, o = {}, off = {};
    const gx = (W - src.g.width) / 2, gy = 30; off.g = [gx, gy]; for (const n of ['s', 'b', 'gc', 'p']) { const a = align(src.g, src[n]); off[n] = [gx + a.dx, gy + a.dy]; }
    const headX = c => { const d = ctx(c).getImageData(0, 0, c.width, round(c.height * .35)).data; let a = c.width, z = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) { const x = (i >> 2) % c.width; a = min(a, x); z = max(z, x); } return (a + z) / 2; }; off.u = [gx + headX(src.g) - headX(src.u), gy];
    for (const n in src) o[n] = frame(src[n], ...off[n]);
    // 闭眼：笑脸那一格里只取眼睛，盖到另外两张走路图上
    const eyes = Cutout.findEyes(o.g, true), A = ctx(o.g).getImageData(0, 0, W, T).data, C = ctx(o.gc).getImageData(0, 0, W, T).data;
    if (eyes) {
      const mask = canvas(W, T), x = ctx(mask), [l, r] = eyes.eyes, g = gap(eyes.eyes); x.filter = `blur(${max(1, g * .03)}px)`; x.fillStyle = '#000'; for (const [a, b] of [l, r]) { x.beginPath(); x.ellipse(a, b - g * .02, g * .37, g * .36, 0, 0, 7); x.fill(); } x.filter = 'none'; x.globalCompositeOperation = 'source-in'; x.drawImage(o.gc, 0, 0);
      for (const n of ['s', 'b']) { const c = canvas(W, T), y = ctx(c); y.drawImage(o[n], 0, 0); y.globalCompositeOperation = 'source-atop'; y.drawImage(mask, 0, 0); o[n + 'c'] = c; }
    } else { o.sc = o.s; o.bc = o.b; }
    const side = (c, a, z, right) => { const d = ctx(c).getImageData(0, 0, W, T).data; let best = null; for (let y = round(gy + H * a); y < gy + H * z; y++) for (let x = right ? W - 1 : 0; x >= 0 && x < W; x += right ? -1 : 1) if (d[(y * W + x) * 4 + 3] > 200) { if (!best || (right ? x > best[0] : x < best[0])) best = [x, y]; break; } return best; };
    const S = H / 780, inR = n => { const p = side(o[n], .55, .85, true); return [p[0] - 28 * S, p[1]]; }, inL = n => { const p = side(o[n], .55, .85, false); return [p[0] + 28 * S, p[1]]; }, pm = side(o.p, .4, .72, true);
    o.hand = { g: inR('g'), s: inR('s'), b: inR('b') }; o.fist = o.hand.s; o.back = inL('g'); o.palm = [pm[0] - 45 * S, pm[1] + 12 * S];
    const e = Cutout.findEyes(o.u, true)?.eyes || Cutout.guess(o.u, 'me').eyes; o.eye = [(e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2]; o.gap = gap(e); o.foot = [off.u[0] + headX(src.u), gy + H]; o.tall = H * .96;
    const L2 = stride(o, { W, T, H, gy, cloth: sweater(pair) }); if (L2) Object.assign(o, L2); return o;
  }
  // 走路：上半身用转过头来的那张，去掉腿；腿用定稿里站着的那条，两条腿由动画一前一后地迈
  function stride(o, { W, T, H, gy, cloth }) {
    const C = [1, 3, 5].map(i => parseInt(cloth.slice(i, i + 2), 16)), get = c => ctx(c).getImageData(0, 0, W, T), far = (d, i, c) => max(abs(d[i] - c[0]), abs(d[i + 1] - c[1]), abs(d[i + 2] - c[2])), shirt = (d, i) => { const v = far(d, i, C); return v < 40 && v < far(d, i, col); }, jeans = (d, i) => { const v = far(d, i, col); return v < 46 && v <= far(d, i, C); }, sole = gy + H - 1, L = max(3, round(H * .009));
    // 站着的那张：从脚往上，找两条腿分开的地方
    const u = get(o.u).data, runs = y => { const r = []; let a = -1; for (let x = 0; x <= W; x++) { const v = x < W && u[(y * W + x) * 4 + 3] > 128; if (v && a < 0) a = x; else if (!v && a >= 0) { if (x - a > H * .02) r.push([a, x]); a = -1; } } return r; };
    let y0 = round(sole - H * .05), two = null; for (let y = round(sole - H * .02); y > sole - H * .09 && !two; y--) { const r = runs(y); if (r.length === 2) { two = r; y0 = y; } }
    if (!two) { let r = null; for (let y = round(sole - H * .04); y > sole - H * .1 && !r; y--) { const q = runs(y); if (q.length === 1) r = [y, q[0]]; } if (!r) return null; y0 = r[0]; const m = round((r[1][0] + r[1][1]) / 2); two = [[r[1][0], m], [m, r[1][1]]]; }
    let crotch = y0; const cut0 = (two[0][1] + two[1][0]) / 2, line = new Map(); let q = two[1]; for (let y = y0; y > sole - H * .3; y--) { const r = runs(y).filter(([a, b]) => b > q[0] && a < q[1]); if (r.length !== 1 || r[0][0] < cut0 - H * .02 || r[0][1] - r[0][0] > (two[1][1] - two[1][0]) * 1.6) break; q = r[0]; line.set(y, q); crotch = y; }
    const open = y0 - crotch > H * .03, right = q[1]; if (!open) { crotch = y0; line.clear(); }
    // 裤子颜色和毛衣下摆的高度
    const legMid = round((q[0] + q[1]) / 2), col = [0, 1, 2].map(k => { const v = []; for (let y = crotch; y > crotch - H * .05; y--) for (let x = legMid - 3; x < legMid + 4; x++) v.push(u[(y * W + x) * 4 + k]); return median(v); });
    const hemOf = (d, x0, x1) => { const v = []; for (let x = round(x0); x < x1; x++) { let e = -1; for (let y = round(gy + H * .5); y < sole - H * .05; y++) if (d[(y * W + x) * 4 + 3] > 200 && shirt(d, (y * W + x) * 4)) e = y; if (e > 0) v.push(e); } return v.length > 5 ? median(v) : 0; }, mid = (two[0][0] + two[1][1]) / 2, hem = hemOf(u, mid - H * .06, mid + H * .06); if (!hem || sole - hem < H * .1) return null;
    // 一条腿：分叉以下照抄，分叉以上把最上面那几行往上接到衣服里面
    const top = round(hem - H * .05), lx0 = max(0, min(...[...line.values()].map(r => r[0]), q[0]) - 3), wide = q[1] - q[0], foot = canvas(W, sole - top + 3), fx = ctx(foot), base = min(crotch + round(H * .012), y0);
    fx.save(); fx.beginPath(); fx.rect(max(cut0, lx0 - H * .03), base - top, W, sole - base + 4); fx.clip(); fx.drawImage(o.u, 0, -top); fx.restore();
    if (!open) { fx.globalCompositeOperation = 'source-atop'; fx.fillStyle = '#3c2318'; fx.fillRect(cut0, 0, L, foot.height); fx.globalCompositeOperation = 'source-over'; }
    const r = line.get(base) || q; for (let y = 0; y < base - top; y++) fx.drawImage(foot, 0, base - top + 1, W, 1, 0, y, W, 1);
    const hands = [], leg = foot, hip = [(r[0] + r[1]) / 2, hem + H * .02], ankle = sole - H * .055;
    // 上半身：下摆以下的裤子和鞋去掉，手留着
    const upper = c => {
      const im = get(c), d = im.data, low = new Int32Array(W).fill(-1); for (let x = 0; x < W; x++) for (let y = round(gy + H * .5); y < hem + H * .05; y++) if (d[(y * W + x) * 4 + 3] > 200 && shirt(d, (y * W + x) * 4)) low[x] = y;
      const raw = low.slice(); for (let x = 0; x < W; x++) if (raw[x] > hem - H * .07) low[x] = median([...raw.slice(max(0, x - 5), x + 6)].filter(v => v > hem - H * .07));   // 下摆理平
      const under = new Uint8Array(W * T); for (let x = 0; x < W; x++) { const e = low[x] > hem - H * .07 ? low[x] : hem; for (let y = e + 1; y < T; y++) { const i = (y * W + x) * 4; if (d[i + 3] > 60 && jeans(d, i)) under[y * W + x] = 1; } }
      const thin = spread(under.map(v => 1 - v), W, T, 3).map(v => 1 - v), B = blobs(thin, W, T).list.filter(Boolean).filter(b => b.y0 < hem + H * .12 && b.n > H * H * .0006), pants = new Uint8Array(W * T), id = blobs(thin, W, T).id, ok = new Set(B.map(b => b.i)); for (let p = 0; p < W * T; p++) if (ok.has(id[p])) pants[p] = 1;
      const wipe = spread(pants, W, T, 3 + L); let bottom = 0; for (let p = 0; p < W * T; p++) { const x = p % W, y = (p - x) / W; if (wipe[p] && low[x] > hem - H * .07 && y <= low[x] + L) wipe[p] = 0; if (wipe[p] || y > hem + H * .17) d[p * 4 + 3] = 0; }
      const on = new Uint8Array(W * T); for (let p = 0; p < W * T; p++) on[p] = d[p * 4 + 3] > 60 ? 1 : 0; const K = blobs(on, W, T), big = K.list.filter(Boolean).reduce((a, b) => b.n > a.n ? b : a); for (let p = 0; p < W * T; p++) if (K.id[p] !== big.i) d[p * 4 + 3] = 0;
      const n = canvas(W, T); ctx(n).putImageData(im, 0, 0); return { n, ok: B.length > 0, low };
    }, A = upper(o.g), Z = upper(o.gc); if (!A.ok || !Z.ok) return null;
    // 上半身的腰在哪：裤子那几列的中间
    let a = W, b = 0; const G = get(o.g).data; for (let x = 0; x < W; x++) { const y = round(max(hem, A.low[x]) + H * .03), i = (y * W + x) * 4; if (G[i + 3] > 200 && jeans(G, i)) { a = min(a, x); b = max(b, x); } } if (b - a < H * .04) return null;
    return { up: A.n, upc: Z.n, leg, step: { top, hip, ankle, sole, waist: [(a + b) / 2, hem], wide, half: (b - a) / 2 } };
  }
  // 毛衣颜色：肚子那一段里最多的颜色
  function sweater(pair) {
    const q = pair.P.list.slice().sort((a, b) => a.x0 - b.x0)[0], h = q.y1 - q.y0, cx = (q.x0 + q.x1) / 2, r = (q.x1 - q.x0) * .13, d = ctx(pair.c).getImageData(round(cx - r), round(q.y0 + h * .57), round(r * 2), round(h * .13)).data, n = new Map();
    for (let i = 0; i < d.length; i += 4) { if (d[i] + d[i + 1] + d[i + 2] < 40) continue; const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4, v = n.get(k) || [0, 0, 0, 0]; v[0]++; for (let j = 0; j < 3; j++) v[j + 1] += d[i + j]; n.set(k, v); }
    const v = [...n.values()].sort((a, b) => b[0] - a[0])[0]; return hex(v.slice(1).map(s => s / v[0]));
  }
  // 项圈颜色：下巴下面那一圈里，头上没有的鲜艳颜色。没戴就返回空
  function collar(pair, sheet) {
    const q = pair.P.list.slice().sort((a, b) => a.x0 - b.x0)[1], cut = Cutout.cut(lift(pair.c, pair.P, q).img).img, e = Cutout.findEyes(cut, false); if (!e) return '';
    const face = Cutout.cut(lift(sheet.c, sheet.P, order(sheet.P.list)[5]).img).img, bins = c => { const d = ctx(c).getImageData(0, 0, c.width, c.height).data, s = new Map(); let t = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 250) { t++; const k = tone(d[i], d[i + 1], d[i + 2]); if (k >= 0) s.set(k, (s.get(k) || 0) + 1); } return [s, t]; }, [F, t] = bins(face);
    const g = gap(e.eyes), mx = (e.eyes[0][0] + e.eyes[1][0]) / 2, my = (e.eyes[0][1] + e.eyes[1][1]) / 2, X = max(0, round(mx - g * 1.1)), Y = round(my + g * .75), w = min(cut.width - X, round(g * 2.4)), h = min(cut.height - Y, round(g * 1.3)); if (w < 5 || h < 5) return '';
    const d = ctx(cut).getImageData(X, Y, w, h).data, n = new Map(); for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 250) continue; const k = tone(d[i], d[i + 1], d[i + 2]); if (k < 0 || (F.get(k) || 0) > t * .004) continue; const v = n.get(k) || [0, 0, 0, 0]; v[0]++; for (let j = 0; j < 3; j++) v[j + 1] += d[i + j]; n.set(k, v); }
    const v = [...n.values()].sort((a, b) => b[0] - a[0])[0]; return v && v[0] > g * g * .035 ? hex(v.slice(1).map(s => s / v[0])) : '';
  }
  const tone = (r, g, b) => { const a = max(r, g, b), i = min(r, g, b); if (a - i < 60 || a < 70) return -1; const h = a === r ? ((g - b) / (a - i) + 6) % 6 : a === g ? (b - r) / (a - i) + 2 : (r - g) / (a - i) + 4; return round(h * 4) % 24; };   // 只看颜色种类，灰的不算
  const hex = c => '#' + c.map(v => min(255, max(0, round(v))).toString(16).padStart(2, '0')).join('');
  const shade = c => hex([1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) * .86));

  /* ---------- 拼起来 ---------- */
  function build(got, info = {}) {   // got = { pair, pet, me, walk, body }，都是 classify 的结果
    const [, sitQ] = got.pair.P.list.slice().sort((a, b) => a.x0 - b.x0), poses = { sit: pose(got.pair.c, got.pair.P, sitQ, 'sit') }, cells = order(got.pet.P.list); ['lie', 'sleep', 'play', 'scratch', 'roll'].forEach((id, i) => { poses[id] = pose(got.pet.c, got.pet.P, cells[i], id); });
    if (got.walk) poses.walk = walkPose(got.walk, got.body);
    // 几张图里宠物大小不一样，用两眼的距离统一
    const g0 = poses.sit.gap || 1, rate = p => p.gap ? p.gap / g0 : 0, table = median(['lie', 'play', 'roll'].map(i => rate(poses[i])).filter(Boolean)) || .68;
    for (const id in poses) { const p = poses[id], r = id === 'sit' ? 1 : id === 'walk' ? rate(p) || 1 : rate(p) ? min(table * 1.15, max(table * .87, rate(p))) : table; p.unit = p.scale * r; delete p.gap; delete p.scale; }
    const mark = (c, person) => { const e = Cutout.findEyes(c, true), m = { ...(e || Cutout.guess(c, 'me')), blink: !!e, flip: false, size: 1 }; if (person) { const q = Cutout.findMouth(c, m.eyes); Object.assign(m, { mouth: q.at, mouthW: q.w, mouthH: q.h }); } return m; };
    const face = Cutout.cut(lift(got.pet.c, got.pet.P, cells[5]).img), me = Cutout.cut(lift(got.me.c, got.me.P, order(got.me.P.list)[0]).img), cloth = info.cloth || sweater(got.pair), band = info.collar ?? collar(got.pair, got.pet);
    const { sleeves, ...coat } = Cutout.coat(poses.sit) || {};
    return { owner: info.owner || '我', pet: info.pet || '宠物', kind: info.kind || 'other', clothes: { cloth, shade: shade(cloth), trim: '#fff3df' }, collar: band, person: Cutout.person(me, mark(me.img, true)), petHead: worker(poses.sit, face, mark(face.img, false), sleeves), walker: walker(got.me, got.pair), poses, badge: Cutout.badge(poses.sit), coat };
  }
  // 宠物自己上班时的头和身子。身子和头同一张图，只在画面里分两层
  function worker(sit, face, m, sleeves) {
    const b = m.blink ? Cutout.bust(sit, face.img, m.eyes) : null; if (!b) return Cutout.person(face, m, true);
    if (b.turned) {
      const head = Cutout.person(face, m, true), s = head.open.width / face.img.width; head.torso = b.torso; head.torsoK = s / b.k; head.torsoAt = [head.pivot[0] / head.torsoK - b.neck, -b.oy]; (sleeves || []).forEach((c, i) => { if (c) head['arm' + i] = c; }); return head;
    }
    const head = Cutout.person({ img: b.head }, { eyes: b.eyes, r: b.r, blink: true }, true); head.torso = b.torso; head.torsoAt = [-b.at[0], -b.at[1]]; head.torsoK = head.open.width / b.head.width; (sleeves || []).forEach((c, i) => { if (c) head['arm' + i] = c; }); return head;
  }
  // 走路那张头要在右边。画反了不能左右翻过来用，不然两边不一样的花纹就反了
  function reversed(got) { const q = got.P.list[0], cut = Cutout.cut(lift(got.c, got.P, q).img).img, e = Cutout.findEyes(cut, false); return !!e && (e.eyes[0][0] + e.eyes[1][0]) / 2 < cut.width * .45; }
  return { classify, build, shade, reversed, worker };
})();
