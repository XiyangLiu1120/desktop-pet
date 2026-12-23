// 读写 zip。写的时候不压缩（图片本来就压缩过），读的时候支持常见的两种格式。
const Zip = (() => {
  const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
  const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ c >>> 8; return ~c >>> 0; };
  function write(files) {   // files：[[文件名, Uint8Array]]
    const parts = [], dir = [], d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, date = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate(); let at = 0;
    for (const [name, data] of files) {
      const n = new TextEncoder().encode(name), c = crc(data), head = central => { const h = new DataView(new ArrayBuffer(central ? 46 : 30)); let p = 0; const u2 = v => { h.setUint16(p, v, true); p += 2; }, u4 = v => { h.setUint32(p, v, true); p += 4; }; u4(central ? 0x02014b50 : 0x04034b50); if (central) u2(20); u2(20); u2(0x800); u2(0); u2(time); u2(date); u4(c); u4(data.length); u4(data.length); u2(n.length); u2(0); if (central) { u2(0); u2(0); u2(0); u4(0); u4(at); } return new Uint8Array(h.buffer); };
      dir.push(head(true), n); parts.push(head(false), n, data); at += 30 + n.length + data.length;
    }
    const size = dir.reduce((s, b) => s + b.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
    return new Blob([...parts, ...dir, new Uint8Array(e.buffer)], { type: 'application/zip' });
  }
  async function read(blob) {   // 返回 [{ name, blob }]
    const b = new Uint8Array(await blob.arrayBuffer()), v = new DataView(b.buffer), out = []; let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('zip');
    let p = v.getUint32(e + 16, true), total = 0;
    for (let i = v.getUint16(e + 10, true); i-- && out.length < 60;) {
      const flag = v.getUint16(p + 8, true), way = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), full = v.getUint32(p + 24, true), n = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), raw = b.subarray(p + 46, p + 46 + n); p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
      let name; try { name = new TextDecoder(flag & 0x800 ? 'utf-8' : 'utf-8', { fatal: true }).decode(raw); } catch { name = new TextDecoder('gbk').decode(raw); }
      if (!/\.(png|jpe?g|webp)$/i.test(name) || /(^|\/)(__MACOSX|\.)/.test(name) || (total += full) > 3e8) continue;
      const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), data = new Blob([b.subarray(s, s + size)]), type = /png$/i.test(name) ? 'image/png' : /webp$/i.test(name) ? 'image/webp' : 'image/jpeg';
      if (way === 0) out.push({ name, blob: new Blob([data], { type }) }); else if (way === 8) out.push({ name, blob: new Blob([await new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()], { type }) });
    }
    return out;
  }
  return { write, read };
})();
