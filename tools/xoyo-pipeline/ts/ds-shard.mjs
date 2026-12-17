// Thu nhỏ SPR XOYO (khung 320) về khung 240 của Node: lọc hộp 4->3 (alpha nhân trước), lượng tử lại theo bảng màu gốc.
import fs from "node:fs"; import path from "node:path";
const [,, SRC, DST] = process.argv;
const W = [[0, .75, 1, .25], [1, .5, 2, .5], [2, .25, 3, .75]]; // dst j trong nhóm 3 <- src (k, w)
function parse(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const h = { w: v.getUint16(4, true), h: v.getUint16(6, true), cx: v.getInt16(8, true), cy: v.getInt16(10, true), frames: v.getUint16(12, true), colors: v.getUint16(14, true), dirs: v.getUint16(16, true), interval: v.getUint16(18, true) };
  const tab = 32 + h.colors * 3, d0 = tab + h.frames * 8, fr = [];
  for (let i = 0; i < h.frames; i++) {
    const off = d0 + v.getUint32(tab + i * 8, true), len = v.getUint32(tab + i * 8 + 4, true);
    const w = v.getUint16(off, true), fh = v.getUint16(off + 2, true), ox = v.getInt16(off + 4, true), oy = v.getInt16(off + 6, true);
    const idx = new Uint8Array(w * fh), al = new Uint8Array(w * fh);
    let p = off + 8, px = 0; const end = off + len;
    while (px < w * fh && p < end) { const n = b[p++], a = b[p++]; if (!a) { px += n; continue; } for (let k = 0; k < n; k++) { idx[px] = b[p++]; al[px++] = a; } }
    fr.push({ w, h: fh, ox, oy, idx, al });
  }
  return { h, pal: b.subarray(32, 32 + h.colors * 3), hdr: b.subarray(0, 32), fr };
}
function scaleFrame(f, pal, near) {
  if (!f.w || !f.h) return { w: 1, h: 1, ox: 0, oy: 0, idx: new Uint8Array(1), al: new Uint8Array(1) };
  const x0 = Math.floor(f.ox / 4) * 4, y0 = Math.floor(f.oy / 4) * 4;
  const SW = Math.ceil((f.ox + f.w - x0) / 4) * 4, SH = Math.ceil((f.oy + f.h - y0) / 4) * 4;
  const DW = SW / 4 * 3, DH = SH / 4 * 3;
  // nguồn premultiplied RGBA float trong lưới SW x SH
  const src = new Float32Array(SW * SH * 4);
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const a = f.al[y * f.w + x]; if (!a) continue;
    const c = f.idx[y * f.w + x] * 3, q = ((y + f.oy - y0) * SW + (x + f.ox - x0)) * 4, af = a / 255;
    src[q] = pal[c] * af; src[q + 1] = pal[c + 1] * af; src[q + 2] = pal[c + 2] * af; src[q + 3] = a;
  }
  const tmp = new Float32Array(DW * SH * 4);
  for (let y = 0; y < SH; y++) for (let g = 0; g < SW / 4; g++) for (const [j, w1, k2, w2] of W.map((r, j) => [j, r[1], r[2], r[3]])) {
    const k1 = W[j][0], s1 = (y * SW + g * 4 + k1) * 4, s2 = (y * SW + g * 4 + k2) * 4, d = (y * DW + g * 3 + j) * 4;
    for (let c = 0; c < 4; c++) tmp[d + c] = src[s1 + c] * w1 + src[s2 + c] * w2;
  }
  const out = new Float32Array(DW * DH * 4);
  for (let g = 0; g < SH / 4; g++) for (let j = 0; j < 3; j++) { const [k1, w1, k2, w2] = W[j]; for (let x = 0; x < DW; x++) {
    const s1 = ((g * 4 + k1) * DW + x) * 4, s2 = ((g * 4 + k2) * DW + x) * 4, d = ((g * 3 + j) * DW + x) * 4;
    for (let c = 0; c < 4; c++) out[d + c] = tmp[s1 + c] * w1 + tmp[s2 + c] * w2;
  } }
  // bao khung
  let mx = DW, my = DH, Mx = -1, My = -1;
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) if (out[(y * DW + x) * 4 + 3] >= 8) { if (x < mx) mx = x; if (x > Mx) Mx = x; if (y < my) my = y; if (y > My) My = y; }
  if (Mx < 0) return { w: 1, h: 1, ox: 0, oy: 0, idx: new Uint8Array(1), al: new Uint8Array(1) };
  const w = Mx - mx + 1, h = My - my + 1, idx = new Uint8Array(w * h), al = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = ((y + my) * DW + x + mx) * 4, a = out[q + 3]; if (a < 8) continue;
    const af = a / 255, r = Math.min(255, out[q] / af), gg = Math.min(255, out[q + 1] / af), bb = Math.min(255, out[q + 2] / af);
    idx[y * w + x] = near(r, gg, bb); al[y * w + x] = a >= 248 ? 255 : Math.round(a);
  }
  return { w, h, ox: x0 / 4 * 3 + mx, oy: y0 / 4 * 3 + my, idx, al };
}
function encFrame(f) {
  const out = [], n = f.w * f.h; let p = 0;
  while (p < n) {
    const a = f.al[p]; let q = p; while (q < n && q - p < 255 && f.al[q] === a) q++;
    out.push(q - p, a); if (a) for (let k = p; k < q; k++) out.push(f.idx[k]);
    p = q;
  }
  const b = Buffer.alloc(8 + out.length); b.writeUInt16LE(f.w, 0); b.writeUInt16LE(f.h, 2); b.writeInt16LE(f.ox, 4); b.writeInt16LE(f.oy, 6); Buffer.from(out).copy(b, 8); return b;
}
function conv(buf) {
  const S = parse(buf), pal = S.pal, nc = S.h.colors, cache = new Map();
  const near = (r, g, b) => { const key = (r >> 2) << 12 | (g >> 2) << 6 | (b >> 2); let v = cache.get(key); if (v !== undefined) return v;
    let best = 0, bd = 1e9; for (let c = 0; c < nc; c++) { const dr = pal[c * 3] - r, dg = pal[c * 3 + 1] - g, db = pal[c * 3 + 2] - b, d = dr * dr * 3 + dg * dg * 4 + db * db * 2; if (d < bd) { bd = d; best = c; } }
    cache.set(key, best); return best; };
  if (S.h.w < 280) return null; // đã là khung 240 — giữ nguyên
  const frs = S.fr.map((f) => encFrame(scaleFrame(f, pal, near)));
  const hdr = Buffer.from(S.hdr); hdr.writeUInt16LE(Math.round(S.h.w * .75), 4); hdr.writeUInt16LE(Math.round(S.h.h * .75), 6); hdr.writeInt16LE(Math.round(S.h.cx * .75), 8); hdr.writeInt16LE(Math.round(S.h.cy * .75), 10);
  const tab = Buffer.alloc(frs.length * 8); let off = 0; frs.forEach((f, i) => { tab.writeUInt32LE(off, i * 8); tab.writeUInt32LE(f.length, i * 8 + 4); off += f.length; });
  return Buffer.concat([hdr, Buffer.from(pal), tab, ...frs]);
}
let n = 0, kept = 0, bad = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const SH = (process.env.SHARD || "0/1").split("/").map(Number); const DONE = new Set(); for (const d of ["man", "woman"]) { try { for (const f of fs.readdirSync(path.join(DST, d))) DONE.add(path.join(DST, d, f)); } catch {} }
const all = walk(SRC).filter((_, i) => i % SH[1] === SH[0]); const t0 = Date.now(); const lim = +process.env.LIM || 1e9;
for (const f of all) {
  const rel = path.relative(SRC, f), o = path.join(DST, rel);
  if (DONE.has(o)) continue; if (Date.now() - t0 > lim) break;
  fs.mkdirSync(path.dirname(o), { recursive: true });
  try { const b = fs.readFileSync(f); const r = conv(b); if (r) { fs.writeFileSync(o, r); n++; } else { fs.writeFileSync(o, b); kept++; } } catch (e) { bad++; console.log("LOI", rel, e.message); }
}
console.log(JSON.stringify({ total: all.length, scaled: n, kept, bad, ms: Date.now() - t0 }));
