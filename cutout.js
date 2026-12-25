// 在浏览器里把一张纯色背景的图变成可以用的角色图：去背景、去掉边上的绿、只留主体、找眼睛、做闭眼图。
// 图片不会离开这台电脑。
const Cutout = (() => {
  const SIZE = 1024, INK = '#3b2016', { min, max, abs, round, hypot, sqrt } = Math;
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: max(1, round(w)), height: max(1, round(h)) });
  const ctx = c => c.getContext('2d', { willReadFrequently: true });
  const lum = (d, i) => d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
  const median = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : 0;

  // 连通块：返回每个点的编号和每块的范围
  function blobs(mask, w, h) {
    const id = new Int32Array(w * h), list = [null], stack = [];
    for (let s = 0; s < mask.length; s++) {
      if (!mask[s] || id[s]) continue;
      const n = list.length, b = { n: 0, x0: w, y0: h, x1: 0, y1: 0 }; id[s] = n; stack.push(s);
      while (stack.length) {
        const p = stack.pop(), x = p % w, y = (p - x) / w; b.n++; if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
        if (x && mask[p - 1] && !id[p - 1]) { id[p - 1] = n; stack.push(p - 1); } if (x < w - 1 && mask[p + 1] && !id[p + 1]) { id[p + 1] = n; stack.push(p + 1); }
        if (y && mask[p - w] && !id[p - w]) { id[p - w] = n; stack.push(p - w); } if (y < h - 1 && mask[p + w] && !id[p + w]) { id[p + w] = n; stack.push(p + w); }
      }
      list.push(b);
    }
    return { id, list };
  }
  const grow = (mask, w, h, r) => {   // 往外扩 r 个点
    const a = new Uint8Array(mask.length), b = new Uint8Array(mask.length);
    for (let y = 0; y < h; y++) { let e = -1e9; for (let x = 0; x < w; x++) { if (mask[y * w + x]) e = x; if (x - e <= r) a[y * w + x] = 1; } e = 1e9; for (let x = w - 1; x >= 0; x--) { if (mask[y * w + x]) e = x; if (e - x <= r) a[y * w + x] = 1; } }
    for (let x = 0; x < w; x++) { let e = -1e9; for (let y = 0; y < h; y++) { if (a[y * w + x]) e = y; if (y - e <= r) b[y * w + x] = 1; } e = 1e9; for (let y = h - 1; y >= 0; y--) { if (a[y * w + x]) e = y; if (e - y <= r) b[y * w + x] = 1; } }
    return b;
  };

  // 背景是什么颜色：看最外面一圈
  function background(d, w, h) {
    const px = []; for (let k = 0; k < 400; k++) { const e = k % 4, t = (k / 400), x = e < 2 ? round(t * (w - 1)) : e === 2 ? 2 : w - 3, y = e < 2 ? (e ? h - 3 : 2) : round(t * (h - 1)); px.push((y * w + x) * 4); }
    if (px.filter(i => d[i + 3] < 20).length > 300) return { type: 'clear' };
    const c = [0, 1, 2].map(k => median(px.map(i => d[i + k]))), near = px.filter(i => max(abs(d[i] - c[0]), abs(d[i + 1] - c[1]), abs(d[i + 2] - c[2])) < 42).length / px.length;
    if (near < .8) return { type: 'photo' };
    const green = c[1] - max(c[0], c[2]), pink = min(c[0], c[2]) - c[1];
    return green > 70 ? { type: 'key', k: 1, full: green } : pink > 70 ? { type: 'key', k: -1, full: pink } : { type: 'flat', c };
  }

  // 去背景。返回裁好的画布和提示
  function cut(img, size = SIZE) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, f = min(1, size / max(iw, ih)), w = round(iw * f), h = round(ih * f);
    const c = canvas(w, h), x = ctx(c); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
    const im = x.getImageData(0, 0, w, h), d = im.data, N = w * h, bg = background(d, w, h), note = [];
    if (bg.type === 'photo') throw Object.assign(new Error('photo'), { code: 'photo' });
    const a = new Float32Array(N);
    if (bg.type === 'clear') for (let p = 0; p < N; p++) a[p] = d[p * 4 + 3] / 255;
    else if (bg.type === 'key') {
      const spillAt = i => bg.k > 0 ? d[i + 1] - max(d[i], d[i + 2]) : min(d[i], d[i + 2]) - d[i + 1], back = new Uint8Array(N); for (let p = 0; p < N; p++) back[p] = spillAt(p * 4) > bg.full * .3 ? 1 : 0;
      const edge = grow(back, w, h, 4); for (let p = 0, i = 0; p < N; p++, i += 4) {
      if (!edge[p]) { a[p] = 1; continue; }   // 离背景远的绿色是衣服本来的颜色，不动
      const spill = spillAt(i);
      a[p] = spill > bg.full * .75 ? 0 : 1 - min(1, max(0, (spill - 14) / (bg.full * .75 - 14)));
      if (spill > 5) { if (bg.k > 0) d[i + 1] = max(d[i], d[i + 2]); else { d[i] = min(d[i], d[i + 1] + 5); d[i + 2] = min(d[i + 2], d[i + 1] + 5); } }
      if (bg.k > 0 && a[p]) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; if (v < 95 && d[i + 1] > d[i + 2] + 8 && d[i + 1] > d[i] * .78) { d[i] = v * 1.55; d[i + 1] = v * .85; d[i + 2] = v * .6; } }   // 描边被绿底染成了墨绿，换回深棕
      }
    } else {   // 白底之类：只从外往里去掉相近的颜色，主体里面同色的地方保留
      const dist = i => max(abs(d[i] - bg.c[0]), abs(d[i + 1] - bg.c[1]), abs(d[i + 2] - bg.c[2])), like = new Uint8Array(N); for (let p = 0; p < N; p++) like[p] = dist(p * 4) < 34 ? 1 : 0;
      const { id, list } = blobs(like, w, h), out = new Set(); for (let k = 0; k < w; k++) out.add(id[k]).add(id[N - 1 - k]); for (let k = 0; k < h; k++) out.add(id[k * w]).add(id[k * w + w - 1]); out.delete(0);
      const o = new Uint8Array(N); for (let p = 0; p < N; p++) o[p] = out.has(id[p]) ? 1 : 0; const near = grow(o, w, h, 2);
      for (let p = 0; p < N; p++) a[p] = o[p] ? 0 : near[p] ? min(1, dist(p * 4) / 110) : 1;
      note.push('背景不是纯绿色。如果边缘有残留，请用绿色背景重新生成。');
    }
    // 只留最大的一块和离得近的大块，晃动线、文字这类小碎块去掉
    const solid = new Uint8Array(N); for (let p = 0; p < N; p++) solid[p] = a[p] > .5 ? 1 : 0;
    const { id, list } = blobs(solid, w, h); let big = 0; list.forEach((b, i) => { if (b && (!big || b.n > list[big].n)) big = i; });
    if (!big || list[big].n < N * .02) throw Object.assign(new Error('empty'), { code: 'empty' });
    const keep = new Uint8Array(N); for (let p = 0; p < N; p++) keep[p] = id[p] && list[id[p]].n > list[big].n * .02 ? 1 : 0;
    const others = list.filter((b, i) => b && i !== big && b.n > list[big].n * .25).length; if (others) note.push('图里好像不止一个主体。每张图只放一只宠物或一个头像。');
    const near = grow(keep, w, h, 3); let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let p = 0; p < N; p++) { if (!near[p]) a[p] = 0; if (a[p] > .3) { const X = p % w, Y = (p - X) / w; x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y); } }
    const touch = bg.type !== 'clear' && (x0 < 3 || y0 < 3 || x1 > w - 4 || y1 > h - 4); if (touch) note.push('主体碰到了图片边缘，可能被裁掉了一部分。');
    // 半透明的边缘换成最近的实心处的颜色，不留绿边
    const src = d.slice();
    for (let p = 0; p < N; p++) if (a[p] > 0 && a[p] < .97 && bg.type !== 'clear') {
      const X = p % w, Y = (p - X) / w; let r = 0, q = 0, b = 0, n = 0;
      for (let z = 1; z < 4 && !n; z++) for (let v = max(0, Y - z); v <= min(h - 1, Y + z); v++) for (let u = max(0, X - z); u <= min(w - 1, X + z); u++) { const s = v * w + u; if (a[s] >= .97) { r += src[s * 4]; q += src[s * 4 + 1]; b += src[s * 4 + 2]; n++; } }
      if (n) { d[p * 4] = r / n; d[p * 4 + 1] = q / n; d[p * 4 + 2] = b / n; }
    }
    for (let p = 0; p < N; p++) d[p * 4 + 3] = round(a[p] * 255);
    x.putImageData(im, 0, 0); const o = canvas(x1 - x0 + 5, y1 - y0 + 5); ctx(o).drawImage(c, 2 - x0, 2 - y0);
    return { img: o, at: [x0 - 2, y0 - 2], unit: max(w, h) / 1000, note };   // unit：同一套图用同样的画幅，按它换算大小
  }

  // 找两只眼睛：两块大小相近、左右分开的深色圆块。找不到返回 null，由用户自己标。
  function findEyes(c, person) {
    const f = min(1, 520 / max(c.width, c.height)), w = round(c.width * f), h = round(c.height * f), s = canvas(w, h), x = ctx(s); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data; let best = null;
    for (const level of [62, 85, 48, 110]) {
      const m = new Uint8Array(w * h); for (let p = 0; p < m.length; p++) m[p] = d[p * 4 + 3] > 200 && lum(d, p * 4) < level ? 1 : 0;
      const cand = blobs(m, w, h).list.filter(Boolean).map(b => ({ ...b, w: b.x1 - b.x0 + 1, h: b.y1 - b.y0 + 1 })).filter(b => { const q = min(b.w, b.h) / w, r = b.w / b.h; return q > .025 && max(b.w, b.h) / w < .27 && r > .45 && r < 2.1 && b.n / (b.w * b.h) > .33; }).map(b => ({ ...b, x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }));
      for (const a of cand) for (const b of cand) {
        const dx = b.x - a.x, dy = abs(b.y - a.y), g = hypot(dx, dy) / w; if (dx <= 0 || dy > dx * .85 || g < .12 || g > .62) continue;
        const like = min(a.n, b.n) / max(a.n, b.n), shape = min(a.h, b.h) / max(a.h, b.h); if (like < .55 || shape < .65) continue;
        const r = (min(a.w, a.h) + min(b.w, b.h)) / 4, ratio = r * 2 / hypot(dx, dy); if (ratio > .75 || ratio < .1) continue;
        const mid = (a.x + b.x) / 2 / w, high = (a.y + b.y) / 2 / h;
        const score = like + shape + min(.5, sqrt(a.n + b.n) / w * 4) - dy / dx * (person ? 2 : .5) - (person ? abs(mid - .5) * 4 + (high < .35 ? 1 : 0) : (high > .72 ? 1 : 0));
        if (!best || score > best.score + .15) best = { score, eyes: [[a.x / f, a.y / f], [b.x / f, b.y / f]], r: r / f * (person ? 1.15 : 1.2) };
      }
      if (best) break;
    }
    return best && { eyes: best.eyes, r: best.r };
  }
  const guess = (c, id) => {   // 没找到时先放在大概的位置
    const at = { me: [.34, .62, .66, .62], sit: [.28, .32, .54, .33], lie: [.2, .4, .44, .4], play: [.2, .5, .44, .5], scratch: [.32, .36, .58, .36], roll: [.22, .32, .46, .24], walk: [.56, .37, .8, .37], sleep: [.2, .55, .44, .55] }[id], [a, b, e, f] = at;
    return { eyes: [[a * c.width, b * c.height], [e * c.width, f * c.height]], r: hypot((e - a) * c.width, (f - b) * c.height) * .19 };
  };

  // 嘴：两眼下方、和肤色差得多的最宽一块
  function findMouth(c, eyes) {
    const [l, r] = eyes, gap = hypot(r[0] - l[0], r[1] - l[1]), mx = (l[0] + r[0]) / 2, my = (l[1] + r[1]) / 2, skin = colorAt(c, mx, my + gap * .06, gap * .06), X = max(0, round(mx - gap * .55)), Y = round(my + gap * .32), W = min(c.width - X, round(gap * 1.1)), H = min(c.height - Y, round(gap * .75)), none = { at: [mx, my + gap * .55], w: gap * .36, h: gap * .1 };
    if (W < 8 || H < 8) return none;
    const d = ctx(c).getImageData(X, Y, W, H).data, m = new Uint8Array(W * H); for (let p = 0; p < m.length; p++) { const i = p * 4; m[p] = d[i + 3] > 240 && abs(d[i] - skin[0]) + abs(d[i + 1] - skin[1]) + abs(d[i + 2] - skin[2]) > 130 ? 1 : 0; }
    // 嘴线常常断成几段，先取最宽的一段，再把同一高度的都并进来
    const all = blobs(grow(m, W, H, 3), W, H).list.filter(b => b && b.x0 > 0 && b.y0 > 0 && b.x1 < W - 1 && b.y1 < H - 1 && b.y1 - b.y0 < gap * .45).sort((a, b) => b.x1 - b.x0 - a.x1 + a.x0), best = all[0], mid = b => (b.y0 + b.y1) / 2;
    if (!best || best.x1 - best.x0 < gap * .1) return none;
    const near = all.filter(b => abs(mid(b) - mid(best)) < gap * .1), x0 = min(...near.map(b => b.x0)), x1 = max(...near.map(b => b.x1)), y0 = min(...near.map(b => b.y0)), y1 = max(...near.map(b => b.y1));
    if (abs((x0 + x1) / 2 + X - mx) > gap * .2) return none;
    return { at: [(x0 + x1) / 2 + X, (y0 + y1) / 2 + Y], w: x1 - x0 - 6, h: y1 - y0 - 6 };
  }

  // 用周围干净的颜色把几块椭圆填平（眼睛、嘴）
  function fill(c, spots, spread) {
    const w = c.width, h = c.height, o = canvas(w, h), x = ctx(o); x.drawImage(c, 0, 0);
    for (const { x: cx, y: cy, rx, ry, tilt = 0, core = 0, skin } of spots) {
      const pad = spread * 2.2, X = max(0, round(cx - rx - pad)), Y = max(0, round(cy - ry - pad)), W = min(w, round(cx + rx + pad)) - X, H = min(h, round(cy + ry + pad)) - Y; if (W < 3 || H < 3) continue;
      const im = x.getImageData(X, Y, W, H), d = im.data, N = W * H, C = Math.cos(tilt), S = Math.sin(tilt), q = new Float32Array(N), ring = [[], [], []];
      for (let p = 0; p < N; p++) { const u = p % W + X - cx, v = (p - p % W) / W + Y - cy, e = hypot((u * C + v * S) / rx, (v * C - u * S) / ry); q[p] = e; if (e > 1 && e < 1.35 && d[p * 4 + 3] > 240) for (let k = 0; k < 3; k++) ring[k].push(d[p * 4 + k]); }
      let base = ring.map(median); if (skin && max(...base.map((v, k) => abs(v - skin[k]))) > 24) base = skin;   // 眼镜框会把取到的颜色带偏，这时用脸上的肤色
      const ok = new Float32Array(N), sum = [0, 1, 2].map(() => new Float32Array(N));
      const line = new Uint8Array(N); for (let p = 0; p < N; p++) line[p] = d[p * 4 + 3] > 200 && lum(d, p * 4) < lum(base, 0) * .5 ? 1 : 0;
      const bl = blobs(line, W, H), long = bl.list.map(b => b && (b.x1 - b.x0 > rx * 2.15 || b.y1 - b.y0 > ry * 2.4 || b.x0 < 1 || b.y0 < 1 || b.x1 > W - 2 || b.y1 > H - 2));   // 刘海、眼镜框这类长线条不抹掉
      for (let p = 0; p < N; p++) if (q[p] > 1.04 && d[p * 4 + 3] > 250 && max(abs(d[p * 4] - base[0]), abs(d[p * 4 + 1] - base[1]), abs(d[p * 4 + 2] - base[2])) < 36) { ok[p] = 1; for (let k = 0; k < 3; k++) sum[k][p] = d[p * 4 + k]; }
      const R = max(2, round(spread)); for (const f of [ok, ...sum]) for (let n = 0; n < 3; n++) box(f, W, H, R);
      const stay = grow(Uint8Array.from(line, (v, p) => v && long[bl.id[p]] ? 1 : 0), W, H, 2);
      for (let p = 0; p < N; p++) {
        if (q[p] > 1.06 || stay[p] && q[p] > core) continue; const t = min(1, (1.06 - q[p]) / .1);
        for (let k = 0; k < 3; k++) { const v = ok[p] > 1e-4 ? sum[k][p] / ok[p] : base[k]; d[p * 4 + k] = d[p * 4 + k] * (1 - t) + v * t; }
      }
      x.putImageData(im, X, Y);
    }
    return o;
  }
  // 宠物闭眼：眼睛周围可能一半橘一半白。看外面一圈有哪几种毛色，里面每一点跟着离它近的那种走，花纹就接得上
  function fillFur(c, spots, spread) {
    const w = c.width, h = c.height, o = canvas(w, h), x = ctx(o); x.drawImage(c, 0, 0); const src = ctx(c).getImageData(0, 0, w, h).data;
    for (const spot of spots) {
      const { x: cx, y: cy, rx, ry, tilt = 0 } = spot, C = Math.cos(tilt), S = Math.sin(tilt), sets = [], ring = [];
      for (let n = 0; n < 72; n++) for (const e of [1.1, 1.17, 1.24, 1.31]) { const a = n / 72 * 2 * Math.PI, u = Math.cos(a) * rx * e, v = Math.sin(a) * ry * e, X = round(cx + u * C - v * S), Y = round(cy + u * S + v * C), i = (Y * w + X) * 4; if (X < 0 || Y < 0 || X >= w || Y >= h || src[i + 3] < 250 || lum(src, i) < 80 && src[i] - src[i + 2] > 8) continue; ring.push([X, Y, src[i], src[i + 1], src[i + 2]]); }
      for (const p of ring) { let s = sets.find(s => max(...[0, 1, 2].map(k => abs(s.c[k] / s.n - p[k + 2]))) < 42); if (!s) sets.push(s = { c: [0, 0, 0], n: 0, at: [] }); s.n++; for (let k = 0; k < 3; k++) s.c[k] += p[k + 2]; s.at.push(p); }
      const use = sets.filter(s => s.n > ring.length * .06); if (ring.length < 40 || !use.length) { const f = fill(o, [spot], spread); x.drawImage(f, 0, 0); continue; } for (const s of use) s.c = s.c.map(v => v / s.n);
      const R = max(rx, ry) * 1.1, X = max(0, round(cx - R)), Y = max(0, round(cy - R)), im = x.getImageData(X, Y, min(w, round(cx + R)) - X, min(h, round(cy + R)) - Y), d = im.data;
      for (let p = 0; p < d.length / 4; p++) {
        const gx = p % im.width + X, gy = (p / im.width | 0) + Y, u = gx - cx, v = gy - cy, e = hypot((u * C + v * S) / rx, (v * C - u * S) / ry); if (e > 1.1) continue;
        const near = use.map(s => { let t = 0; for (const q of s.at) t += 1 / ((q[0] - gx) ** 2 + (q[1] - gy) ** 2 + 4) ** 1.5; return t ** 6; }), all = near.reduce((a, b) => a + b, 0), t = min(1, (1.1 - e) / .08);
        for (let k = 0; k < 3; k++) d[p * 4 + k] = d[p * 4 + k] * (1 - t) + near.reduce((a, n, j) => a + n * use[j].c[k], 0) / all * t;
      }
      x.putImageData(im, X, Y);
    }
    return o;
  }
  function box(f, w, h, r) {
    const t = new Float32Array(max(w, h));
    const run = (o, step, n) => { let s = 0; for (let i = -r; i < n; i++) { if (i + r < n) s += f[o + (i + r) * step]; if (i - r - 1 >= 0) s -= f[o + (i - r - 1) * step]; if (i >= 0) t[i] = s / (2 * r + 1); } for (let i = 0; i < n; i++) f[o + i * step] = t[i]; };
    for (let y = 0; y < h; y++) run(y * w, 1, w); for (let x = 0; x < w; x++) run(x, w, h);
  }
  const eyeSpots = (eyes, r, wide) => { const tilt = Math.atan2(eyes[1][1] - eyes[0][1], eyes[1][0] - eyes[0][0]); return eyes.map(([x, y]) => ({ x, y, rx: r * wide, ry: r * 1.24, tilt: abs(tilt) > .12 ? tilt : 0, core: .72 })); };

  function colorAt(c, x, y, r) {
    const q = max(2, round(r)), X = min(max(0, round(x - q)), max(0, c.width - 2 * q)), Y = min(max(0, round(y - q)), max(0, c.height - 2 * q)), d = ctx(c).getImageData(X, Y, 2 * q, 2 * q).data, v = [[], [], []];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 240) for (let k = 0; k < 3; k++) v[k].push(d[i + k]); return v[0].length ? v.map(median) : [253, 226, 204];
  }
  const css = (c, k = 1) => `rgb(${c.map(v => round(v * k)).join(',')})`;

  // 头像：统一大小，让下巴和眼睛落在动画需要的位置
  // 毛色：整张图里最多的、不是描边的颜色
  function mainColor(c) {
    const d = ctx(c).getImageData(0, 0, c.width, c.height).data, n = new Map(); for (let i = 0; i < d.length; i += 28) { if (d[i + 3] < 250) continue; const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4, v = n.get(k) || [0, 0, 0, 0]; v[0]++; v[1] += d[i]; v[2] += d[i + 1]; v[3] += d[i + 2]; n.set(k, v); }
    const all = [...n.values()].sort((a, b) => b[0] - a[0]), total = all.reduce((s, v) => s + v[0], 0), dark = v => v[1] + v[2] + v[3] < v[0] * 200, best = all.find(v => !dark(v)), pick = best && best[0] > total * .06 ? best : all[0]; return [pick[1] / pick[0], pick[2] / pick[0], pick[3] / pick[0]];
  }
  // 宠物的鼻子和嘴常常连在一起。成块的是鼻头，细线是嘴。只抹掉嘴线，鼻头、人中和周围的花纹都不动
  function petMouth(o, eyes, r) {
    const gap = hypot(eyes[1][0] - eyes[0][0], eyes[1][1] - eyes[0][1]), mx = (eyes[0][0] + eyes[1][0]) / 2, my = (eyes[0][1] + eyes[1][1]) / 2, X = max(0, round(mx - gap * .62)), W = min(o.width - X, round(gap * 1.24)), Y = max(0, round(my)), H = min(o.height - Y, round(gap * 1.05)), none = { at: [mx, my + gap * .5] };
    if (W < 20 || H < 20) return none;
    const x = ctx(o), im = x.getImageData(X, Y, W, H), d = im.data, N = W * H, cx = round(mx - X), light = [];
    for (let y = round(gap * .3); y < min(H, gap * .8); y += 3) for (let u = round(cx - gap * .3); u < cx + gap * .3; u += 3) { const i = (y * W + u) * 4; if (d[i + 3] > 250) light.push(lum(d, i)); }
    const base = median(light), dark = base < 80, m = new Uint8Array(N);   // 毛色很深时，嘴也可能是浅色的线
    for (let p = 0; p < N; p++) { const u = p % W, y = (p - u) / W, v = lum(d, p * 4); m[p] = d[p * 4 + 3] > 240 && (v < base * .68 && base - v > 12 || dark && v > base + 40) && eyes.every(e => hypot(u + X - e[0], y + Y - e[1]) > r * 1.7) ? 1 : 0; }
    const out = blobs(m.map(v => 1 - v), W, H), open = b => b.x0 < 1 || b.y0 < 1 || b.x1 > W - 2 || b.y1 > H - 2; for (let p = 0; p < N; p++) if (!m[p] && !open(out.list[out.id[p]])) m[p] = 1;   // 鼻头里的高光和粉色也算鼻头
    const all = blobs(m, W, H), mid = b => abs((b.x0 + b.x1) / 2 - cx) < gap * .16, R = max(2, round(gap * .036)), shrunk = grow(m.map(v => 1 - v), W, H, R).map(v => 1 - v), solid = blobs(shrunk, W, H);
    const noses = solid.list.filter((b, i) => b && mid(b) && b.y0 < gap * .75 && !open(b)).sort((a, b) => a.y0 - b.y0), nose = noses[0], keep = nose ? grow(Uint8Array.from(solid.id, i => i && solid.list[i] === nose ? 1 : 0), W, H, R + 2) : new Uint8Array(N), under = nose ? nose.y1 + R : gap * .3;
    // 嘴线：鼻头下面、挨着正中间的几笔。胡须离得远，不算
    const left = blobs(m.map((v, p) => v && !keep[p] && (p / W | 0) > (nose ? nose.y0 + R : 0) ? 1 : 0), W, H), lines = left.list.map((b, i) => ({ b, i })).filter(({ b }) => b && !open(b) && b.n > gap * .15 && b.x0 < cx + gap * .22 && b.x1 > cx - gap * .22 && b.y1 > under && b.y0 < under + gap * .22);
    const line = lines.reduce((a, { b }) => ({ x0: min(a.x0, b.x0), x1: max(a.x1, b.x1), y0: min(a.y0, b.y0), y1: max(a.y1, b.y1) }), { x0: W, x1: 0, y0: H, y1: 0 }), ids = new Set(lines.map(l => l.i));
    if (line.x1 - line.x0 < gap * .12) return nose ? { at: [(nose.x0 + nose.x1) / 2 + X, min(under + gap * .12, H - 4) + Y] } : none;
    const c = round(nose ? (nose.x0 + nose.x1) / 2 : (line.x0 + line.x1) / 2), n = max(1, round(gap * .012)), low = []; for (let u = c - n; u <= c + n; u++) for (let y = line.y1; y >= line.y0; y--) if (ids.has(left.id[y * W + u])) { low.push(y); break; }
    if (!low.length) return { at: [c + X, line.y1 - gap * .1 + Y] };   // 正中间断开，认得不准，就一笔都不抹
    const join = median(low) - gap * .025, ink = [[], [], []], wipe = new Uint8Array(N);
    for (let p = 0; p < N; p++) if (ids.has(left.id[p])) { const u = p % W, y = (p - u) / W; for (let k = 0; k < 3; k++) ink[k].push(d[p * 4 + k]); if (y > join - gap * .02 || abs(u - c) > gap * .05) wipe[p] = 1; }
    // 从边上往里一圈一圈补，补的是紧挨着的颜色
    let todo = grow(wipe, W, H, max(3, round(gap * .018))); for (let p = 0; p < N; p++) if (keep[p]) todo[p] = 0; const hole = todo.slice();
    for (let turn = 0; turn < 80; turn++) {
      const ready = []; for (let p = 0; p < N; p++) { if (!todo[p]) continue; const s = [0, 0, 0]; let t = 0; for (let a = -2; a <= 2; a++) for (let e = -2; e <= 2; e++) { const u = p % W + e, y = (p / W | 0) + a, q = y * W + u; if (u < 0 || y < 0 || u >= W || y >= H || todo[q] || keep[q] || m[q] && !hole[q] || d[q * 4 + 3] < 250) continue; t++; for (let k = 0; k < 3; k++) s[k] += d[q * 4 + k]; } if (t > 2) ready.push([p, s.map(v => v / t)]); }
      if (!ready.length) break; for (const [p, s] of ready) { todo[p] = 0; for (let k = 0; k < 3; k++) d[p * 4 + k] = s[k]; }
    }
    for (let p = 0; p < N; p++) if (!hole[p] || todo[p]) d[p * 4 + 3] = 0;
    const patch = canvas(W, H); ctx(patch).putImageData(im, 0, 0); return { at: [c + X, join + Y], half: (line.x1 - line.x0) / 2, ink: ink.map(median), patch, patchAt: [X, Y] };
  }
  // 肤色：脸上取五处，用不深不浅的那一处，这样碰到眼镜框或刘海也不会取错
  function faceColor(o, eyes, mouth) {
    const mx = (eyes[0][0] + eyes[1][0]) / 2, my = (eyes[0][1] + eyes[1][1]) / 2, gap = hypot(eyes[1][0] - eyes[0][0], eyes[1][1] - eyes[0][1]), low = mouth[1] - my;
    return [[mx - gap * .3, my + low * .6], [mx + gap * .3, my + low * .6], [mx, my + low * .72], [mouth[0] - gap * .1, mouth[1] + low * .28], [mouth[0] + gap * .1, mouth[1] + low * .28]].map(([a, b]) => colorAt(o, a, b, 7)).sort((a, b) => lum(a, 0) - lum(b, 0))[2];
  }
  // pet：宠物的头，用在“宠物自己上班”里
  function person(src, mark, pet = false) {
    const [l, r] = mark.eyes, gap = hypot(r[0] - l[0], r[1] - l[1]), mid = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2], c = src.img;
    // 下巴：两眼中间往下，最低的不透明处
    const col = ctx(c).getImageData(min(c.width - 1, max(0, round(mid[0]))), 0, 1, c.height).data; let chin = c.height - 1; while (chin > mid[1] && col[chin * 4 + 3] < 128) chin--;
    const top = 0;
    const s = pet ? min(560 / max(1, chin - top), 700 / c.width) : min(sqrt(652 / max(1, chin - top) * (255 / gap)), 690 / max(1, chin - top), 820 / c.width), o = canvas(c.width * s, c.height * s), x = ctx(o); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height);
    const at = p => [p[0] * s, p[1] * s], eyes = [at(l), at(r)], R = mark.r * s, lips = pet ? petMouth(o, eyes, R) : null, mouth = pet ? lips.at : at(mark.mouth), skin = pet ? mainColor(o) : faceColor(o, eyes, mouth);
    const none = pet ? fillFur(o, eyeSpots(eyes, R, 1.24), 9) : fill(o, eyeSpots(eyes, R, 1.5).map(e => ({ ...e, skin })), 13), mr = pet ? [min(80, max(46, gap * s * .27)), 25] : [min(110, max(60, gap * s * .29, (mark.mouthW || 0) * s * .5 + 14)), min(52, max(27, (mark.mouthH || 0) * s * .5 + 14))], my = mouth[1] + (pet ? 13 : 0), patch = fill(o, [{ x: mouth[0], y: my, rx: mr[0], ry: mr[1], core: 9 }], 11), chinAt = [round(mouth[0] - mr[0] - 8), round(my - mr[1] - 6)], ch = canvas(mr[0] * 2 + 16, mr[1] * 2 + 12), k = ctx(ch);
    k.drawImage(patch, -chinAt[0], -chinAt[1]); k.globalCompositeOperation = 'destination-in'; k.translate(ch.width / 2, ch.height / 2); k.scale(mr[0] / mr[1], 1); const g = k.createRadialGradient(0, 0, mr[1] * .86, 0, 0, mr[1]); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); k.fillStyle = g; k.fillRect(-199, -199, 398, 398);
    const own = pet && lips.patch, empty = pet && !own ? canvas(4, 4) : null;
    return { open: o, none, chin: own || empty || ch, chinAt: own ? lips.patchAt : chinAt, ...(own ? { lipW: round(min(68, max(40, lips.half * .75))) } : {}), eyes, r: R, mouth, pivot: [mid[0] * s, chin * s - 7], skin: css(skin), shadow: css(skin, .9), ink: lum(skin, 0) < 90 ? '#e6d3c6' : INK, lip: own ? css(lips.ink) : pet ? lum(skin, 0) < 90 ? '#e6d3c6' : INK : lum(skin, 0) > 120 ? '#a8483f' : '#5e2320', blink: mark.blink !== false };
  }
  // 宠物的一个姿势：缩到画面需要的大小，做一张闭眼的
  function pose(src, mark, id) {
    const c = src.img, s = min(1, 760 / max(c.width, c.height)), o = canvas(c.width * s, c.height * s), x = ctx(o); x.imageSmoothingQuality = 'high'; if (mark.flip) { x.translate(o.width, 0); x.scale(-1, 1); } x.drawImage(c, 0, 0, o.width, o.height);
    const out = { open: o, unit: src.unit * s, size: mark.size || 1, eyes: null, closed: null }; if (id === 'sleep' || mark.blink === false || !mark.eyes) return out;
    let eyes = mark.eyes.map(([a, b]) => [mark.flip ? o.width - a * s : a * s, b * s]); if (mark.flip) eyes = [eyes[1], eyes[0]]; const R = mark.r * s, z = fillFur(o, eyeSpots(eyes, R, 1.36), max(4, R * .4)), y = ctx(z), t = Math.atan2(eyes[1][1] - eyes[0][1], eyes[1][0] - eyes[0][0]);
    const dark = lum(colorAt(z, eyes[0][0], eyes[0][1], R * .5), 0) < 95; y.strokeStyle = dark ? '#d9c6b8' : INK; y.lineWidth = max(3, R * .22); y.lineCap = 'round';
    for (const [a, b] of eyes) { y.save(); y.translate(a, b); y.rotate(t); y.beginPath(); y.moveTo(-R * .85, R * .12); y.quadraticCurveTo(0, -R * .55, R * .85, R * .12); y.stroke(); y.restore(); }
    out.eyes = eyes; out.r = R; out.closed = z; return out;
  }
  // 宠物上班时的身子是代码画的：从坐姿图上取身体、胸口、左右前腿和脚的颜色，白胸口、白袜子、两边不一样的腿才不会丢
  function coat(p) {
    if (!p.eyes) return null; const c = p.open, w = c.width, h = c.height, d = ctx(c).getImageData(0, 0, w, h).data, [l, r] = p.eyes, gap = hypot(r[0] - l[0], r[1] - l[1]), mx = (l[0] + r[0]) / 2, my = (l[1] + r[1]) / 2;
    const ok = i => d[i + 3] > 250 && d[i] + d[i + 1] + d[i + 2] > 60, line = i => lum(d, i) < 75 && d[i] - d[i + 2] > 8;   // 描边是深棕色；黑毛偏灰，不算描边
    const most = (x0, y0, x1, y1) => { const n = new Map(); let all = 0; for (let y = max(0, round(y0)); y < min(h, y1); y++) for (let x = max(0, round(x0)); x < min(w, x1); x++) { const i = (y * w + x) * 4; if (!ok(i) || line(i)) continue; all++; const k = (d[i] >> 5) << 6 | (d[i + 1] >> 5) << 3 | d[i + 2] >> 5, v = n.get(k) || [0, 0, 0, 0]; v[0]++; for (let j = 0; j < 3; j++) v[j + 1] += d[i + j]; n.set(k, v); } if (all < 30) return null; const v = [...n.values()].sort((a, b) => b[0] - a[0])[0]; return v.slice(1).map(s => s / v[0]); };
    // 前脚：最下面一段里，靠头那边的两块，中间隔着描边
    const found = []; let feet = null, row = 0; for (let f = .97; f > .82; f -= .01) { const y = round(h * f), runs = []; let a = -1; for (let x = 0; x <= w; x++) { const i = (y * w + x) * 4, v = x < w && ok(i) && !line(i); if (v && a < 0) a = x; else if (!v && a >= 0) { if (x - a > gap * .22) runs.push([a, x]); a = -1; } } const near = runs.filter(([a, b]) => (a + b) / 2 > mx - gap * 1.5 && (a + b) / 2 < mx + gap * 1.7); if (near.length >= 2 && near[1][0] - near[0][1] < gap * 1.2) found.push([near.slice(0, 2), y]); }
    // 两只前脚不一样高，最低那一行可能只碰到一只，把后脚错当前脚：取最靠左的那只已经出现的最低一行
    const far = min(...found.map(([[q]]) => q[0] + q[1])), hit = found.find(([[q]]) => q[0] + q[1] < far + gap * .5); if (hit) [feet, row] = hit;
    const body = most(0, my + gap * 1.5, w, h * .93), out = { body: body && css(body), shade: body && css(body, .9) }; if (!feet) return out; const mid = (feet[0][1] + feet[1][0]) / 2, neck = my + gap * 1.7, at = (y0, y1) => feet.map(([a, b]) => most(a, h * y0, b, h * y1)), name = v => v && css(v);
    out.chest = name(most(mid - gap * .3, neck, mid + gap * .3, neck + (h * .9 - neck) * .45)); out.paws = at(.89, .97).map(name); out.legs = at(.74, .82).map(name); out.sleeves = feet.map(f => sleeve(p, f, row, my + gap * 1.5)); return out;
  }
  // 宠物上班：头、脖子、胸口都从同一张坐姿图上切下来。没动的时候和原图一模一样，花纹自然对得上。
  // 单独画的那张头（face）只用来认出头的边界。对不上时返回 null，还用原来的办法
  function bust(sit, face, faceEyes) {
    if (!sit.eyes) return null; const c = sit.open, w = c.width, h = c.height, g0 = e => hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), mid = e => [(e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2], gap = g0(sit.eyes), [mx, my] = mid(sit.eyes), [fx, fy] = mid(faceEyes), k0 = gap / g0(faceEyes), src = ctx(c).getImageData(0, 0, w, h), d = src.data;
    const place = (k, dx, dy, f = 1) => { const o = canvas(w * f, h * f); ctx(o).drawImage(face, (mx - fx * k + dx) * f, (my - fy * k + dy) * f, face.width * k * f, face.height * k * f); return ctx(o).getImageData(0, 0, o.width, o.height).data; };
    const f = .25, W = round(w * f), H = round(h * f), small = canvas(W, H); ctx(small).drawImage(c, 0, 0, W, H); const sd = ctx(small).getImageData(0, 0, W, H).data, low = round((my + gap * .45) * f); let best = null;
    for (const z of [.7, .78, .86, .9, .94, .98, 1.02, 1.06, 1.1, 1.14, 1.22]) for (let dy = -.16; dy < .17; dy += .04) for (let dx = -.24; dx < .25; dx += .04) { const m = place(k0 * z, dx * gap, dy * gap, W / w); let i = 0, u = 0; for (let y = 0; y < low; y++) for (let x = 0; x < W; x++) { const a = sd[(y * W + x) * 4 + 3] > 128, b = m[(y * W + x) * 4 + 3] > 128; if (a && b) i++; if (a || b) u++; } const v = i / u; if (!best || v > best.v) best = { v, z, dx, dy }; }
    if (best.v < .55) return null; const turned = best.v < .84 || !petMouth(c, sit.eyes, sit.r).patch;   // 坐姿图里头是侧着的：头用正脸那张，脖子和身子用坐姿图
    // 下巴：沿着头的下边缘，看上下挪多少时描边最深
    const M = place(k0 * best.z, best.dx * gap, best.dy * gap), on = p => M[p * 4 + 3] > 128, edge = []; let x0 = w, x1 = 0; for (let x = 0; x < w; x++) for (let y = h - 1; y >= 0; y--) if (on(y * w + x)) { edge[x] = y; x0 = min(x0, x); x1 = max(x1, x); break; }
    let chin = { v: -1, t: 0 }; for (let t = round(-gap * .22); t <= gap * .22; t++) { let n = 0, s = 0; for (let x = round(mx - gap * .7); x < mx + gap * .7; x++) { const y = (edge[x] ?? -99) + t, i = (y * w + x) * 4; if (y < 0 || y >= h || d[i + 3] < 200) continue; n++; s += max(0, 190 - lum(d, i)); } const v = n ? s / n - abs(t) / gap * 40 : -1; if (v > chin.v) chin = { v, t }; }
    const line = max(2, round(gap * .035)), head = new Uint8Array(w * h), eyeY = my + gap * .35; for (let p = 0; p < w * h; p++) { const x = p % w, y = (p - x) / w; if (d[p * 4 + 3] < 8 || x < x0 - gap * .15 || x > x1 + gap * .15) continue; const cx = min(x1, max(x0, x)), end = (edge[cx] ?? 0) + chin.t * min(1, max(0, 1 - abs(x - mx) / (gap * 1.3)) * 2) + line; if (y < my || y <= end && (x >= x0 && x <= x1 || y < eyeY)) head[p] = 1; }
    if (turned) { const y0 = (edge[round(mx)] ?? my + gap) + chin.t - gap * .3; for (let p = 0; p < w * h; p++) if (d[p * 4 + 3] > 8 && p / w < y0) head[p] = 1; }
    const cut = (keep, soft) => { const o = canvas(w, h), im = ctx(o).createImageData(w, h); im.data.set(d); for (let p = 0; p < w * h; p++) if (!keep(p)) im.data[p * 4 + 3] = 0; ctx(o).putImageData(im, 0, 0); return o; }, top = cut(p => head[p]);
    // 头下面补上脖子的毛：从露出来的地方往上接，头动的时候不会露出洞
    const im = new ImageData(new Uint8ClampedArray(d), w, h), t = im.data, need = new Uint8Array(w * h), dark = i => lum(d, i) < 75 && d[i] - d[i + 2] > 8; for (let p = 0; p < w * h; p++) if (head[p]) { const x = p % w, y = (p - x) / w; if (y > my + gap * .3 && abs(x - mx) < gap * 1.25) need[p] = 1; else t[p * 4 + 3] = 0; }
    for (let x = 0; x < w; x++) { let y = h - 1; while (y >= 0 && !need[y * w + x]) y--; if (y < 0) continue; let q = y + 1; const stop = min(h - 1, y + round(gap * .3)); while (q < stop && dark((q * w + x) * 4)) q++; const own = q < h && d[(q * w + x) * 4 + 3] > 200 && !dark((q * w + x) * 4); for (let u = y, n = 0; u >= 0 && need[u * w + x]; u--, n++) { const i = (u * w + x) * 4, j = (min(h - 1, q + min(n, round(gap * .25))) * w + x) * 4; if (!own) { t[i + 3] = 0; continue; } const s = dark(j) || d[j + 3] < 200 ? (q * w + x) * 4 : j; for (let v = 0; v < 4; v++) t[i + v] = d[s + v]; } }
    { const m = new Uint8Array(w * h); for (let p = 0; p < w * h; p++) m[p] = t[p * 4 + 3] > 60 ? 1 : 0; const thin = grow(m.map(v => 1 - v), w, h, line).map(v => 1 - v), B = blobs(thin, w, h), top = B.list.reduce((a, b, i) => b && (!a || b.n > B.list[a].n) ? i : a, 0), stay = grow(Uint8Array.from(B.id, i => i && i === top ? 1 : 0), w, h, line + 1); for (let p = 0; p < w * h; p++) if (!stay[p] && p / w < eyeY + gap) t[p * 4 + 3] = 0; }   // 去掉脸边上剩下的碎线和胡须
    const torso = canvas(w, h); ctx(torso).putImageData(im, 0, 0);
    if (turned) {   // 脖子对到下巴正下方
      const y = min(h - 1, round((edge[round(mx)] ?? my + gap) + chin.t + gap * .22)); let l = -1, r = -1; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 200) { if (l < 0) l = x; r = x; } const k = k0 * best.z, ox = mx - fx * k + best.dx * gap, oy = my - fy * k + best.dy * gap;
      const x2 = ctx(torso), n = x2.getImageData(0, 0, w, h), v = n.data; for (let u = 0; u < y; u++) for (let x = 0; x < w; x++) { const i = (u * w + x) * 4; if (x < l || x > r || u < my + gap * .3) { if (x < x1 + gap * .15 || u < my) v[i + 3] = 0; } else for (let j = 0; j < 4; j++) v[i + j] = d[(y * w + x) * 4 + j]; } x2.putImageData(n, 0, 0);   // 侧着的下巴去掉，只留脖子
      return { turned, torso, k, neck: (l + r) / 2, ox, oy, fit: best.v };
    }
    let a = w, b = h, e = 0, z = 0; for (let p = 0; p < w * h; p++) if (head[p]) { const x = p % w, y = (p - x) / w; a = min(a, x); e = max(e, x); b = min(b, y); z = max(z, y); }
    const pic = canvas(e - a + 1, z - b + 1); ctx(pic).drawImage(top, -a, -b); return { head: pic, at: [a, b], torso, eyes: sit.eyes.map(([x, y]) => [x - a, y - b]), r: sit.r, fit: best.v };
  }
  // 前腿的毛：把坐姿图里的一条前腿拉直成一条，贴到打字的胳膊上，条纹、斑点、白袜子都在
  const LEG = 28;
  function sleeve(p, run, y0, top) {
    const c = p.open, w = c.width, h = c.height, d = ctx(c).getImageData(0, 0, w, h).data, ok = i => d[i + 3] > 250 && !(lum(d, i) < 75 && d[i] - d[i + 2] > 8), rows = []; let [a, b] = run; const wide = b - a;
    const next = (y, a, b) => { const m = round((a + b) / 2); let s = -1; for (let o = 0; o < wide * .3 && s < 0; o++) for (const x of [m - o, m + o]) if (ok((y * w + x) * 4)) { s = x; break; } if (s < 0) return null; let l = s, r = s; while (l > m - wide * .62 && ok((y * w + l - 1) * 4)) l--; while (r < m + wide * .62 && ok((y * w + r + 1) * 4)) r++; return [l, r + 1]; };
    for (let y = y0, q = run; y < h; y++) { q = next(y, ...q); if (!q || q[1] - q[0] < wide * .45) break; rows.push([y, ...q]); } rows.reverse();
    for (let y = y0 - 1, q = run; y > max(top, y0 - wide * 1.6); y--) { const n = next(y, ...q); if (n && n[1] - n[0] > wide * .5) { const m = (q[0] + q[1]) / 2 * .8 + (n[0] + n[1]) / 2 * .2; q = [m - wide / 2, m + wide / 2]; rows.push([y, max(n[0], q[0]), min(n[1], q[1])]); } else rows.push([y, ...q]); }
    if (rows.length < wide) return null; rows.splice(0, round(wide * .09)); const L = round(rows.length * LEG / wide), o = canvas(LEG, L), x = ctx(o); x.imageSmoothingQuality = 'high'; const pad = max(1, wide * .05); rows.forEach(([y, a, b], i) => x.drawImage(c, a + pad, y, max(1, b - a - pad * 2), 1, 0, i * L / rows.length, LEG, L / rows.length + 1));
    const im = x.getImageData(0, 0, LEG, L), t = im.data, ink = i => t[i] + t[i + 1] + t[i + 2] < 270 && t[i] - t[i + 2] > 8;
    for (let y = 1; y < L; y++) { let n = 0; for (let u = 0; u < LEG; u++) if (ink((y * LEG + u) * 4)) n++; if (n > LEG * .35) { t.copyWithin(y * LEG * 4, (y - 1) * LEG * 4, y * LEG * 4); continue; }
      for (let u = 0; u < LEG; u++) { const i = (y * LEG + u) * 4; if (ink(i)) for (let e = 1; e < LEG; e++) { const j = [u - e, u + e].filter(v => v >= 0 && v < LEG).map(v => (y * LEG + v) * 4).find(j => !ink(j)); if (j != null) { for (let v = 0; v < 3; v++) t[i + v] = t[j + v]; break; } } } }
    x.putImageData(im, 0, 0); return o;   // 第 0 行是脚尖；描边和脚趾线抹掉，缩小后会像脏点
  }
  // 衣服上的图案：从坐姿图里取头的部分，做成圆形徽章
  function badge(p) {
    const c = canvas(220, 220), x = ctx(c), e = p.eyes, gap = e ? hypot(e[0][0] - e[1][0], e[0][1] - e[1][1]) : p.open.width * .27, mx = e ? (e[0][0] + e[1][0]) / 2 : p.open.width * .4, my = (e ? (e[0][1] + e[1][1]) / 2 : p.open.height * .33) + gap * .05, r = min(gap * 1.8, p.open.width * .62);
    x.beginPath(); x.arc(110, 110, 102, 0, 7); x.fillStyle = '#fff3df'; x.fill(); x.save(); x.clip(); x.imageSmoothingQuality = 'high'; const s = 104 / r; x.drawImage(p.open, 110 - mx * s, 110 - my * s, p.open.width * s, p.open.height * s); x.restore(); x.lineWidth = 9; x.strokeStyle = INK; x.stroke(); return c;
  }
  return { cut, findEyes, findMouth, guess, person, pose, coat, bust, badge };
})();
