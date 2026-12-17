// Kiếm Gia Mê Cung — soát lại 5b (17/12, anh Khoai "làm tiếp Kiếm Gia Mê Cung"): làm lại theo đúng server Lua JX 9.0, bản 1 người
// (jxser_v9/server1/script/missions/maze_single + maze/head.lua, permission.lua, item/mazebox.lua; settings/missions/maze/taskinfo_single.txt,
// settings/maps/missions/maze/room_pos.txt), trên bản đồ gốc lấy từ gói XOYO (特殊用地\jianzhong — 1 gian, dựng bằng bx.mjs). Vị trí: assets/data/kiem-gia.json
// (sinh bằng _claude-tmp/kiemgia/gen-kiem-gia.py từ room_pos.txt gian (4,4) — 49 gian của mê cung gốc giống hệt nhau, lệch nhau ≤ 32 điểm).
//   Báo danh: Tiểu Châu Châu (npc_dialog.lua NpcXiaozhuzhu:SignUpSingle) — cấp 120, chỉ báo danh từ phút 0 tới phút 30 mỗi giờ, mỗi ngày 3 lần
//     (MazePermission.COUNT_JOINEVERYDAY), mỗi lần tốn 1 Ngọc Long Lệnh Bài (Pay). Thời hạn 30 phút (Maze.Timeout), trọng thương quá 5 lần thì bị
//     đưa ra (MAX_DEATHCOUNT = 5).
//   Mỗi gian: Bia Đá ở giữa (NpcStele) -> đọc lời dẫn, "Khai mở" -> 10 giây sau việc bắt đầu. 1 việc bốc ngẫu nhiên trong 21 việc
//     {1,2,3,4,5,6,7,8,11,12,17,20,21,22,24,32,33,40,41,10,23} (gian đầu không ra 10 / 23 — Maze:PopTask). Xong -> 10 triệu kinh nghiệm
//     (MazeStepFinishAward), xong gian thứ 5 thêm 5 Bảo Rương Kiếm Gia; Bia Đá "xác nhận chuyển đến" sang gian mới. Sau 5 gian là gian cuối
//     (việc 49 — task_final.lua): còn 15 phút; Ngọc Long Hộ Pháp -> 10 Nam + 10 Nữ đệ tử -> Long Cửu Thiên (máu < 50%) -> 3 Long Cửu Thiên, 1 thật
//     (máu < 40% hoặc chết) -> Long Cửu Thiên nói chuyện, Phượng Lung Linh xuất hiện -> Long Cửu Thiên (Biến thân) đánh thật, 5 giây hồi máu
//     một lần. Hạ được: 10 triệu kinh nghiệm + 5 Bảo Rương Kiếm Gia + bốc bảng [2] và bảng [3] (mazeextaward.lua FinalBossAward).
//   Trọng thương: việc của gian đang làm bỏ dở (Room:CloseTask), sang gian mới.
//   Bảo Rương Kiếm Gia (mazebox.lua): mở bằng Chìa khóa Như Ý (kinh nghiệm 1–5 triệu) hoặc Chìa khóa vàng (bảng đồ).
// KHÁC GỐC: không có Thí Kiếm Cốc (949) / Vạn Hoa Trì -> Tiểu Châu Châu + Thiên Xu Hộ Kiếm Sứ Chu Quân đứng ở Hội Quán; trọng thương thì hồi sinh ngay ở
// cửa gian (gốc: về Vạn Hoa Trì rồi bấm Hoa Sen), Chủ dược điếm đứng trong gian; Ngọc Long Lệnh Bài: mỗi ngày Chu Quân cho 1 cái (gốc: nhận 1 lần qua
// Ngọc Long Anh Hùng Thiếp rồi mua ở Kỳ Trân Các) — thêm thì mua bằng Xu (cau-hinh.json kiemGia.lenhXu, 0 = không bán); kỹ năng riêng của quái
// (tơ nhện, phản đòn, lửa của trụ…) theo quái Node; Trụ Tử việc 10 mất máu khi đệ tử đứng sát; món Node chưa có bỏ qua.
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, Y, R, soVn } = M;
const TG = () => require("./the-gioi.js");
const V = () => require("./p5-vat.js");
const dong = ["Kết thúc đối thoại", null];
const D = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/kiem-gia.json"), "utf8"));
const BAI = D.zone, DM = D.diem, TDE = "Kiếm Gia Mê Cung";
const LENH = "ace:ms:2623", BAO_RUONG = "p5:kg:30203", KHOA_NY = "ace:ms:2744", KHOA_VANG = "ace:ms:30106", CNDAN = "p5:km:4134";
const VE = { z: 1010, at: [4014, 3108] }; // rời mê cung: về Hội Quán, cạnh Tiểu Châu Châu

