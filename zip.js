// 在浏览器里打一个不压缩的 zip（安装包本来就压过了）。files：[{ name, blob }]
const Zip = (() => {
  const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xedb88320 : n >>> 1; return n >>> 0; });
  async function crc(blob) { let c = 0xffffffff; for (let at = 0; at < blob.size; at += 8e6) { const b = new Uint8Array(await blob.slice(at, at + 8e6).arrayBuffer()); for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ c >>> 8; } return (c ^ 0xffffffff) >>> 0; }
  return async function (files) {
    const d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, day = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate(), out = [], index = []; let at = 0;
    for (const { name, blob } of files) {
      const n = new TextEncoder().encode(name), sum = await crc(blob), head = new DataView(new ArrayBuffer(30)), tail = new DataView(new ArrayBuffer(46));
      head.setUint32(0, 0x04034b50, true); tail.setUint32(0, 0x02014b50, true); tail.setUint16(4, 20, true);
      for (const [v, o] of [[head, 4], [tail, 6]]) { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); /* 文件名是 UTF-8 */ v.setUint16(o + 6, time, true); v.setUint16(o + 8, day, true); v.setUint32(o + 10, sum, true); v.setUint32(o + 14, blob.size, true); v.setUint32(o + 18, blob.size, true); v.setUint16(o + 22, n.length, true); }
      tail.setUint32(42, at, true); out.push(head, n, blob); index.push(tail, n); at += 30 + n.length + blob.size;
    }
    const size = index.reduce((s, b) => s + b.byteLength, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
    return new Blob([...out, ...index, end], { type: 'application/zip' });
  };
})();
