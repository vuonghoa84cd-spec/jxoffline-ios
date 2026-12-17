// Gắn 15 động Hành Hiệp Giang Hồ (zone 1031..1045) vào bản đồ thật dựng bởi build-ace-mapcave.mjs + đặt quái / điểm vào / đường tuần theo tài liệu
// "Hành Hiệp và Bạo Loạn" (nhánh dev 53b81753 — tools/ace-pipeline/hh-doc/data.js, chép từ mel-discord). Tài liệu cho mỗi động: 50 quái rải
// [mx, my, loại], 5 khu Bạo Loạn Quái [loại, mx, my, X, Y] (X/Y = tọa độ trong game), đường Đội Trưởng đi tuần, điểm vào tdc [X, Y]. mx/my là điểm
// ảnh trên bản đồ nhỏ của tài liệu (cắt sát nội dung) — đổi ra tọa độ game bằng hồi quy tuyến tính theo 5 khu; tọa độ game X = điểm ảnh / 256,
// Y = điểm ảnh / 512 (như JX). Mỗi khu đặt 20 con cùng loại quanh tâm (chỉ ô đi được). Ghi map.json zones[i].map/jmo/vao/hoiSinh/hhDiem
// ([x, y, loại] tọa độ web) + assets/data/bao-loan.json maps[i].web { cum, duong, vao } cho boss đi tuần.
// Bản đồ PC của từng động: so bản đồ nhỏ tài liệu với 813 bản đồ client (IoU hình dạng + sai số tọa độ < 2 đơn vị). 1031 Tàn Binh / 1038 Vọng Hải
// (11/12: so màu nền + khung .wor chứa đủ tọa độ tài liệu -> 1031 = 94 灵谷洞密宫, 1038 = 249 梦境山洞).
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
const VL_ROOT = process.env.VL_ROOT || "d:/PROJECT/JXOFFLINE";
const DOC = process.env.DOC_DATA || path.join(VL_ROOT, "tools/ace-pipeline/hh-doc/data.js");
const PC = { 1031: 94, 1038: 249, 1032: 71, 1033: 14, 1034: 123, 1035: 130, 1036: 178, 1037: 12, 1039: 50, 1040: 132, 1041: 22, 1042: 198, 1043: 83, 1044: 196, 1045: 69 };
const D = vm.runInNewContext(fs.readFileSync(DOC, "utf8") + ";D");
const mapJsonPath = path.join(VL_ROOT, "assets/web/map/map.json"), MJ = JSON.parse(fs.readFileSync(mapJsonPath, "utf8"));
const blPath = path.join(VL_ROOT, "assets/data/bao-loan.json"), BL = JSON.parse(fs.readFileSync(blPath, "utf8"));
const S = MJ.scale || 0.75;
const HINH = JSON.parse(fs.readFileSync(path.join(VL_ROOT, "assets/data/hh-hinh.json"), "utf8")); // hình quái theo ảnh tài liệu (so khung đứng NPC)
const fit = (xs, ys) => { const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n; let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; } const b = sxx ? sxy / sxx : 0; return (v) => my + b * (v - mx); };
let rnd = 12345; const rand = () => ((rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648);
for (const m of D.map) {
  const pc = PC[m.id]; if (!pc) { console.log(m.id, m.ten, "— giữ bản đồ tạm"); continue; }
  const key = "hh" + pc, ME = MJ.maps[key], J = MJ.jmo[key];
  if (!ME || !J) { console.warn(m.id, "chưa dựng", key); continue; }
  const [RX0, RY0] = ME.client.rect;
  const fx = fit(m.cum.map((c) => c[1]), m.cum.map((c) => c[3])), fy = fit(m.cum.map((c) => c[2]), m.cum.map((c) => c[4]));
  const webOf = (X, Y) => [(X * 256 - RX0 * 512) * S, ((Y * 512 - RY0 * 1024) / 2) * S];
  const obs = Buffer.from(J.obs, "base64");
  // chỉ giữ vùng đi được liền với 5 khu quái: phần trống ngoài vách hang (region không có dữ liệu vật cản) và túi kín bị chặn — không thì
  // nhân vật / quái đứng được ngoài động (anh 11/12: Đường Gia Mật Động ra ngoài bản đồ)
  {
    const N = J.gw * J.gh, mo = (i) => ((obs[i >> 3] >> (i & 7)) & 1) === 0, giu = new Uint8Array(N), q = [];
    for (const [, , , X, Y] of m.cum) { const [x, y] = webOf(X, Y); let best = -1, bd = 1e9; const cx0 = Math.floor(x / J.cw), cy0 = Math.floor(y / J.ch);
      for (let dy = -30; dy <= 30; dy++) for (let dx = -30; dx <= 30; dx++) { const cx = cx0 + dx, cy = cy0 + dy; if (cx < 0 || cy < 0 || cx >= J.gw || cy >= J.gh) continue; const i = cy * J.gw + cx; const d = dx * dx + dy * dy; if (mo(i) && d < bd) { bd = d; best = i; } }
      if (best >= 0 && !giu[best]) { giu[best] = 1; q.push(best); } }
    while (q.length) { const i = q.pop(), x = i % J.gw, y = (i / J.gw) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= J.gw || ny >= J.gh) continue; const j = ny * J.gw + nx; if (!giu[j] && mo(j)) { giu[j] = 1; q.push(j); } } }
    let chan = 0; for (let i = 0; i < N; i++) if (mo(i) && !giu[i]) { obs[i >> 3] |= 1 << (i & 7); chan++; }
    J.obs = obs.toString("base64"); if (chan) console.log(m.id, "chặn thêm", chan, "ô ngoài động");
  }
  const di = (x, y) => { const cx = Math.floor(x / J.cw), cy = Math.floor(y / J.ch); if (cx < 0 || cy < 0 || cx >= J.gw || cy >= J.gh) return false; const i = cy * J.gw + cx; return ((obs[i >> 3] >> (i & 7)) & 1) === 0; };
  const gan = (x, y, R = 30) => { if (di(x, y)) return [Math.round(x), Math.round(y)]; for (let r = 1; r <= R; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue; const nx = x + dx * J.cw, ny = y + dy * J.ch; if (di(nx, ny)) return [Math.round(nx), Math.round(ny)]; } return null; };
  const diem = [];
  let lech = 0;
  for (const [mx, my, l] of m.rai) { const p = gan(...webOf(fx(mx), fy(my))); if (p) diem.push([p[0], p[1], l]); else lech++; }
  const cum = [];
  for (const [l, , , X, Y] of m.cum) {
    const [cx, cy] = gan(...webOf(X, Y)) || webOf(X, Y); cum.push([cx, cy, l]);
    let n = 0, thu = 0;
    while (n < 20 && thu++ < 2000) { const a = rand() * Math.PI * 2, r = 40 + rand() * 260, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.5; if (di(x, y)) { diem.push([Math.round(x), Math.round(y), l]); n++; } }
  }
  const duong = m.duong.map(([mx, my, k]) => { const p = gan(...webOf(fx(mx), fy(my))) || webOf(fx(mx), fy(my)); return [Math.round(p[0]), Math.round(p[1]), k]; });
  const vao = gan(...webOf(m.tdc[0], m.tdc[1])) || gan(...webOf(fx(m.cong[0]), fy(m.cong[1])));
  const cong = gan(...webOf(fx(m.cong[0]), fy(m.cong[1]))) || vao;
  const Z = MJ.zones.find((z) => z.id === m.id);
  Object.assign(Z, { map: key, jmo: key, vao, hoiSinh: vao, hhDiem: diem, client: pc });
  Z.mobAnims = m.loai.map(([id], i) => HINH.quai[id] || (Z.mobAnims || [])[i] || null);
  ME.zones = [m.id]; ME.name = m.ten;
  const B = BL.maps.find((x) => x.id === m.id);
  if (B) B.web = { map: key, pc, vao, cong, cum, duong, vong: m.vong, giay: m.giay };
  console.log(m.id, m.ten, "->", key, "quái", diem.length, "(rải lệch", lech + ")", "vào", vao);
}
fs.writeFileSync(mapJsonPath, JSON.stringify(MJ));
fs.writeFileSync(blPath, JSON.stringify(BL));