const GOC = {
  cap: 120, luotNgay: 3, lenhNgay: 1, lenhXu: 0, gioBaoDanh: true, han: 1800, hanCuoi: 900, chetToiDa: 5, soGian: 5, choGiay: 10,
  knGian: 10000000, ruongGian5: 5, knCuoi: 10000000, ruongCuoi: 5, tpl: 982,
  quai: { de: { mau: 1.5, st: 1 }, tinh: { mau: 5, st: 1.3 }, boss: { mau: 40, st: 1.7 }, cuoi: { mau: 90, st: 2 }, tru: { mau: 8, st: 0 } },
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(GOC, N.CFG.kiemGia || {});
const hom = () => N.ngayVN(Date.now());
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const tenK = (k) => { const x = N.BY.get(k); return x ? String(x.n || k).trim() : k; };
const choi = (tk) => { try { return TG().dangChoi(tk); } catch { return null; } };

// h.ace.p5.kg = { ngay, luot (lần vào hôm nay), lenh (đã nhận Lệnh Bài hôm nay), dang { phong, tk, luc, ket }, xong }
function tt(h) {
  const P = P5.p5(h), S = (P.kg = P.kg && typeof P.kg === "object" ? P.kg : {});
  if (S.ngay !== hom()) { S.ngay = hom(); S.luot = 0; S.lenh = 0; }
  S.luot |= 0; S.xong |= 0;
  return S;
}

// ---------- quái / vật trong gian ----------
// NPC JX9 (settings/npcs.txt): [tên, hình npcres, loại sức]
const NPC = {
  1695: ["Ngọc Long Cao Thủ", "enemy024", "de"], 1696: ["Trần Tiều", "enemy125", "boss"], 1796: ["Ngọc Long Cao Thủ", "enemy076", "de"],
  1642: ["Lãnh Băng", "enemy059", "boss"], 2198: ["Ngũ Thái Long Thù", "ani066", "boss"], 1654: ["Ngọc Long Đệ Tử", "enemy076", "de"], 2186: ["Ngọc Long Đệ Tử", "enemy076", "de"],
  1633: ["Cổ Tuyệt Sát", "enemy023", "boss"], 2187: ["Tuyệt sát", "enemy079", "tinh"], 1700: ["Xà Noãn", "passerby343", "tru"], 1699: ["Xà Vương", "boss085", "boss"],
  1748: ["Tiểu Xà", "ani039", "de"], 2195: ["Lãnh Băng", "enemy059", "boss"], 1705: ["Tiểu Phá Oản Nhi", "boss086", "tinh"], 1712: ["Đồng Nhân", "enemy043", "de"],
  1713: ["Đồng Nhân", "enemy093", "boss"], 1722: ["Hoắc Viêm Viêm", "enemy223", "boss"], 1723: ["Trụ Tử", "passerby341_huo", "tru"], 1629: ["Ngọc Long Nam Đệ Tử", "enemy015", "de"],
  1800: ["Ngọc Long Nữ Đệ Tử", "enemy064", "de"], 1672: ["Trụ Tử", "passerby341_jin", "tru"], 1727: ["Ngọc Long Thần Tăng", "enemy224", "boss"], 2197: ["Trụ Tử", "passerby341_jin", "tru"],
  1733: ["Văn Di", "enemy069", "boss"], 1734: ["Lê Kiến Hoành", "enemy050", "boss"], 1743: ["Trụ Tử", "passerby341_shui", "tru"], 2196: ["Cổ Tuyệt Sát", "enemy023", "boss"],
  1630: ["Ngọc Long Nữ Đệ Tử", "enemy064", "de"], 1625: ["Long Cửu Thiên", "passerby347", "cuoi"], 1657: ["Long Cửu Thiên (Biến thân)", "boss087", "cuoi"],
};
// vật bấm được (DlgNpcManager): [tên, hình]
const VAT = { cay: ["Cây", "passerby331"], tru2: ["Trụ Tử", "passerby341_jin"], chau: ["Tuyết Linh Châu", "passerby344"], ruong: ["Kiếm Gia Bí Bảo", "passerby202"],
  phaOan: ["Phá Oản Nhi", "boss086"], hoa: ["hoa", "obj_herb_003"], sinh: ["Tương Sinh Tử", "enemy007"], khac: ["Tương Khắc Tử", "enemy007"], tru10: ["Trụ Tử", "passerby341_tu"],
  hoPhap: ["Ngọc Long Hộ Pháp", "enemy052"], lct: ["Long Cửu Thiên", "passerby347"], lungLinh: ["Phượng Lung Linh", "boss084"], bia: ["Bia Đá", "passerby297"], duoc: ["Chủ Dược Điếm", "enemy045"] };
const HE = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"], HINH_HE = ["passerby340_jin", "passerby340_mu", "passerby340_shui", "passerby340_huo", "passerby340_tu"];
const SINH = [2, 3, 1, 4, 0], KHAC = [1, 4, 3, 0, 2]; // tương sinh / tương khắc của engine (Kim->Thủy, Mộc->Hỏa…; Kim->Mộc, Mộc->Thổ…)
const VIEC_DS = [1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 17, 20, 21, 22, 24, 32, 33, 40, 41, 10, 23];

const G = (P) => P.kg;
function noi(P, ten, txt) { const g = G(P); g.noi.push([++g.noiSo, ten || "", txt]); if (g.noi.length > 12) g.noi.shift(); P.doi = true; P.gap = true; }
function doiQ(P) { P.specV = (P.specV | 0) + 1; P.doi = true; P.gap = true; P.sinh = Math.min(P.sinh || Date.now(), Date.now()); }
// thêm 1 con: id NPC JX9 tại điểm p -> uid
function them(P, id, p, khoa, ten) {
  const g = G(P), cf = C(), nv = NPC[id], loai = nv[2], Q = cf.quai[loai] || cf.quai.de;
  if (g.qi >= 990 || [...P.q.values()].filter((c) => c.mau > 0).length >= 120) return 0; // uid = đợt × 1000 + i; chặn sinh vô hạn (việc 21)
  const s = M.chiSoLv(P.lv, (+Q.mau || 1) * (P.hs || 1), Math.max(0.01, +Q.st || 0.01));
  if (!(+Q.st > 0)) s.st = [0, 0];
  const uid = M.themQ(P, g.qi++, { tpl: cf.tpl, lv: P.lv, he: -1, ten: ten || nv[0], loai: loai === "de" ? "de" : "boss", boss: loai === "boss" || loai === "cuoi", x: p[0], y: p[1], ...s });
  const m = P.q.get(uid); m.hinh = nv[1]; m.luc = Date.now(); if (loai === "tru") m.dung = 1;
  g.qk.set(uid, khoa == null ? id : khoa);
  doiQ(P); return uid;
}
const song = (P, uid) => { const m = P.q.get(uid); return !!m && m.mau > 0; };
const xoaQ = (P, uid) => { const m = P.q.get(uid); if (m && m.mau > 0) { P.q.delete(uid); G(P).qk.delete(uid); doiQ(P); } };
function vat(P, id, loai, p, ten, hinh, them_) { const v = VAT[loai] || ["", ""]; G(P).vat.set(id, { id, loai, x: p[0], y: p[1], ten: ten || v[0], hinh: hinh || v[1], ...(them_ || {}) }); P.doi = true; P.gap = true; return id; }
const boVat = (P, id) => { if (G(P).vat.delete(id)) { P.doi = true; P.gap = true; } };
const giay = (s) => s * 1000;

// ---------- 21 việc + việc cuối (randomtask/task_*.lua) ----------
// mỗi việc: bat(P,T) · chet(P,T,khoa,m) · bam(P,T,vatId,tk) -> say / { bar } · barXong(P,T,vatId,tk) · barHong(P,T,vatId,tk) · tick(P,T,t) · dap(P,T,vatId,sel,tk,h)
const BAR = (giay_, nhan) => ({ bar: { giay: giay_, nhan } });
const VIEC = {
  1: { // Trần Tiều: chặt 4 cây (đứt giữa chừng -> 4 Ngọc Long Thị Vệ), đủ 4 cây -> Trần Tiều
    bat(P, T) { T.con = 4; T.boss = 0; DM.t1_tree.forEach((p, i) => vat(P, "cay" + i, "cay", p)); },
    bam(P, T, id) { if (T.boss) return { talk: ["Cơ quan đã được mở, không cần phải mở lại"] }; return BAR(3, "Đang đốn cây"); },
    thiVe(P) { DM.t1_tree.forEach((p) => them(P, 1695, p, "tv", "Ngọc Long Thị Vệ")); },
    barHong(P, T) { noi(P, "", "Mở thất bại."); this.thiVe(P); },
    barXong(P, T, id) { if (!G(P).vat.has(id)) return; this.thiVe(P); boVat(P, id); if (--T.con === 0) { noi(P, "", "Mở thành công."); T.boss = them(P, 1696, DM.t1_boss, "boss"); } },
    chet(P, T, k) { if (k === "boss") xong(P); },
  },
  2: { // Mở trụ: 8 trụ + 8 Ngọc Long Cao Thủ; mở đủ 8 trụ
    bat(P, T) { T.mo = new Set(); DM.t2_pillar.forEach((p, i) => vat(P, "tru" + i, "tru2", p)); DM.t2_guard.forEach((p) => them(P, 1796, p)); },
    bam(P, T, id) { if (T.mo.has(id)) return { talk: ["Trụ này đã được mở rồi"] }; return BAR(3, "Đang mở"); },
    barHong(P) { noi(P, "", "Mở thất bại."); },
    barXong(P, T, id) { if (T.mo.has(id)) return; noi(P, "", "Mở thành công."); T.mo.add(id); const v = G(P).vat.get(id); if (v) { v.ten = "Trụ Tử (đã mở)"; P.doi = true; } if (T.mo.size >= DM.t2_pillar.length) xong(P); },
  },
  3: { // Tuyết Linh Châu: 19 viên (hái xong 10 giây mọc lại), đủ 10 -> Lãnh Băng
    bat(P, T) { T.so = 0; T.boss = 0; T.moc = []; DM.t3_bead.forEach((p, i) => vat(P, "chau" + i, "chau", p)); },
    bam() { return BAR(3, "Hái được rồi"); },
    barXong(P, T, id, tk) {
      const v = G(P).vat.get(id); if (!v) return;
      boVat(P, id); T.moc.push([Date.now() + 10000, id, [v.x, v.y]]); T.so++;
      noi(P, "", `${G(P).tenTk(tk)} thu thập được 1 Tuyết Linh Châu, tích lũy ${T.so} cái.`);
      if (T.so >= 10 && !T.boss) { T.boss = them(P, 1642, DM.t3_boss, "boss"); noi(P, "Lãnh Băng", "Ai dám đánh cắp bảo bối của ta?"); }
    },
    tick(P, T, t) { while (T.moc.length && T.moc[0][0] <= t) { const [, id, p] = T.moc.shift(); if (!T.boss) vat(P, id, "chau", p); } },
    chet(P, T, k) { if (k === "boss") xong(P); },
  },
  4: { bat(P) { them(P, 2198, DM.boss, "boss"); }, chet(P, T, k) { if (k === "boss") xong(P); } },
  5: { // 24 Bảo Rương: mở rương -> 3 Ngọc Long Đệ Tử; mở hết + hạ hết
    bat(P, T) { T.con = DM.t5_box.length; DM.t5_box.forEach((p, i) => vat(P, "ruong" + i, "ruong", p)); },
    bam() { return BAR(3, "Đang mở"); },
    barHong(P) { noi(P, "", "Mở thất bại."); },
    barXong(P, T, id) { const v = G(P).vat.get(id); if (!v) return; noi(P, "", "Mở thành công."); [1654, 1654, 2186].forEach((n) => them(P, n, [v.x, v.y])); boVat(P, id); T.con--; },
    chet(P, T) { if (T.con <= 0 && !conSong(P)) xong(P); },
  },
  6: { // Cổ Tuyệt Sát + mỗi 10 giây 1 Tuyệt sát (tới 8)
    bat(P, T) { T.boss = them(P, 1633, DM.boss, "boss"); T.n = 0; T.luc = Date.now() + 10000; },
    tick(P, T, t) { if (T.n < 8 && t >= T.luc) { T.luc = t + 10000; const p = DM.jueshas[T.n]; them(P, 2187, p, "js", `Tuyệt sát ${["Nhất", "Nhị", "Tam", "Tứ", "Ngũ", "Lục", "Thất", "Bát"][T.n]} số`); T.n++; } },
    chet(P, T, k) { if (k === "boss") xong(P); },
  },
  7: { // Xà Vương + 30 Xà Noãn, mỗi 10 giây 3 trứng nở Tiểu Xà
    bat(P, T) { T.trung = DM.t7_snake.map((p, i) => them(P, 1700, p, "trung" + i)); them(P, 1699, DM.t7_boss, "boss"); T.luc = Date.now() + 10000; },
    tick(P, T, t) {
      if (t < T.luc) return; T.luc = t + 10000; let n = 0;
      for (let i = 0; i < T.trung.length && n < 3; i++) { const u = T.trung[i]; if (u && song(P, u)) { xoaQ(P, u); T.trung[i] = 0; them(P, 1748, DM.t7_snake[i], "xa"); n++; } }
    },
    chet(P, T, k) { if (k === "boss") xong(P); else if (String(k).startsWith("trung")) T.trung[+String(k).slice(5)] = 0; },
  },
  8: { bat(P) { them(P, 2195, DM.boss, "boss"); }, chet(P, T, k) { if (k === "boss") xong(P); } },
  10: { // Hộ Thủ Trụ: giữ Trụ Tử 5 phút; 4 Ngọc Long Đệ Tử hạ xong lại ra
    bat(P, T) {
      T.het = Date.now() + 300000; T.mau = 100; T.cho = []; T.tru = rnd(DM.t10_pillar); const tru = T.tru;
      T.dq = DM.t10_monster.slice().sort((a, b) => Math.hypot(a[0] - tru[0], (a[1] - tru[1]) * 2) - Math.hypot(b[0] - tru[0], (b[1] - tru[1]) * 2)).slice(0, 4); // 4 chỗ đệ tử của trụ này
      vat(P, "tru10", "tru10", tru, "Trụ Tử (100%)"); T.dq.forEach((p, i) => them(P, 1654, p, "dt" + i)); noi(P, "", "Tính thời gian bây giờ bắt đầu.");
    },
    chet(P, T, k) { if (String(k).startsWith("dt")) T.cho.push([Date.now() + 5000, k]); }, // hạ xong 5 giây sau ra con khác
    tick(P, T, t) {
      if (!T.mau) return;
      while (T.cho.length && T.cho[0][0] <= t) { const k = T.cho.shift()[1]; them(P, 1654, T.dq[+k.slice(2)], k); }
      const tru = T.tru; let gan = 0;
      for (const m of P.q.values()) { if (!(m.mau > 0) || t - (m.luc || 0) < 4000) continue; const v = P.vt.get(m.uid), x = v ? v[0] : m.x, y = v ? v[1] : m.y; if (Math.hypot(x - tru[0], (y - tru[1]) * 2) < 140) gan++; }
      if (gan && t - (T.dl || 0) >= 3000) { T.dl = t; T.mau = Math.max(0, T.mau - gan); /* mỗi đệ tử đứng sát trụ: ra quá 4 giây chưa bị hạ: −1% / 3 giây */ const v = G(P).vat.get("tru10"); if (v) { v.ten = `Trụ Tử (${T.mau}%)`; P.doi = true; } }
      if (!T.mau) { boVat(P, "tru10"); noi(P, "", "Trụ Tử đã bị đánh tan!"); for (const tk of P.trong) trongThuong(P, tk, "Trụ Tử bị đánh tan"); return; }
      if (t >= T.het) { noi(P, "", "Tính thời gian 5 phút kết thúc."); xong(P); }
    },
  },
  11: { // Hoa có màu rất đỏ: Phá Oản Nhi
    bat(P, T) { T.buoc = 1; T.hoa = {}; vat(P, "pon", "phaOan", DM.t11_boss); },
    bam(P, T, id, tk, h) {
      if (id === "pon") {
        if (T.buoc === 1) return say("Muốn vượt ải không? Vậy thì đưa đây 1000 vạn lượng tiền mãi lộ phí đi.", [["Đưa", "dap", "pon:1"], ["Không đưa", "dap", "pon:2"], ["Để ta suy nghĩ", null]]);
        if (T.buoc < 5) {
          const n = T.hoa[tk] | 0; if (!n) return { talk: ["Đợi ngươi hái được loại hoa mà ta cần rồi hãy đến tìm ta nhé."] };
          T.hoa[tk] = n - 1;
          if (T.buoc === 2) { T.buoc = 3; return { talk: ["Đóa hoa này không được đỏ cho lắm, các ngươi lại hái vài cái đi."] }; }
          if (T.buoc === 3) { T.buoc = 4; return { talk: ["Cái này mà cũng nói là màu đỏ à? Tiếp tục hái đi! bằng không đừng có mơ mà vượt ải ."] }; }
          T.buoc = 5; DM.t11_monster.forEach((p) => them(P, 1705, p)); return { talk: ["Ôi ta thật là thất vọng với các ngươi quá, các chị em, hãy lôi họ ra mà đánh cho ta một trận!"] };
        }
        return { talk: ["Các chị em, hãy lôi họ ra mà đánh cho ta một trận!"] };
      }
      if (T.buoc >= 2) return BAR(3, "Hái được rồi");
      return null;
    },
    dap(P, T, id, sel, tk, h) {
      if (T.buoc !== 1) return null;
      if (sel === 1) { const gia = 10000000; if ((+h.gold || 0) < gia) return { talk: ["Đợi gom đủ tiền rồi đến tìm ta nhé."] }; h.gold -= gia; xong(P); return { tin: [`Đã đưa ${soVn(gia)} lượng tiền mãi lộ cho Phá Oản Nhi.`] }; }
      if (sel === 2) { T.buoc = 2; DM.t13_lamp.forEach((p, i) => vat(P, "hoa" + i, "hoa", p)); return { talk: ["Không đưa à? Vậy thì giúp ta hái một đóa hoa có màu đỏ nhất đem về đây."] }; }
      return null;
    },
    barXong(P, T, id, tk) { if (!G(P).vat.has(id)) return; boVat(P, id); T.hoa[tk] = (T.hoa[tk] | 0) + 1; noi(P, "", `${G(P).tenTk(tk)} hái được một đóa hoa màu đỏ`); },
    chet(P) { if (!conSong(P)) xong(P); },
  },
  12: { // Thập Bát Đồng Nhân: mở đủ 5 Tượng Phật -> 18 Đồng Nhân -> Đồng Nhân thủ lĩnh
    bat(P, T) { T.mo = 0; T.ra = 0; const he = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5); DM.t12_joss.forEach((p, i) => vat(P, "tuong" + i, "tuong", p, `Tượng Phật (${HE[he[i]]})`, HINH_HE[he[i]], { he: he[i] })); },
    bam(P, T) { if (T.dang) return { talk: ["Cơ quan đang được mở, không cần phải mở lại"] }; if (T.ra) return { talk: ["Cơ quan đã được mở, không cần phải mở lại"] }; T.dang = 1; return BAR(3, "Đang mở"); },
    barHong(P, T) { T.dang = 0; },
    barXong(P, T, id) {
      T.dang = 0; const v = G(P).vat.get(id); if (!v) return;
      if (T.mo & (1 << v.he)) return { talk: ["Tượng Phật này đã được kích hoạt, không cần phải mở lại"] };
      T.mo |= 1 << v.he; noi(P, "", "Mở thành công.");
      if (T.mo === 31) { T.ra = 1; DM.t12_monster.forEach((p) => them(P, 1712, p, "dn", "Thập Bát Đồng Nhân")); }
    },
    chet(P, T, k) { if (k === "boss") return xong(P); if (k === "dn" && !conSong(P)) them(P, 1713, DM.t12_boss, "boss"); },
  },
  17: { // Tương Sinh Tương Khắc: mở đúng 5 lần
    bat(P, T) { T.dung = 0; T.nguoi = null; T.he = -1; T.ai = 0; vat(P, "sinh", "sinh", DM.t17_accrue); vat(P, "khac", "khac", DM.t17_conquer); DM.t12_joss.forEach((p, i) => vat(P, "dt" + i, "tuong", p, `Điêu Tượng (${HE[i]})`, HINH_HE[i], { he: i })); },
    bam(P, T, id, tk) {
      if (id === "sinh" || id === "khac") {
        const ai = id === "sinh" ? 1 : 2;
        if (T.ai && T.ai !== ai) return { talk: [`câu hỏi là do ${T.ai === 1 ? "Tương Sinh Tử" : "Tương Khắc Tử"} đặt ra, đi tìm anh ta nhé.`] };
        if (T.dang) return { talk: ["Xin hãy mở Điêu Tượng ra rồi lại gặp ta."] };
        if (!T.nguoi) { T.nguoi = tk; T.hoi = Math.floor(Math.random() * 5); T.he = (ai === 1 ? SINH : KHAC)[T.hoi]; T.ai = ai; }
        const msg = `${G(P).tenTk(T.nguoi)}, Xin hãy mở ${ai === 1 ? "" : "tất cả "}${HE[T.hoi]} Điêu Tượng Ngũ Hành`;
        noi(P, "", msg); return { talk: [msg] };
      }
      if (T.dang) return null;
      T.dang = 1; return BAR(3, "Đang mở");
    },
    barHong(P, T) { T.dang = 0; noi(P, "", "Mở thất bại."); },
    barXong(P, T, id, tk) {
      T.dang = 0; const v = G(P).vat.get(id); if (!v) return;
      if (v.he === T.he) { noi(P, "", "Mở thành công."); if (++T.dung >= 5) xong(P); }
      else { noi(P, "", "Mở thất bại."); if (T.nguoi) trongThuong(P, T.nguoi, "Mở sai Điêu Tượng"); T.he = -1; }
      T.ai = 0; T.nguoi = null;
    },
  },
  20: { bat(P) { them(P, 1722, DM.t20_boss, "boss"); noi(P, "Hoắc Viêm Viêm", "Ta đốt! ta đốt! ta đốt này! đốt đốt đốt"); DM.t20_pillar.forEach((p) => them(P, 1723, p, "tru")); }, chet(P, T, k) { if (k === "boss") xong(P); } },
  21: { // Sát Chi Bất Tận: hạ hết Nam đệ tử; hạ Nữ đệ tử -> ra 2 người
    bat(P) { DM.t21_boy.slice(0, 5).forEach((p) => them(P, 1629, p, "nam")); DM.t21_girl.slice(0, 5).forEach((p) => them(P, 1800, p, "nu")); },
    chet(P, T, k, m) {
      if (k === "nu") { for (let i = 0; i < 2; i++) Math.random() < 0.5 ? them(P, 1629, [m.x, m.y], "nam") : them(P, 1800, [m.x, m.y], "nu"); return; }
      if (![...P.q.values()].some((c) => c.mau > 0 && G(P).qk.get(c.uid) === "nam")) xong(P);
    },
  },
  22: { // Ngọc Long Cao Thủ: 20 giây 1 đợt 5 con (bỏ đợt cũ), hạ đủ 10
    bat(P, T) { T.giet = 0; T.dot = []; T.luc = 0; T.bao = Date.now() + 60000; },
    tick(P, T, t) {
      if (t >= T.luc) { T.luc = t + 20000; for (const u of T.dot) xoaQ(P, u); T.dot = DM.t22_monster.map((p) => them(P, 1695, p)); }
      if (t >= T.bao) { T.bao = t + 60000; noi(P, "", `Đã kích sát ${T.giet} Ngọc Long Cao Thủ`); }
    },
    chet(P, T) { if (++T.giet >= 10) xong(P); },
  },
  23: { // Kiên trì: sống 5 phút giữa 10 Trụ Tử
    bat(P, T) { T.het = Date.now() + 300000; DM.pillars.forEach((p) => them(P, 1672, p, "tru")); noi(P, "", "Tính thời gian bây giờ bắt đầu."); },
    tick(P, T, t) { if (t >= T.het) { noi(P, "", "Tính thời gian 5 phút kết thúc."); xong(P); } },
  },
  24: { // Ngọc Long Thần Tăng + 3 Trụ Tử + 5 Ngọc Long Cao Thủ: hạ Thần Tăng và hộ vệ
    bat(P) { them(P, 1727, DM.t24_boss, "boss"); DM.t24_pillar.forEach((p) => them(P, 2197, p, "tru")); DM.t24_monster.slice(0, 5).forEach((p) => them(P, 1695, p, "hv")); },
    chet(P, T, k) { if (k === "tru") return; if (![...P.q.values()].some((c) => c.mau > 0 && G(P).qk.get(c.uid) !== "tru")) xong(P); },
  },
  32: { // Sinh Tử Tương Y: hạ cả hai trong vòng 10 giây
    bat(P, T) { T.a = them(P, 1734, DM.t32_boy, "nam"); T.b = them(P, 1733, DM.t32_girl, "nu"); T.ta = 0; T.tb = 0; },
    chet(P, T, k) {
      if (k === "nam") T.ta = Date.now(); else T.tb = Date.now();
      if (T.ta && T.tb) { if (Math.abs(T.ta - T.tb) <= 10000) return xong(P); T.a = them(P, 1734, DM.t32_boy, "nam"); T.b = them(P, 1733, DM.t32_girl, "nu"); T.ta = T.tb = 0; return; }
      T.cho = Date.now() + 10000;
    },
    tick(P, T, t) { if (T.cho && t >= T.cho) { T.cho = 0; if (T.ta && !T.tb) { T.a = them(P, 1734, DM.t32_boy, "nam"); T.ta = 0; } if (T.tb && !T.ta) { T.b = them(P, 1733, DM.t32_girl, "nu"); T.tb = 0; } } },
  },
  33: { // Mở chưa hết rương: hạ hết 5 cao thủ rồi mở rương — 30% qua ải, 30% đợt cao thủ mới, 40% còn rương nữa
    bat(P, T) { vat(P, "ruong", "ruong", DM.t33_box); T.q = DM.t33_monster.slice(0, 5).map((p) => them(P, 1695, p)); },
    bam(P, T) { if (T.q.some((u) => song(P, u))) return null; if (T.dang) return null; T.dang = 1; return BAR(3, "Đang mở"); },
    barHong(P, T) { T.dang = 0; noi(P, "", "Mở thất bại."); },
    barXong(P, T) {
      T.dang = 0; noi(P, "", "Mở thành công."); const r = Math.random() * 100;
      if (r < 30) { xong(P); return { talk: ["Các ngươi đã mở rương, thành công làm kinh động đến cơ quan, chúc mừng chư vị đã qua ải"] }; }
      if (r < 60) { for (const u of T.q) xoaQ(P, u); T.q = DM.t33_monster.slice(0, 5).map((p) => them(P, 1695, p)); return { talk: ["Các ngươi đã mở rương, nhưng mà đã làm cho một đám quái xuất hiện"] }; }
      return { talk: ["Các ngươi đã mở rương, phát hiện bên trong còn có một cái rương nữa"] };
    },
  },
  40: { // Càng nhanh càng tốt: đánh tan Trụ Tử, mỗi 2 phút 1 người trọng thương
    bat(P, T) { them(P, 1743, DM.t40_boss, "boss"); T.luc = Date.now() + 120000; },
    tick(P, T, t) { if (t >= T.luc) { T.luc = t + 120000; const tk = rnd([...P.trong]); if (tk) { noi(P, "", `${G(P).tenTk(tk)} bị tiêu diệt rồi, hãy nhanh chóng đánh tan Trụ.`); trongThuong(P, tk, "Quá 2 phút chưa đánh tan Trụ Tử"); } } },
    chet(P, T, k) { if (k === "boss") xong(P); },
  },
  41: { bat(P) { them(P, 2196, DM.gujuesha, "boss"); }, chet(P, T, k) { if (k === "boss") xong(P); } },
  49: { // Khảo nghiệm cuối cùng (task_final.lua)
    bat(P, T) { T.buoc = 1; vat(P, "hp", "hoPhap", DM.yulonghufa); },
    bam(P, T, id) {
      if (id !== "hp" || T.buoc !== 1) return null;
      if (!T.ra) { T.ra = 1; DM.yulongboys.forEach((p) => them(P, 1629, p, "dz")); DM.yulonggirls.forEach((p) => them(P, 1630, p, "dz")); }
      return { talk: ["Muốn gặp được Trang Chủ bắt buộc phải bước qua cửa của ta trước, xin hãy ra tay đi!"] };
    },
    chet(P, T, k) {
      if (T.buoc === 1 && k === "dz" && ![...P.q.values()].some((c) => c.mau > 0)) {
        T.buoc = 2; boVat(P, "hp"); T.lct = them(P, 1625, DM.boss, "b2");
        noi(P, "Long Cửu Thiên", "Các vị quả là nhân trung long phượng, quả nhiên có thể vượt qua được trùng trùng nguy hiểm để đến đây gặp ta. Hiện tại các vị hãy thử xem võ công của ta!");
        return;
      }
      if (T.buoc === 3 && k === "b3_" + T.that) return this.buoc4(P, T);
      if (T.buoc === 4 && k === "b4") xong(P);
    },
    buoc4(P, T) {
      T.buoc = 4; for (const u of T.ba || []) xoaQ(P, u); T.ba = [];
      vat(P, "lct", "lct", DM.boss);
      const L = ["Các vị quả là những cao thủ mà trăm năm ta mới được gặp một lần, quả nhiên đã đánh bại được Bách Biến Ma Thân của ta. Không giấu gì các vị, chủ nhân đích thực của Ngọc Long Sơn Trang là Kim Quốc…",
        "Nếu như các vị vẫn cứng đầu cố chấp như vậy, thì đừng có trách ta hạ thủ không lưu tình, các ngươi đã bị ta hạ một độc cổ gọi là Kim Tàm Tuyệt Mệnh Cổ!",
        "Linh Lung, ra tay đi, hãy cho cái bọn người ngoan cố này nếm mùi lợi hại của ta!",
        "Lung Linh, Lung Linh, ngươi đâu rồi còn không ra tay đi? nhanh phát động Cổ Độc của ngươi đi, ta chịu không nỗi bọn người này nữa rồi!"];
      const t = Date.now(); T.lich = L.map((s, i) => [t + i * 4000, "Long Cửu Thiên", s]);
      T.lich.push([t + 17000, "lungLinh"], [t + 17000, "Phượng Lung Linh", "Thiên Ca, tại sao huynh còn chưa tỉnh ngộ lại, bao năm nay huynh luôn lấy những trang bị tốt để dụ dỗ các hảo hán giang hồ, lấy Kiếm Gia để làm vang danh thiên hạ, giết hại không biết bao nhiêu người…"],
        [t + 17000, "Long Cửu Thiên", "Linh Lung, ngươi, ngươi !"], [t + 19000, "danh"]);
    },
    tick(P, T, t) {
      if (T.buoc === 2) { const m = P.q.get(T.lct); if (m && m.mau > 0 && m.mau < m.mauMax * 0.5) {
        T.buoc = 3; xoaQ(P, T.lct); T.that = Math.floor(Math.random() * 3); T.ba = DM.bosses.map((p, i) => them(P, 1625, p, "b3_" + i));
        noi(P, "Long Cửu Thiên", "Xem ra ta bại dưới tay của các ngươi rồi, hãy xem ' Bách Biến Ma Thân' của ta đây !"); } }
      if (T.buoc === 3) { const m = P.q.get(T.ba[T.that]); if (m && m.mau > 0 && m.mau < m.mauMax * 0.4) this.buoc4(P, T); }
      if (T.buoc === 4) {
        while (T.lich && T.lich.length && T.lich[0][0] <= t) {
          const e = T.lich.shift();
          if (e[1] === "lungLinh") vat(P, "pll", "lungLinh", DM.fenglinglong);
          else if (e[1] === "danh") { boVat(P, "lct"); them(P, 1657, DM.boss, "b4"); T.hoi = t + 5000; }
          else noi(P, e[1], e[2]);
        }
        if (T.hoi && t >= T.hoi) { T.hoi = t + 5000; G(P).hoiSo++; P.doi = true; } // Step4:AddBlood — CastSkill(93, 20) mỗi 5 giây
      }
    },
  },
};
const conSong = (P) => [...P.q.values()].some((c) => c.mau > 0);

// ---------- gian / việc ----------
function popViec(P) {
  const g = G(P);
  if (!g.tu || !g.tu.length) { g.tu = VIEC_DS.slice(); g.dau = g.pop === 0; }
  const n = g.dau ? g.tu.length - 2 : g.tu.length; g.dau = false; // gian đầu không ra 10 / 23
  const i = Math.floor(Math.random() * n), id = g.tu[i]; g.tu.splice(i, 1); g.pop++;
  return id;
}
// sang gian mới (EnterRandomRoom + Room:InitTask)
function gianMoi(P) {
  const g = G(P);
  M.sinhPha(P); // đợt mới: bỏ quái gian cũ
  g.vat = new Map(); g.qk = new Map(); g.qi = 0; g.T = null; g.bar = new Map();
  g.gian++; g.st = "cho"; g.tid = g.so >= C().soGian ? 49 : popViec(P); g.bat = 0;
  vat(P, "bia", "bia", DM.stele); vat(P, "duoc", "duoc", DM.entrance_top ? [DM.entrance_top[0] - 60, DM.entrance_top[1] + 20] : DM.stele, null, null, { script: "s1:duoc-dao" });
  P.sinh = Date.now();
  noi(P, "", "Đại hiệp đã đi vào một gian phòng thần bí, hãy nhấn vào Bia Đá ở giữa gian phòng, sẽ có khiêu chiến đang đợi đại hiệp!");
}
function batViec(P) {
  const g = G(P); if (g.st !== "cho") return;
  g.st = "dang"; g.bat = Date.now() + C().choGiay * 1000;
  if (g.tid === 49) { const cf = C(); P.han = Math.round((Date.now() - P.bd) / 1000) + cf.hanCuoi; noi(P, "", `Tiến vào căn phòng sự kiện cuối cùng, bắt đầu tính lại ${Math.round(cf.hanCuoi / 60)} phút`); }
  noi(P, "", "Sự kiện đã gần đến, 10 giây sau sẽ bắt đầu, xin hãy nhấn vào Bia Đá để xem hướng dẫn vượt ải.");
}
function xong(P) {
  const g = G(P); if (g.st !== "dang" || !g.T) return;
  const cf = C(); g.st = "xong"; g.so++;
  for (const u of [...P.q.keys()]) { const m = P.q.get(u); if (m && m.mau > 0) P.q.delete(u); } doiQ(P);
  for (const [id, v] of g.vat) if (id !== "bia" && id !== "duoc") g.vat.delete(id);
  g.T = null; g.bar = new Map();
  if (g.tid === 49) return cuoi(P);
  const tin = [`Hoàn thành gian thứ ${g.so} (${(D.viec[g.tid] || [""])[0]}).`];
  for (const tk of P.trong) M.choThuong(tk, { kb: "kgmc", kn: cf.knGian, kgRuong: g.so === cf.soGian ? cf.ruongGian5 : 0, xsk: [["kg", { gian: g.so }]], tin });
  noi(P, "", "chúc mừng các hạ đã hoàn thành thử thách của phòng này, xin nhấp vào Thạch Bi để vào phòng kế tiếp.");
}
// FinalBossAward: [1] 10 triệu + 5 Bảo Rương; [2], [3]: mỗi bảng bốc 1 theo nRate (%)
const CUOI2 = [["ace:ms:4149", 1, 4.38], ["ace:ms:2219", 1, 3], ["ace:ms:30045", 1, 1], [null, 10, 10]]; // Thiên Sơn Thánh Thủy (tiểu) — Node chưa có
const CUOI3 = [["ace:ms:4812", 1, 0.04], ["ace:ms:4814", 1, 0.04], ["ace:ms:4815", 1, 0.04], ["ace:ms:4816", 1, 0.04], ["ace:ms:4817", 1, 0.04], ["ace:ms:4818", 1, 0.04],
  ["ace:ms:4819", 1, 0.04], ["ace:ms:4820", 1, 0.04], ["ace:ms:4811", 5, 0.7], [null, 1, 0.04], [null, 1, 0.04]]; // Đồ Phổ Tinh Sương Thượng / Hạ Giới — Node chưa có
function boc1(bang) { let p = Math.random() * 100; for (const r of bang) { p -= r[2]; if (p < 0) return r; } return null; }
function cuoi(P) {
  const cf = C(), giay_ = Math.floor((Date.now() - P.bd) / 1000);
  P.ket = { xong: 1, giay: giay_ }; P.doi = true;
  for (const tk of P.trong) {
    const mon = []; for (const b of [CUOI2, CUOI3]) { const r = boc1(b); if (r && r[0]) mon.push([r[0], r[1]]); }
    M.choThuong(tk, { kb: "kgmc", xong: 1, kn: cf.knCuoi, kgRuong: cf.ruongCuoi, kgMon: mon, xsk: [["kg", { xong: 1, giay: giay_ }]], tin: ["Chúc mừng đại hiệp đã vượt ải thành công, tìm được bí mật cuối cùng của Kiếm Gia!"] });
  }
  try { TG().thongBao(`Tổ đội của ${P.truong.ten} đã tiêu diệt thành công Boss Long Cửu Thiên tại Thí Kiếm Cốc`); } catch {}
}
// trọng thương (Maze:Kill / KickPlayer): bỏ dở việc gian này, quá 5 lần thì ra
function trongThuong(P, tk, lyDo) {
  const g = G(P), n = (g.chet[tk] = (g.chet[tk] | 0) + 1), cf = C();
  if (n > cf.chetToiDa) {
    M.choThuong(tk, { tin: ["Đại hiệp lần này ngươi khiêu chiến với Kiếm Gia thân mang trọng thương, không thể tiếp tục tham gia. Thắng bại là chuyện thường tình, xin đừng nản chí."] });
    M.DI.set(tk, { di: { ...VE, hoiSinh: 1 } }); M.roiPhong(P, tk); return "ra";
  }
  if (g.st === "dang" || g.st === "cho") { gianMoi(P); }
  M.DI.set(tk, { tin: [`${lyDo ? lyDo + " — " : ""}Ngươi đã bị trọng thương (${n}/${cf.chetToiDa}), được đưa sang một gian phòng mới.`], di: { z: BAI, at: rnd(DM.entrs), hoiSinh: 1 } });
  return "gian";
}

// ---------- kịch bản trên bộ máy phòng (viem-de.js MAY) ----------
const K = {
  ten: "kgmc", tde: TDE, kind: "kiếm gia mê cung", get bai() { return BAI; },
  dang: (h) => tt(h).dang || null,
  tomTat(h) { const S = tt(h); return { luot: S.luot, toiDa: C().luotNgay }; },
  sinh(P) { /* gian do gianMoi dựng */ },
  chet(P, m) {
    const g = G(P), k = g.qk.get(m.uid); g.qk.delete(m.uid);
    const V_ = g.T && VIEC[g.tid]; if (V_ && V_.chet) try { V_.chet(P, g.T, k, m); } catch (e) { console.error("[kiem-gia] chet", g.tid, e.message); }
  },
  het() {},
  tick(P, t) {
    const g = G(P); if (!g) return;
    if (g.st === "dang" && !g.T && t >= g.bat) { g.T = {}; const V_ = VIEC[g.tid]; P.sinh = t; try { V_.bat(P, g.T); } catch (e) { console.error("[kiem-gia] bat", g.tid, e.message); } }
    if (g.st === "dang" && g.T) { const V_ = VIEC[g.tid]; if (V_.tick) try { V_.tick(P, g.T, t); } catch (e) { console.error("[kiem-gia] tick", g.tid, e.message); } }
  },
  hetGio(P) { for (const tk of P.trong) M.choThuong(tk, { tin: ["Hết thời gian khiêu chiến Kiếm Gia Mê Cung."] }); },
  tt(P) {
    const g = G(P), V_ = D.viec[g.tid] || ["", ""];
    const nhan = g.st === "cho" ? `Gian ${g.so + 1}${g.tid === 49 ? " (cuối)" : ""} · bấm Bia Đá` : g.st === "dang" ? `Gian ${g.so + 1}: ${V_[0]}` : `Đã qua ${g.so} gian · bấm Bia Đá sang gian mới`;
    return { tde: TDE, tong: C().soGian + 1, nhan, khongQuai: g.st !== "dang" || !conSong(P), xongTin: "Đã vượt qua Kiếm Gia Mê Cung!", thuaTin: "Hết giờ — Kiếm Gia Mê Cung kết thúc",
      kgVat: [...g.vat.values()].map((v) => [v.id, v.ten, v.hinh, v.x, v.y, v.script || ""]), kgNoi: g.noi, kgHoi: g.hoiSo, kg: [g.so, g.st, g.tid] };
  },
  nhan(h, r, kq) {
    const S = tt(h), them_ = [];
    if (r.kgRuong > 0) { try { V().them(h, BAO_RUONG, r.kgRuong); them_.push(`${r.kgRuong} ${tenK(BAO_RUONG)}`); } catch {} }
    for (const [k, n] of r.kgMon || []) { try { V().them(h, k, n); them_.push(`${n} ${tenK(k)}`); try { TG().thongBao(`Chúc mừng ${h.name} nhận được ${tenK(k)} khi hạ Long Cửu Thiên ở Kiếm Gia Mê Cung!`); } catch {} } catch {} }
    if (them_.length && kq && kq.tin) kq.tin.push(`Nhận được ${them_.join(", ")}.`);
    if (r.xong) { S.xong++; if (S.dang) S.dang.ket = { xong: 1 }; try { require("./hoat-dong-ngay.js").ghi(h); } catch {} }
  },
  roi(h) { const S = tt(h), X = M.dangChung(S.dang); if (X && X.P) M.roiPhong(X.P, X.tk); delete S.dang; },
  lam(h, b, tk) {
    switch (b.viec) {
      case "mo": return moVao(h);
      case "gioiThieu": return gioiThieu();
      case "baoDanh": return baoDanh(h, tk);
      case "vao": return vao(h, tk);
      case "soLan": return soLan(h);
      case "veBt": { const X = M.dangChung(tt(h).dang); return X && X.P && !X.ket ? { di: { z: BAI, at: rnd(DM.entrs) } } : moVao(h); }
      case "chuQuan": return chuQuan(h);
      case "lenh": return lenh(h);
      case "lenhMua": return lenhMua(h);
      case "vat": return bamVat(h, tk.ten, String(b.n || ""));
      case "dap": return dap(h, tk.ten, String(b.n || ""));
      case "barXong": return barKet(h, tk.ten, String(b.n || ""), true);
      case "barHong": return barKet(h, tk.ten, String(b.n || ""), false);
      case "bia1": return bia1(h, tk.ten);
      case "bia2": return bia2(h, tk.ten);
      case "ra": return ra(h, false, tk);
      case "chet": return ra(h, true, tk);
      case "ruong": return ruongBb(h);
      case "ruong1": return moRuong(h, false);
      case "ruong2": return moRuong(h, true);
      case "xem": return {};
      default: loi("Việc không rõ");
    }
  },
};
const dangP = (h) => { const X = M.dangChung(tt(h).dang); return X && X.P && !X.ket ? X : null; };

// ---------- Tiểu Châu Châu (npc_dialog.lua NpcXiaozhuzhu) ----------
function moVao(h) {
  const X = dangP(h), o = [];
  if (X) o.push(["Trở lại Kiếm Gia Mê Cung", "veBt"]);
  o.push(["Giới thiệu về Phó Bản Kiếm Gia", "gioiThieu"], ["báo danh hình thức cá nhân", "baoDanh"], ["Kiểm tra số lần hôm nay ta có thể đi vào Kiếm Gia", "soLan"], ["Ta chỉ ghé thăm", null]);
  return { ten: "Tiểu Châu Châu", ...say("Chào đại hiệp, ta là một người con gái nghiêng nước nghiêng thành, tuyết nhường màu da Ngọc Long Sơn Trang đệ nhất mỹ nhân Tiểu Châu Châu, xin hỏi đại hiệp kiếm ta có chuyện gì xin chỉ giáo?", o) };
}
const gioiThieu = () => ({ ten: "Tiểu Châu Châu", ...say(`Kiếm Gia Mê Cung (1 người): cấp ${R(C().cap)} trở lên, mang theo ${Y("Ngọc Long Lệnh Bài")} (mỗi lần vào tốn 1 cái), chỉ báo danh từ ${R("phút 0 tới phút 30")} mỗi giờ, mỗi ngày ${R(C().luotNgay + " lần")}. Trong ${R("30 phút")} phải vượt ${R(C().soGian + " gian phòng")} — mỗi gian 1 thử thách, bấm Bia Đá giữa gian để xem — rồi tới gian cuối gặp Trang Chủ ${R("Long Cửu Thiên")}. Mỗi gian qua được ${Y("10 triệu kinh nghiệm")}, gian thứ 5 thêm ${Y("5 Bảo Rương Kiếm Gia")}. Trọng thương quá ${R(C().chetToiDa + " lần")} thì không thể tiếp tục.`, [["Trở lại", "mo"], dong]) });
function soLan(h) { const S = tt(h); return { ten: "Tiểu Châu Châu", talk: [`Hôm nay các hạ còn có thể đi vào Kiếm Gia ${Math.max(0, C().luotNgay - S.luot)} lần.`] }; }
function baoDanh(h, tk) {
  const cf = C(), S = tt(h);
  if (cf.gioBaoDanh) { const m = Math.floor(((Date.now() / 60000) + 7 * 60) % 60); if (m > 30) return { ten: "Tiểu Châu Châu", talk: ["Chỉ có thể báo danh sau đầu mỗi giờ và trước 30 phút."] }; }
  if ((h.lvl | 0) < cf.cap) return { ten: "Tiểu Châu Châu", talk: ["cấp độ của các hạ chưa đủ, không thể gia nhập."] };
  if (M.demMon(h, LENH) < 1) return { ten: "Tiểu Châu Châu", talk: ["rất tiếc, các hạ không mang theo lệnh bài Ngọc Long, không thể gia nhập Kiếm Gia."] };
  if (S.luot >= cf.luotNgay) return { ten: "Tiểu Châu Châu", talk: ["số lần thách đấu của các hạ với Kiếm Gia trong ngày hôm nay đã hết, ngày mai đến nhé."] };
  const bc = M.banCho(h); if (bc) return { ten: "Tiểu Châu Châu", talk: [`Các hạ đang ở trong ${bc}.`] };
  return { ten: "Tiểu Châu Châu", ...say(`Vào Kiếm Gia Mê Cung một mình? Sẽ tốn 1 ${Y("Ngọc Long Lệnh Bài")} (đang có ${M.demMon(h, LENH)}), hôm nay còn ${Y(cf.luotNgay - S.luot)} lần.`, [["Vào", "vao"], ["Để ta chuẩn bị đã", null]]) };
}
function vao(h, tk) {
  const r = baoDanh(h, tk); if (!r.say) return r;
  const cf = C(), S = tt(h), t = Date.now();
  M.boMon(h, LENH, 1); S.luot++;
  const P = M.taoPhong(K, { bai: BAI, ds: [{ a: tk.ten, ten: h.name, hA: h }], bd: t, sinh: t, han: cf.han, ai: 1, pha: "de", hs: 1, lv: Math.min(200, Math.max(cf.cap, h.lvl | 0)),
    kg: { so: 0, gian: 0, pop: 0, st: "cho", tid: 0, vat: new Map(), qk: new Map(), qi: 0, T: null, bar: new Map(), noi: [], noiSo: 0, chet: {}, hoiSo: 0, tu: null, tenTk: null } });
  const ten = new Map([[tk.ten, h.name]]); P.kg.tenTk = (a) => ten.get(a) || a;
  gianMoi(P);
  S.dang = { phong: P.id, tk: tk.ten, luc: t };
  try { P5.phat(h, "kg", { vao: 1 }); } catch {}
  return { tin: ["các hạ đã thành công gia nhập Kiếm Gia, bắt đầu thám hiểm."], di: { z: BAI, at: rnd(DM.entrs) } };
}
// ---------- Thiên Xu Hộ Kiếm Sứ Chu Quân: Ngọc Long Lệnh Bài ----------
function chuQuan(h) {
  const S = tt(h), cf = C(), o = [];
  o.push([S.lenh >= cf.lenhNgay ? "Hôm nay đã nhận Ngọc Long Lệnh Bài" : "Ta đến để nhận Ngọc Long Lệnh Bài", S.lenh >= cf.lenhNgay ? null : "lenh"]);
  if (cf.lenhXu > 0) o.push([`Mua thêm Ngọc Long Lệnh Bài (${cf.lenhXu} Xu)`, "lenhMua"]);
  o.push(["Ta chỉ đến chơi", null]);
  return { ten: "Chu Quân", ...say("Cung nghênh đại hiệp, lão phu ta là Thiên Xu Hộ Kiếm Sứ của Ngọc Long Sơn Trang. Ngọc Long Sơn Trang nguyện lòng mở cửa Kiếm Gia cho những anh hùng võ lâm khắp nơi hội tụ rèn luyện võ công vì nước báo ân; có tín vật của Bổn Trang là <color=red>Ngọc Long Lệnh Bài<color> trên tay, đại hiệp có thể đi vào Kiếm Gia.", o) };
}
function lenh(h) {
  const S = tt(h), cf = C();
  if (S.lenh >= cf.lenhNgay) return { ten: "Chu Quân", talk: ["Hôm nay ngươi đã nhận rồi, ngày mai hãy đến."] };
  V().them(h, LENH, 1); S.lenh++;
  return { ten: "Chu Quân", talk: [`${h.name} đại hiệp, đây là tín vật của Bổn Trang — Ngọc Long Lệnh Bài. Mong rằng đại hiệp có thể qua việc huấn luyện tại đây, nhận được những trang bị cực phẩm, sớm muộn gì cũng có ngày đền ân báo quốc.`], tin: ["Nhận được 1 Ngọc Long Lệnh Bài."] };
}
function lenhMua(h) {
  const cf = C(); if (!(cf.lenhXu > 0)) loi("Không bán");
  if ((h.xu | 0) < cf.lenhXu) return { ten: "Chu Quân", talk: [`Cần ${cf.lenhXu} Xu.`] };
  h.xu -= cf.lenhXu; V().them(h, LENH, 1);
  return { tin: [`Mua 1 Ngọc Long Lệnh Bài (−${cf.lenhXu} Xu).`] };
}

// ---------- vật trong gian ----------
function gan(a, v, r) { const p = choi(a); return !p || (p.zone === BAI && Math.hypot(p.x - v.x, (p.y - v.y) * 2) <= (r || 420)); } // vị trí cũ quá (mất kênh tức thời): cho qua
function bamVat(h, tk, id) {
  const X = dangP(h); if (!X) return { talk: ["Ngươi không ở trong Kiếm Gia Mê Cung."] };
  const P = X.P, g = G(P), v = g.vat.get(id); if (!v) return {};
  if (!gan(tk, v)) return { tin: ["Hãy đến gần hơn."] };
  if (id === "bia") return bia(P, tk);
  const V_ = g.T && VIEC[g.tid]; if (!V_ || !V_.bam) return {};
  const r = V_.bam(P, g.T, id, tk, h); if (!r) return {};
  if (r.bar) { g.bar.set(tk, { id, luc: Date.now(), giay: r.bar.giay }); return { kgBar: { id, giay: r.bar.giay, nhan: r.bar.nhan } }; }
  return { ten: v.ten, ...r };
}
function barKet(h, tk, id, ok) {
  const X = dangP(h); if (!X) return {};
  const P = X.P, g = G(P), b = g.bar.get(tk); if (!b || b.id !== id) return {};
  g.bar.delete(tk);
  const V_ = g.T && VIEC[g.tid]; if (!V_) return {};
  if (ok && Date.now() - b.luc < b.giay * 1000 - 600) ok = false;
  const r = ok ? (V_.barXong && V_.barXong(P, g.T, id, tk)) : (V_.barHong && V_.barHong(P, g.T, id, tk));
  return r && typeof r === "object" ? r : {};
}
function dap(h, tk, n) {
  const X = dangP(h); if (!X) return {};
  const P = X.P, g = G(P), [id, sel] = n.split(":"); const V_ = g.T && VIEC[g.tid];
  if (!V_ || !V_.dap || !g.vat.has(id)) return {};
  return V_.dap(P, g.T, id, +sel | 0, tk, h) || {};
}
// Bia Đá (NpcStele:Say / OnAnswer)
function bia(P, tk) {
  const g = G(P), I = D.viec[g.tid] || ["", ""], cf = C();
  if (g.st === "cho") return { ten: "Bia Đá", ...say(`[${I[0]}]<enter>${I[1]}`, [["Khai mở", "bia1"], [" Hủy bỏ ", null]]) };
  if (g.st === "xong") {
    const con = cf.soGian - g.so;
    return { ten: "Bia Đá", ...say(con <= 0 ? "chúc mừng các hạ đã đến ải này, đại chiến với boss sắp diễn ra." : `chúc mừng các hạ hoàn thành cửa này, đại chiến với boss vẫn còn ${con} cửa. Tiếp tục cố gắng nhé!!`,
      [["xác nhận chuyển đến", "bia2"], ["rời kiếm gia", "ra"], [" Kết thúc đối thoại!", null]]) };
  }
  return { ten: "Bia Đá", talk: [`[${I[0]}]<enter>${I[1]}`] };
}
function bia1(h, tk) { const X = dangP(h); if (!X) return {}; const P = X.P; if (!gan(tk, G(P).vat.get("bia") || { x: 0, y: 0 })) return { tin: ["Hãy đến gần Bia Đá."] }; batViec(P); return {}; }
function bia2(h, tk) {
  const X = dangP(h); if (!X) return {}; const P = X.P, g = G(P);
  if (g.st !== "xong") return {};
  gianMoi(P);
  return { tin: ["chú ý, các hạ đã được chuyển đến phòng mới"], di: { z: BAI, at: rnd(DM.entrs) } };
}
function ra(h, chet, tk) {
  const X = dangP(h);
  if (chet && X) { const r = trongThuong(X.P, tk.ten); const x = M.DI.get(tk.ten); M.DI.delete(tk.ten); if (r === "ra") delete tt(h).dang; if (x) return x; }
  if (X) K.roi(h); else delete tt(h).dang;
  return { tin: ["các hạ đã rời Mê Cung Kiếm Gia."], di: chet ? { ...VE, hoiSinh: 1 } : VE };
}

// ---------- Bảo Rương Kiếm Gia (item/mazebox.lua) ----------
const BR_NY = [[null, 1000000, 52], [null, 2000000, 30], [null, 3000000, 10], [null, 4000000, 5], [null, 5000000, 3]];
// Chân Nguyên Đơn (trung / đại) = 5 / 10 Chân Nguyên Đan; Huyết Long Đằng mọi cấp = Huyết Long Đằng; Hỗn nguyên chân đơn, Tinh Sương Y / Khí Giới,
// Huyền Thiết: Node chưa có
const BR_VANG = [[CNDAN, 10, 5], [CNDAN, 35, 10], [CNDAN, 70, 5], ["ace:ms:3203", 50, 10], ["ace:ms:3328", 5, 1.2], ["ace:ms:3328", 5, 1.1], ["ace:ms:3328", 5, 0.5],
  ["ace:ms:3811", 1, 1], ["ace:ms:3810", 1, 0.5], ["ace:ms:4813", 1, 0.002], ["ace:ms:4821", 1, 0.001], ["ace:ms:4877", 1, 0.007],
  [null, 2000000, 29.637], [null, 4000000, 15], [null, 5000000, 10], [null, 6000000, 5], [null, 8000000, 4], [null, 10000000, 2]];
function bocBang(bang) { const tong = bang.reduce((a, r) => a + r[2], 0); let p = Math.random() * Math.max(100, tong); for (const r of bang) { p -= r[2]; if (p < 0) return r; } return null; }
function ruongBb(h) {
  if (M.demMon(h, BAO_RUONG) < 1) return { talk: ["Không tìm thấy Bảo Rương Kiếm Gia"] };
  const a = M.demMon(h, KHOA_NY), b = M.demMon(h, KHOA_VANG);
  if (!a && !b) return say("Cần phải có Chìa Khóa Vàng hoặc Chìa Khóa Như ý mới có thể mở được Bảo Rương Kiếm Gia", [["Đóng", null]]);
  return say("Sử dụng chìa khóa để mở rương:", [...(a ? [["Sử dụng Chìa khóa như ý", "ruong1"]] : []), ...(b ? [["Sử dụng Chìa khóa vàng", "ruong2"]] : []), ["Đóng", null]]);
}
function moRuong(h, vang) {
  const khoa = vang ? KHOA_VANG : KHOA_NY;
  if (M.demMon(h, khoa) < 1) return say("Cần phải có Chìa Khóa Vàng hoặc Chìa Khóa Như ý mới có thể mở được Bảo Rương Kiếm Gia", [["Đóng", null]]);
  if (M.demMon(h, BAO_RUONG) < 1) return say("Không tìm thấy Bảo Rương Kiếm Gia", [["Đóng", null]]);
  M.boMon(h, khoa, 1); M.boMon(h, BAO_RUONG, 1);
  const r = bocBang(vang ? BR_VANG : BR_NY);
  let nhan = "";
  if (r && r[0]) { try { V().them(h, r[0], r[1]); nhan = `${r[1]} ${tenK(r[0])}`; } catch {} }
  else if (r) { h.exp = (h.exp || 0) + r[1]; const len = N.lenCap(h); nhan = `${soVn(r[1])} điểm kinh nghiệm${len ? ` (lên ${len} cấp)` : ""}`; }
  return { tin: [nhan ? `Mở Bảo Rương Kiếm Gia: nhận ${nhan}.` : "Mở Bảo Rương Kiếm Gia: rương trống."] };
}

M.dangKy(K);
// Kiếm Hiệp Bảo Điển: vào Kiếm Gia 1 lần / ngày tính năng động
try {
  const L = require("./hoat-dong-ngay.js").HD;
  if (!L.some((y) => y[0] === "kgmc")) L.push(["kgmc", TDE, (h) => { const S = h.ace && h.ace.p5 && h.ace.p5.kg; return S && S.ngay === hom() ? S.luot | 0 : 0; }, [[1, 10, 2]], { kn: 3000000, tien: 100000, knHM: 6000000, xu: 2 }]);
} catch (e) { console.error("[kiem-gia] không gắn được vào Kiếm Hiệp Bảo Điển:", e.message); }

module.exports = { D, K, VIEC, tt, get CF() { return C(); }, _thu: { bocBang, boc1, BR_VANG, CUOI2, CUOI3, gianMoi, xong, trongThuong } };
