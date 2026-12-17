// Phi phong nâng sao + Thiên Cang Phù (phần 5 — anh Khoai 11/12/2026 23:03, hạng mục 5; lộ trình: "làm song song với công thức Vô Cực ở Hội Quán").
// Nguồn (bảng số trong assets/data/phi-phong-p5.json):
//   - JX9 script/global/mantlesystem/mantleupgrade_head.lua: tăng sao (tbStarUpGradeData — tỉ lệ mỗi viên Tinh Ngọc theo sao, 100 vạn / lần, thất
//     bại không rớt sao, tăng sao xong khóa vĩnh viễn), đột phá thường (10 sao + 1 Thiên Tinh Ngọc, tỉ lệ nRateBreak, thất bại +1 chúc phúc, đầy chúc
//     phúc chắc chắn thành), đột phá cao cấp lên Vô Cực (10 sao + 100 Bách Luyện Thành Cương, 1 vạn vạn lượng, chắc chắn), đột phá lần 2 Huyền Kim Vô
//     Cực (15/20/25/30/35 Bách Luyện — Đại Tinh Ngọc cũng tính, 2000 vạn, mỗi lần +1 lỗ 10 sao, tối đa 5 lỗ; XOYO: cách nhau 15 ngày), khảm Tinh Thần
//     Thạch (không tháo, khảm đè được, không trùng loại); đột phá giữ đá cũ ở các lỗ trước (lỗ cũ thành 10 sao), lỗ mới 0 sao.
//     item_starore.lua (Tinh Thần Khoáng -> 1 trong 34 Tinh Thần Thạch theo trọng số), item_starstone.lua (Tinh Ngọc Nguyên Thạch + 1 Tinh Hỏa Than ->
//     Tinh Ngọc 15–90 / Mảnh Thiên Tinh Ngọc / Tinh Thần Khoáng), item_tianxingyu.lua (10 Mảnh -> 1 Thiên Tinh Ngọc), other_func_outputs.lua (nguồn
//     Nguyên Thạch: Viêm Đế boss cuối 2, đầu lĩnh Thủy tặc 1–2, Boss Sát thủ 10 %, vượt ải đợt 29: 2, Boss thế giới 10).
//     settings/item/004/starstone.txt: 34 Tinh Thần Thạch, trị theo sao của lỗ (1–10).
//   - XOYO functioninfo [披风升级]: phi phong cấp 1–5 có 1–5 lỗ (vd cấp 3 tám sao: 2 lỗ 10 sao + 1 lỗ 8 sao); năng động 20 / 50 trong ngày nhận
//     cùng số Tinh Ngọc. [披风天罡符] + billboard/desc.ini: phù "đầu – đảm – đuôi", đầu quyết định cấp ra và cấp tối đa, mỗi phù 1 thuộc tính theo cấp
//     (magicattrib_ge.txt "N级-天X符-清/祝-…", 40 loại × 12 cấp); chú linh (số phù = số lỗ, tối đa 6, không trùng loại), hóa linh (Hóa Linh Châu),
//     thăng linh (2 phù giống hệt -> cấp +1), hoán linh (5 phù cùng đầu -> 1 phù cùng đầu thuộc tính ngẫu nhiên cấp thấp nhất), tấn linh (phù cấp cao
//     nhất của đầu -> đầu kế cùng thuộc tính cùng cấp); Boss mỗi hệ rơi 8 loại.
// Bản Node (ghi trong báo cáo): thao tác trên phi phong ĐANG MẶC (thay khung đặt đồ của thợ rèn); Tinh Thần Thạch và Thiên Cang Phù nằm trong "Kho phi
// phong" (h.ace.p5.pp — Node chỉ có 1 mã Tinh Thần Thạch chung, không có 34 mã riêng và không có mã phù); phù rơi thẳng vào kho (thay túi phù /
// rương Thủy tặc); Hóa Linh Châu, Tinh Hỏa Than… đổi bằng Xu (cau-hinh.json p5.phiPhong.gia); bỏ điều kiện "số ngày mở máy chủ".
// Vật phẩm THẬT (12/12 tối, p5-items.json, hình XOYO): 34 Tinh Thần Thạch p5:ss:<1–34> (tên JX9 starstone.txt, hình XOYO theo hành), Hóa Linh
// Châu p5:pp:5017, Thiên Cang Phù Bao p5:pp:5020–5039 (Thanh / Thương / Huyền / Tử × Kim…Thổ) + 5047 (Thanh, hệ ngẫu nhiên). Đá nằm trong
// hành trang (T.da chỉ còn là kho tạm: số ảo bản trước / khi hành trang đầy). Phù rơi ra là Phù Bao, mở ra phù vào kho (XOYO: phù không phải
// vật phẩm hành trang, nằm trong túi phù); phù đầu Chu không có bao -> vào thẳng kho. Hóa linh dùng Hóa Linh Châu, không có thì trả Xu.
// Thuộc tính đá + phù cộng qua p5.js nguonCs("phiPhong") -> h.ace.xb; dòng mô tả ghi lên món (Q(it).txt) cho khung xem đồ.
// Trạng thái trên món phi phong: Q(it).sao (0–10), Q(it).lo ([{ sao, da }] — da = mã đá 1–34 | 0), Q(it).phu ([{ a, dau, lv }]), Q(it).cp (chúc phúc), Q(it).dp2 (lúc đột phá lần 2)
// Thao tác: /api/viem-de { hd: "pp", viec } — dòng "Phi Phong" ở bảng nhiệm vụ; vật phẩm (Nguyên Thạch, Khoáng, Mảnh) dùng { loai: "p5", hd: "pp" }.
"use strict";
const fs = require("fs");
const path = require("path");
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");
const HQ = () => require("./hoi-quan.js");
const V = require("./p5-vat.js");
const KDA = (id) => `p5:ss:${id}`, HOA_LINH = "p5:pp:5017", HE_THU = ["kim", "moc", "thuy", "hoa", "tho"]; // thứ tự Phù Bao XOYO 金木水火土
const daCo = (h, T, id) => V.co(h, KDA(id), T.da, id);
const daDs = (h, T) => D.da.map((s) => [s, daCo(h, T, s.id)]).filter(([s, n]) => s && n > 0);

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, Y, soVn } = M;
const dong = ["Đóng", null];
const D = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "assets/data/phi-phong-p5.json"), "utf8"));
const TANG = new Map(D.tang.map((t) => [t.k, t]));
const HK = D.huyenKim.ds;
const TINH_NGOC = "ace:ms:4546", THIEN_TN = "ace:ms:4547", MANH_TTN = "ace:ms:4548", BACH_LUYEN = "ace:ms:4549", NGUYEN_THACH = "ace:ms:4550",
  HOA_THAN = "ace:ms:4551", KHOANG = "ace:ms:4552", DAI_TN = "ace:ms:4832", RUONG_DA = "ace:ms:30028";
const GOC = {
  tienSao: 1000000, tienDotPha: 1000000, tienVoCuc: 100000000, canVoCuc: 100,
  chucPhuc: { "ace:ge:1079": 7, "ace:ge:1080": 10, "ace:ge:1081": 13, "ace:ge:1082": 20 }, // điểm chúc phúc đầy (JX9 GetMaxEquipWishValue nằm trong engine — số tự đặt ≈ 100 / tỉ lệ)
  gia: { "p5:pp:5017": 10, [HOA_THAN]: 2, [MANH_TTN]: 5, [THIEN_TN]: 50, [BACH_LUYEN]: 20, [KHOANG]: 20, [DAI_TN]: 2, "ace:ge:1079": 100, hoaLinh: 10 }, // Xu
  nangDong: [[20, 20], [50, 50]], // XOYO: năng động 20 / 50 -> cùng số Tinh Ngọc
  phuRoi: { pld: 30, btg: 30, btgKetLieu: 100, dauTiLe: [50, 30, 15, 4, 1] }, // % rơi phù; tỉ lệ đầu Thanh…Chu
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(tron(GOC, (N.CFG.p5 && N.CFG.p5.phiPhong) || {}), N.CFG.phiPhong || {}); // F10 → Cấu hình → phiPhong (đọc lúc dùng); p5.phiPhong cũ vẫn nhận
const HE_TEN = { kim: "Kim", moc: "Mộc", thuy: "Thủy", hoa: "Hỏa", tho: "Thổ" };
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const chonW = (ws) => { const t = ws.reduce((a, b) => a + b, 0); let r = Math.random() * t; for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r < 0) return i; } return ws.length - 1; };

function tt(h) {
  const S = P5.p5(h);
  const T = (S.pp = S.pp && typeof S.pp === "object" ? S.pp : {});
  T.da = T.da && typeof T.da === "object" ? T.da : {}; // { mã đá: số }
  T.phu = T.phu && typeof T.phu === "object" ? T.phu : {}; // { "a:dau:lv": số }
  return T;
}
const dem = (h, k) => HQ().demVat(h, k);
const tru = (h, k, n) => HQ().truVat(h, k, n);
function cho(h, k, n) { const r = HQ().phatItem(h, k, n); if (!r.ok) loi(r.msg || "Hành trang không đủ chỗ trống!"); }
const tenMon = (k) => String((N.BY.get(k) || {}).n || k).trim();
const fmt = (s, v) => s.replace("%d", v).replace("%%", "%");

// ---------- phi phong đang mặc ----------
const pp = (h) => (h.equip && h.equip.Mantle) || null;
// trạng thái trên món: it.p5.pp = { sao, lo, phu, cp, dp2, txt } (do.js chuan giữ it.p5)
const Q = (it) => { it.p5 = it.p5 && typeof it.p5 === "object" ? it.p5 : {}; it.p5.pp = it.p5.pp && typeof it.p5.pp === "object" ? it.p5.pp : {}; return it.p5.pp; };
const tang = (it) => (it ? TANG.get(it.k) || null : null);
const laHk = (it) => !!it && HK.includes(it.k);
// số lỗ + sao của từng lỗ: cấp t có t lỗ (Vô Cực / Tuyệt Đỉnh 6): lỗ trước 10 sao, lỗ cuối = sao hiện tại; Huyền Kim Vô Cực: số lần đột phá lần 2, đều 10 sao
function chuanLo(it) {
  const T = tang(it);
  const n = T ? T.lo : laHk(it) ? Math.max(HK.indexOf(it.k), Array.isArray(Q(it).lo) ? Q(it).lo.length : 0) : 0;
  const lo = Array.isArray(Q(it).lo) ? Q(it).lo.slice(0, n) : [];
  while (lo.length < n) lo.push({ sao: 10, da: 0 });
  lo.forEach((x, i) => { x.sao = T && i === n - 1 ? Q(it).sao | 0 : 10; x.da = x.da | 0; });
  Q(it).lo = lo;
  Q(it).phu = (Array.isArray(Q(it).phu) ? Q(it).phu : []).slice(0, n);
  return lo;
}
const giaTri = (arr, lv) => (lv > 0 ? arr[Math.min(arr.length, lv) - 1] | 0 : 0);
const tenPhu = (p) => { const f = D.phu[p.a], d = D.dau[p.dau]; return `${d.ten} - ${f.dam}${f.duoi ? ` (${f.duoi})` : ""}`; };
const dongPhu = (p) => { const f = D.phu[p.a]; return `${tenPhu(p)} cấp ${p.lv}: ${fmt(f.nhan, giaTri(f.v, p.lv))}`; };
// dòng mô tả trên món (itemtip.js)
function ghiTxt(it) {
  if (!it) return;
  const lo = chuanLo(it), T = tang(it), out = [];
  if (T) out.push(`Phi phong ${T.ten}: ${Q(it).sao | 0}/10 sao${Q(it).cp ? ` — chúc phúc ${Q(it).cp}` : ""}`);
  lo.forEach((x, i) => { const s = D.da[x.da - 1]; out.push(`Lỗ ${i + 1} (${x.sao} sao): ${s ? `${s.ten} — ${fmt(s.nhan, giaTri(s.v, x.sao))}` : "trống"}`); });
  for (const p of Q(it).phu) out.push(`Thiên Cang Phù: ${dongPhu(p)}`);
  Q(it).txt = out;
}
// chỉ số: đá theo sao của lỗ + phù theo cấp (phi phong đang mặc)
P5.nguonCs("phiPhong", (h) => {
  const it = pp(h); if (!it || (!tang(it) && !laHk(it))) return [];
  const lo = chuanLo(it), r = [];
  for (const x of lo) { const s = D.da[x.da - 1]; if (s) r.push([s.k, giaTri(s.v, x.sao)]); }
  for (const p of Q(it).phu) { const f = D.phu[p.a]; if (f) r.push([f.k, giaTri(f.v, p.lv)]); }
  return r;
});

// ---------- nguồn nguyên liệu (sự kiện phần 5) ----------
const ngay = () => N.ngayVN(Date.now());
function choNt(h, n, nguon, tin) { try { cho(h, NGUYEN_THACH, n); tin.push(`${nguon}: nhận được ${n} Tinh Ngọc Nguyên Thạch.`); } catch { tin.push(`${nguon}: hành trang đầy, mất ${n} Tinh Ngọc Nguyên Thạch.`); } }
function roiPhu(h, he, nguon, tin) {
  const heK = typeof he === "number" ? (HE_THU[he] || null) : he;
  const c = C(), ds = D.phu.map((f, i) => [f, i]).filter(([f]) => !heK || f.he === heK), [, a] = ds[rnd(0, ds.length - 1)];
  const dau = chonW(c.phuRoi.dauTiLe), lv = D.dau[dau].lo, T = tt(h), key = `${a}:${dau}:${lv}`;
  if (dau <= 3) { // rơi Thiên Cang Phù Bao (vật phẩm) đúng đầu + hành; không rõ hành và đầu Thanh -> bao Thanh hệ ngẫu nhiên 5047
    const e = HE_THU.indexOf(heK || D.phu[a].he), bk = !heK && dau === 0 ? "p5:pp:5047" : `p5:pp:${5020 + dau * 5 + e}`;
    try { V.them(h, bk, 1); tin.push(`${nguon}: nhận được ${V.ten(bk)}.`); return; } catch {}
  }
  T.phu[key] = (T.phu[key] | 0) + 1;
  tin.push(`${nguon}: nhận được Thiên Cang Phù ${dongPhu({ a, dau, lv })} (vào Kho phi phong).`);
}
P5.dangKy("phiPhong", (h, loai, d) => {
  const tin = [], c = C(), T = tt(h);
  if (loai === "vd" && d.xong) choNt(h, 2, "Viêm Đế Bảo Tàng", tin);
  if (loai === "pld") {
    for (let i = 0; i < (d.dl | 0); i++) choNt(h, Math.random() < 0.6 ? 1 : 2, "Đầu lĩnh Thủy tặc", tin);
    if (Math.random() * 100 < c.phuRoi.pld) roiPhu(h, null, "Tài bảo Thủy tặc", tin);
  }
  if (loai === "st" && !h._mk && Math.random() < 0.1) choNt(h, 1, "Boss Sát thủ", tin);
  if (loai === "va" && d.xong) choNt(h, 2, "Vượt Ải", tin);
  if (loai === "btg") {
    if (d.ketLieu) choNt(h, 10, "Boss Hoàng Kim", tin);
    if (Math.random() * 100 < (d.ketLieu ? c.phuRoi.btgKetLieu : c.phuRoi.btg)) roiPhu(h, d.he != null ? d.he : null, "Boss Hoàng Kim", tin);
  }
  if (loai === "hdn" && d.nd != null) {
    if (T.ndNgay !== ngay()) { T.ndNgay = ngay(); T.ndMoc = 0; }
    c.nangDong.forEach(([moc, n], i) => {
      if ((d.nd | 0) >= moc && !(T.ndMoc & (1 << i))) { try { cho(h, TINH_NGOC, n); T.ndMoc |= 1 << i; tin.push(`Năng động đạt ${moc}: nhận được ${n} Tinh Ngọc.`); } catch {} }
    });
  }
  return tin;
});

// ---------- hội thoại ----------
function moTa(h) {
  const it = pp(h);
  if (!it) return "Đại hiệp chưa mặc phi phong.";
  if (!tang(it) && !laHk(it)) return `${tenMon(it.k)} không thể tăng sao (chỉ Tuyệt Thế, Phá Quân, Ngạo Tuyết, Kình Lôi, Ngự Phong, Vô Cực, Tuyệt Đỉnh Vô Cực và Huyền Kim Vô Cực).`;
  ghiTxt(it);
  return [Y(tenMon(it.k)), ...Q(it).txt].join("<enter>");
}
function mo(h) {
  const it = pp(h), T = tang(it), opts = [];
  if (T) {
    if ((Q(it).sao | 0) < 10) opts.push(["Tăng sao", "saoHoi"]);
    else if (T.dp && T.dp.loai === "thuong") opts.push(["Đột phá thường (Thiên Tinh Ngọc)", "dpHoi"]);
    else if (T.dp && T.dp.loai === "caoCap") opts.push([`Đột phá cao cấp lên ${TANG.get(T.dp.ra) ? TANG.get(T.dp.ra).ten : tenMon(T.dp.ra)} (Bách Luyện Thành Cương)`, "vcHoi"]);
  }
  if (laHk(it) && HK.indexOf(it.k) < HK.length - 1) opts.push(["Đột phá lần 2 Huyền Kim Vô Cực", "dp2Hoi"]);
  if (T || laHk(it)) opts.push(["Khảm Tinh Thần Thạch", "khamDs"], ["Thiên Cang Phù", "phu"]);
  opts.push(["Kho phi phong", "kho"], ["Đổi nguyên liệu (Xu)", "mua"], ["Giới thiệu", "gt"], dong);
  return say(moTa(h), opts);
}
const GT = ["Phi phong Hoàng Kim 5 cấp: Tuyệt Thế, Phá Quân, Ngạo Tuyết, Kình Lôi, Ngự Phong. Mỗi cấp tăng tới 10 sao bằng Tinh Ngọc (mỗi viên thêm tỉ lệ, 100 vạn mỗi lần), thất bại không rớt sao. Tăng sao xong phi phong khóa vĩnh viễn.",
  "10 sao: đột phá bằng 1 Thiên Tinh Ngọc lên cấp sau 0 sao (không khóa); thất bại +1 chúc phúc, đầy chúc phúc thì lần sau chắc chắn thành công. Ngự Phong 10 sao + 100 Bách Luyện Thành Cương lên Vô Cực; Vô Cực 10 sao lên Tuyệt Đỉnh Vô Cực.",
  "Cấp 1–5 có 1–5 lỗ (Vô Cực 6): lỗ trước 10 sao, lỗ cuối theo sao hiện tại. Khảm Tinh Thần Thạch thì có thuộc tính theo sao của lỗ; khảm rồi không tháo, khảm đè được, không trùng loại.",
  "Thiên Cang Phù: chú linh lên phi phong (số phù = số lỗ, không trùng thuộc tính), hóa linh để tháo, thăng linh 2→1 cấp cao hơn, hoán linh 5 phù cùng đầu → 1 phù ngẫu nhiên, tấn linh lên đầu sau. Phù rơi ở Boss Hoàng Kim (theo hệ boss) và tài bảo Thủy tặc Phong Lăng Độ.",
  "Tinh Ngọc Nguyên Thạch (Viêm Đế, đầu lĩnh Thủy tặc, Boss Sát thủ, Vượt Ải, Boss Hoàng Kim) + Tinh Hỏa Than mở ra Tinh Ngọc / Mảnh Thiên Tinh Ngọc / Tinh Thần Khoáng. Năng động 20 / 50 mỗi ngày nhận 20 / 50 Tinh Ngọc."];

function canPp(h, ham) { const it = pp(h); if (!it || !ham(it)) loi("Hãy mặc phi phong phù hợp trước"); chuanLo(it); return it; }
function saoHoi(h) {
  const it = canPp(h, tang), T = tang(it);
  if ((Q(it).sao | 0) >= 10) return say("Tăng sao Phi Phong này đã đầy, không thể đột phá tăng cấp.", [["Trở lại", "mo"], dong]);
  const r = T.r[Q(it).sao | 0], co = dem(h, T.cost), du = Math.ceil(100 / r - 1e-9);
  const ds = [...new Set([1, 5, 10, 20, 50, Math.min(co, du)].filter((n) => n > 0 && n <= co))].sort((a, b) => a - b);
  if (!ds.length) return say(`Hãy bỏ vào một lượng nguyên liệu tăng sao nhất định: ${Y(tenMon(T.cost))} (đang có 0).`, [["Trở lại", "mo"], dong]);
  return say(`${tenMon(it.k)} ${Q(it).sao | 0} sao → ${(Q(it).sao | 0) + 1} sao. Mỗi ${tenMon(T.cost)} thêm ${Y((r).toFixed(2) + "%")} (đang có ${co}, ${du} viên = 100%). Bạc tiêu hao: ${soVn(C().tienSao)} lượng. Phi phong sau khi tăng sao sẽ khóa cùng nhân vật.`,
    [...ds.map((n) => [`Dùng ${n} viên — ${Math.min(100, n * r).toFixed(2)}%`, "sao", n]), ["Trở lại", "mo"], dong]);
}
function sao(h, n) {
  const it = canPp(h, tang), T = tang(it), c = C();
  n = Math.max(1, n | 0);
  if ((Q(it).sao | 0) >= 10) loi("Tăng sao Phi Phong này đã đầy");
  if (dem(h, T.cost) < n) loi(`Không đủ ${n} ${tenMon(T.cost)}`);
  if ((h.gold || 0) < c.tienSao) loi(`Hiện vàng không đủ, cần ít nhất ${c.tienSao / 10000}W lượng mới có thể hoàn thành.`);
  h.gold -= c.tienSao; tru(h, T.cost, n);
  const tl = T.r[Q(it).sao | 0] * n;
  let tin;
  if (Math.random() * 100 < tl) { Q(it).sao = (Q(it).sao | 0) + 1; it.kbh = 2; /* khóa vĩnh viễn (SetItemBindState -2) */ tin = `Tăng sao Phi Phong thành công, nhận được 1 cái ${Q(it).sao} Sao ${tenMon(it.k)}`; try { P5.phat(h, "ppSao", { sao: Q(it).sao }); } catch {} }
  else tin = "Tăng sao thất bại.";
  ghiTxt(it); P5.tinhCs(h);
  return { tin: [tin], ...mo(h) };
}
// đột phá: món mới 0 sao không khóa, đá các lỗ cũ giữ nguyên (thành 10 sao), phù giữ
function doiMon(h, it, k) {
  const x = N.BY.get(k); if (!x) loi("Không có phi phong " + k);
  const cu = Q(it), moi = { u: ++h.uN, k, s: it.s, d: Array.isArray(x.magic) ? x.magic.map((m) => (m[5] > 0 ? [m[0], m[1], m[5]] : [m[0], m[1]])) : [], m: x.lv || 1,
    p5: { pp: { sao: 0, lo: (cu.lo || []).map((l) => ({ sao: 10, da: l.da | 0 })), phu: cu.phu || [] } } };
  h.equip.Mantle = moi; chuanLo(moi); ghiTxt(moi); P5.tinhCs(h);
  try { h.looks = DO.kieuDang ? DO.kieuDang(h) : h.looks; } catch {}
  return moi;
}
function dpHoi(h) {
  const it = canPp(h, tang), T = tang(it), c = C(), max = c.chucPhuc[it.k] || 10, tl = (Q(it).cp | 0) >= max ? 100 : T.dp.r;
  if ((Q(it).sao | 0) < 10) return say("Chỉ có Phi Phong 10 Sao mới có thể đột phá tăng cấp.", [["Trở lại", "mo"], dong]);
  return say(`Tỉ lệ thành công đột phá lần này: ${Y(tl + "%")}<enter>Điểm chúc phúc đột phá phi phong: ${Q(it).cp | 0}/${max}<enter>Cần 1 Thiên Tinh Ngọc (đang có ${dem(h, THIEN_TN)}), bạc tiêu hao: ${soVn(c.tienDotPha)} lượng.<enter>Đồng ý đột phá thường?`,
    [["Đột phá", "dp"], ["Trở lại", "mo"], dong]);
}
function dp(h) {
  const it = canPp(h, tang), T = tang(it), c = C(), max = c.chucPhuc[it.k] || 10;
  if (!T.dp || T.dp.loai !== "thuong") loi("Phi phong này không thể tiến hành đột phá thường, hãy sử dụng đột phá cao cấp.");
  if ((Q(it).sao | 0) < 10) loi("Chỉ có Phi Phong 10 Sao mới có thể đột phá tăng cấp.");
  if (dem(h, THIEN_TN) < 1) loi("Hãy đặt vào 1 Thiên Tinh Ngọc, hiện đã đặt vào 0 cái.");
  if ((h.gold || 0) < c.tienDotPha) loi(`Hiện vàng không đủ, cần ít nhất ${c.tienDotPha / 10000}W lượng mới có thể hoàn thành.`);
  h.gold -= c.tienDotPha; tru(h, THIEN_TN, 1);
  const tl = (Q(it).cp | 0) >= max ? 100 : T.dp.r;
  if (rnd(1, 100) <= tl) { const m = doiMon(h, it, T.dp.ra); try { P5.phat(h, "ppDp", { tang: TANG.get(m.k).lo }); } catch {} return { tin: [`Chúc mừng phi phong đột phá thành công, nhận được 1 Phi phong 0 sao ${tenMon(m.k)}`], ...mo(h) }; }
  Q(it).cp = (Q(it).cp | 0) + 1; ghiTxt(it);
  return { tin: ["Đột phá thất bại, điểm chúc phúc phi phong tăng 1."], ...mo(h) };
}
function vcHoi(h) {
  const it = canPp(h, tang), T = tang(it), c = C();
  return say(`Tỉ lệ nâng cấp thành công: ${Y("100%")}<enter>Nguyên liệu nâng cấp: Bách Luyện Thành Cương ${dem(h, BACH_LUYEN)}/${c.canVoCuc}<enter>Bạc tiêu hao: ${soVn(c.tienVoCuc)} lượng.<enter>Đồng ý nâng cấp lên ${TANG.get(T.dp.ra) ? TANG.get(T.dp.ra).ten : tenMon(T.dp.ra)}? Tăng cấp xong không thể quay lại.`, [["Nâng cấp", "vc"], ["Trở lại", "mo"], dong]);
}
function vc(h) {
  const it = canPp(h, tang), T = tang(it), c = C();
  if (!T.dp || T.dp.loai !== "caoCap") loi("Chỉ có phi phong 10 sao chỉ định mới có thể đột phá cao cấp.");
  if ((Q(it).sao | 0) < 10) loi("Chỉ có phi phong 10 sao chỉ định mới có thể đột phá cao cấp.");
  if (dem(h, BACH_LUYEN) < c.canVoCuc) loi(`Hãy đặt vào ${c.canVoCuc} Bách Luyện Thành Cương, hiện có ${dem(h, BACH_LUYEN)} cái.`);
  if ((h.gold || 0) < c.tienVoCuc) loi(`Hiện vàng không đủ, cần ít nhất ${c.tienVoCuc / 10000}W lượng mới có thể hoàn thành.`);
  h.gold -= c.tienVoCuc; tru(h, BACH_LUYEN, c.canVoCuc);
  const m = doiMon(h, it, T.dp.ra);
  return { tin: [`Nâng cấp thành công, nhận được ${tenMon(m.k)}.`], ...mo(h) };
}
// đột phá lần 2 Huyền Kim Vô Cực: Bách Luyện (+ Đại Tinh Ngọc) đúng số, 2000 vạn, cách lần trước ≥ 15 ngày
function dp2Hoi(h) {
  const it = canPp(h, laHk), i = HK.indexOf(it.k), H = D.huyenKim, can = H.can[i], co = dem(h, BACH_LUYEN) + dem(h, DAI_TN);
  const con = (Q(it).dp2 || 0) + H.ngay * 86400e3 - Date.now();
  return say(`Đột phá lần 2 Huyền Kim Vô Cực: mở lỗ thứ ${i + 1} (10 sao).<enter>Bách Luyện Thành Cương (Đại Tinh Ngọc cũng tính): ${co}/${can}<enter>Bạc tiêu hao: ${soVn(H.tien)} lượng${con > 0 ? `<enter>${Y(`Còn ${Math.ceil(con / 86400e3)} ngày nữa mới đột phá được`)}` : ""}<enter>Tăng cấp xong không thể quay lại.`, [["Đột phá", "dp2"], ["Trở lại", "mo"], dong]);
}
function dp2(h) {
  const it = canPp(h, laHk), i = HK.indexOf(it.k), H = D.huyenKim;
  if (i >= HK.length - 1) loi("5 lỗ khảm của Phi Phong này đều đã được mở, không thể tiến hành đột phá lần 2 Huyền Kim Vô Cực nữa.");
  if ((Q(it).dp2 || 0) + H.ngay * 86400e3 > Date.now()) loi(`Phi Phong này cách lần đột phá trước không đủ ${H.ngay} ngày, không thể tiến hành đột phá lần 2 Huyền Kim Vô Cực.`);
  const can = H.can[i], a = dem(h, BACH_LUYEN), b = dem(h, DAI_TN);
  if (a + b < can) loi(`Hãy đặt vào ${can} Bách Luyện Thành Cương, hiện đã đặt vào ${a + b} cái.`);
  if ((h.gold || 0) < H.tien) loi(`Hiện vàng không đủ, cần ít nhất ${H.tien / 10000}W lượng mới có thể hoàn thành.`);
  h.gold -= H.tien; const t1 = Math.min(a, can); tru(h, BACH_LUYEN, t1); if (can - t1 > 0) tru(h, DAI_TN, can - t1);
  const m = doiMon(h, it, HK[i + 1]); Q(m).dp2 = Date.now(); ghiTxt(m);
  return { tin: [`Đột phá lần 2 thành công: ${tenMon(m.k)} mở lỗ khảm thứ ${i + 1}.`], ...mo(h) };
}

// ---------- khảm Tinh Thần Thạch ----------
function khamDs(h) {
  const it = canPp(h, (x) => tang(x) || laHk(x)), lo = chuanLo(it);
  if (!lo.length) return say("Phi phong này chưa có lỗ khảm.", [["Trở lại", "mo"], dong]);
  return say("Chọn lỗ khảm:", [...lo.map((x, i) => { const s = D.da[x.da - 1]; return [`Lỗ ${i + 1} (${x.sao} sao): ${s ? s.ten : "trống"}`, "khamLo", i]; }), ["Trở lại", "mo"], dong]);
}
function khamLo(h, i) {
  const T = tt(h), ds = daDs(h, T);
  if (!ds.length) return say("Hành trang chưa có Tinh Thần Thạch (mở Tinh Thần Khoáng để nhận).", [["Trở lại", "khamDs"], dong]);
  const it = pp(h), lo = chuanLo(it), x = lo[i | 0]; if (!x) loi("Lỗ khảm không có");
  return say(`Lỗ ${(i | 0) + 1} (${x.sao} sao). Tinh Thần Thạch sau khi khảm vào sẽ không thể tháo ra, khảm đè thì mất đá cũ. Chọn đá:`,
    [...ds.slice(0, 30).map(([s, n]) => [`${s.ten} (${n}) — ${fmt(s.nhan, giaTri(s.v, x.sao))}`, "kham", `${i | 0}:${s.id}`]), ["Trở lại", "khamDs"], dong]);
}
function kham(h, n) {
  const [i, id] = String(n || "").split(":").map((v) => v | 0), T = tt(h), it = canPp(h, (x) => tang(x) || laHk(x)), lo = chuanLo(it), x = lo[i], s = D.da[id - 1];
  if (!x || !s) loi("Lỗ khảm hoặc đá không đúng");
  if (daCo(h, T, id) < 1) loi(`Không có ${s.ten}`);
  if (lo.some((l, j) => j !== i && l.da === id)) loi("Cùng một phi phong không thể khảm cùng loại Tinh Thần Thạch.");
  V.bot(h, KDA(id), 1, T.da, id);
  x.da = id; ghiTxt(it); P5.tinhCs(h);
  return { tin: [`Khảm ${s.ten} vào lỗ ${i + 1} thành công.`], ...mo(h) };
}

// ---------- Thiên Cang Phù ----------
const tachPhu = (key) => { const [a, dau, lv] = key.split(":").map((v) => v | 0); return { a, dau, lv }; };
function phu(h) {
  const it = pp(h), T = tt(h), opts = [];
  const ds = it && (tang(it) || laHk(it)) ? chuanLo(it) : [];
  const hl = V.co(h, HOA_LINH) > 0 ? `1 ${V.ten(HOA_LINH)}` : `${C().gia.hoaLinh} Xu`;
  if (it) (Q(it).phu || []).forEach((p, i) => opts.push([`Hóa linh: ${tenPhu(p)} cấp ${p.lv} (${hl})`, "hoaLinh", i]));
  if (ds.length && (Q(it).phu || []).length < ds.length) opts.push([`Chú linh (còn ${ds.length - Q(it).phu.length} chỗ)`, "chuLinhDs"]);
  opts.push(["Thăng linh (2 → 1 cấp cao hơn)", "thangDs"], ["Hoán linh (5 cùng đầu → 1 ngẫu nhiên)", "hoanDs"], ["Tấn linh (lên đầu sau)", "tanDs"], ["Trở lại", "mo"], dong);
  const soPhu = Object.values(T.phu).reduce((a, b) => a + b, 0);
  return say(`Thiên Cang Phù trên phi phong: ${it && Q(it).phu && Q(it).phu.length ? Q(it).phu.map(dongPhu).join("; ") : "chưa có"}.<enter>Trong kho: ${soPhu} phù.`, opts);
}
const dsPhu = (T, loc) => Object.entries(T.phu).filter(([, n]) => n > 0).map(([k, n]) => ({ k, n, ...tachPhu(k) })).filter((p) => D.phu[p.a] && D.dau[p.dau] && (!loc || loc(p)))
  .sort((x, y) => y.dau - x.dau || y.lv - x.lv || x.a - y.a);
function chuLinhDs(h) {
  const T = tt(h), it = pp(h), co = new Set((Q(it).phu || []).map((p) => D.phu[p.a].jx));
  const ds = dsPhu(T, (p) => !co.has(D.phu[p.a].jx));
  if (!ds.length) return say("Kho không có Thiên Cang Phù chú linh được (thuộc tính trùng với phù đã chú linh thì không chú linh được).", [["Trở lại", "phu"], dong]);
  return say("Chọn phù để chú linh:", [...ds.slice(0, 30).map((p) => [`${dongPhu(p)} (${p.n})`, "chuLinh", p.k]), ["Trở lại", "phu"], dong]);
}
function chuLinh(h, k) {
  const T = tt(h), it = canPp(h, (x) => tang(x) || laHk(x)), lo = chuanLo(it), p = tachPhu(String(k || ""));
  if (!(T.phu[k] > 0) || !D.phu[p.a]) loi("Kho không có phù này");
  if (Q(it).phu.length >= lo.length) loi("Số Thiên Cang Phù đã bằng số lỗ của phi phong");
  if (Q(it).phu.some((x) => D.phu[x.a].jx === D.phu[p.a].jx)) loi("Thuộc tính cùng loại không thể chú linh lên cùng một phi phong");
  T.phu[k]--; if (!T.phu[k]) delete T.phu[k];
  Q(it).phu.push(p); ghiTxt(it); P5.tinhCs(h);
  return { tin: [`Chú linh thành công: ${dongPhu(p)}.`], ...phu(h) };
}
function hoaLinh(h, i) {
  const T = tt(h), it = canPp(h, (x) => tang(x) || laHk(x)), p = (Q(it).phu || [])[i | 0], xu = C().gia.hoaLinh;
  if (!p) loi("Không có phù này trên phi phong");
  if (V.co(h, HOA_LINH) > 0) V.bot(h, HOA_LINH, 1);
  else { if ((h.xu | 0) < xu) loi(`Cần 1 ${V.ten(HOA_LINH)} hoặc ${xu} Xu`); h.xu -= xu; }
  Q(it).phu.splice(i | 0, 1);
  const k = `${p.a}:${p.dau}:${p.lv}`; T.phu[k] = (T.phu[k] | 0) + 1; ghiTxt(it); P5.tinhCs(h);
  return { tin: [`Hóa linh: ${tenPhu(p)} cấp ${p.lv} trở về kho.`], ...phu(h) };
}
function thangDs(h) {
  const ds = dsPhu(tt(h), (p) => p.n >= 2 && p.lv < D.dau[p.dau].hi);
  if (!ds.length) return say("Cần 2 phù giống hệt (cùng đầu, cùng thuộc tính, cùng cấp, chưa tới cấp tối đa của đầu).", [["Trở lại", "phu"], dong]);
  return say("Chọn phù để thăng linh:", [...ds.slice(0, 30).map((p) => [`${dongPhu(p)} (${p.n}) → cấp ${p.lv + 1}`, "thang", p.k]), ["Trở lại", "phu"], dong]);
}
function thang(h, k) {
  const T = tt(h), p = tachPhu(String(k || ""));
  if ((T.phu[k] | 0) < 2) loi("Cần 2 phù giống hệt");
  if (p.lv >= D.dau[p.dau].hi) loi("Phù đã tới cấp tối đa của đầu phù — hãy tấn linh");
  T.phu[k] -= 2; if (!T.phu[k]) delete T.phu[k];
  const k2 = `${p.a}:${p.dau}:${p.lv + 1}`; T.phu[k2] = (T.phu[k2] | 0) + 1;
  return { tin: [`Thăng linh thành công: ${dongPhu({ ...p, lv: p.lv + 1 })}.`], ...phu(h) };
}
function hoanDs(h) {
  const T = tt(h), ds = D.dau.map((d, i) => [d, i, dsPhu(T, (p) => p.dau === i).reduce((a, p) => a + p.n, 0)]).filter(([, , n]) => n >= 5);
  if (!ds.length) return say("Cần 5 phù cùng đầu.", [["Trở lại", "phu"], dong]);
  return say("Hoán linh: 5 phù cùng đầu (thấp cấp dùng trước) → 1 phù cùng đầu, thuộc tính ngẫu nhiên, cấp thấp nhất của đầu. Chọn đầu phù:", [...ds.map(([d, i, n]) => [`Đầu ${d.ten} (${n} phù)`, "hoan", i]), ["Trở lại", "phu"], dong]);
}
function hoan(h, i) {
  const T = tt(h), dau = i | 0, d = D.dau[dau]; if (!d) loi("Đầu phù không có");
  const ds = dsPhu(T, (p) => p.dau === dau).sort((x, y) => x.lv - y.lv);
  if (ds.reduce((a, p) => a + p.n, 0) < 5) loi("Cần 5 phù cùng đầu");
  let can = 5; for (const p of ds) { const t = Math.min(can, p.n); T.phu[p.k] -= t; if (!T.phu[p.k]) delete T.phu[p.k]; can -= t; if (!can) break; }
  const a = rnd(0, D.phu.length - 1), k = `${a}:${dau}:${d.lo}`; T.phu[k] = (T.phu[k] | 0) + 1;
  return { tin: [`Hoán linh nhận được: ${dongPhu({ a, dau, lv: d.lo })}.`], ...phu(h) };
}
function tanDs(h) {
  const ds = dsPhu(tt(h), (p) => p.lv >= D.dau[p.dau].hi && p.dau < D.dau.length - 1);
  if (!ds.length) return say("Cần phù đạt cấp tối đa của đầu phù (đầu Chu là cao nhất).", [["Trở lại", "phu"], dong]);
  return say("Chọn phù để tấn linh:", [...ds.slice(0, 30).map((p) => [`${dongPhu(p)} → đầu ${D.dau[p.dau + 1].ten}`, "tan", p.k]), ["Trở lại", "phu"], dong]);
}
function tan(h, k) {
  const T = tt(h), p = tachPhu(String(k || ""));
  if (!(T.phu[k] > 0)) loi("Kho không có phù này");
  if (p.lv < D.dau[p.dau].hi || p.dau >= D.dau.length - 1) loi("Phù chưa tới cấp tối đa của đầu phù");
  T.phu[k]--; if (!T.phu[k]) delete T.phu[k];
  const k2 = `${p.a}:${p.dau + 1}:${p.lv}`; T.phu[k2] = (T.phu[k2] | 0) + 1; // desc.ini: tấn linh giữ thuộc tính, giữ cấp
  return { tin: [`Tấn linh thành công: ${dongPhu({ ...p, dau: p.dau + 1 })}.`], ...phu(h) };
}

// ---------- kho / vật phẩm / đổi Xu ----------
function kho(h) {
  const T = tt(h), da = daDs(h, T).map(([s, n]) => `${s.ten} × ${n}`);
  const ph = dsPhu(T).map((p) => `${dongPhu(p)} × ${p.n}`);
  return say(`${Y("Tinh Thần Thạch")}: ${da.length ? da.join(", ") : "không có"}<enter>${Y("Thiên Cang Phù")}: ${ph.length ? ph.slice(0, 25).join("; ") : "không có"}`, [["Trở lại", "mo"], dong]);
}
function mua(h, i) {
  const g = Object.entries(C().gia).filter(([k]) => N.BY.get(k));
  if (i == null) return say(`Đổi bằng Xu (đang có ${Y(h.xu | 0)} Xu):`, [...g.map(([k, xu], j) => [`${tenMon(k)} — ${xu} Xu`, "mua", j]), ["Trở lại", "mo"], dong]);
  const [k, xu] = g[i | 0] || []; if (!k) loi("Vật phẩm không rõ");
  if ((h.xu | 0) < xu) loi(`Cần ${xu} Xu`);
  cho(h, k, 1); h.xu -= xu;
  return { tin: [`Đổi ${xu} Xu lấy 1 ${tenMon(k)}.`], ...mua(h) };
}
// dùng vật phẩm (itemdb.js P5_MON — dung { loai: "p5", hd: "pp", viec })
function moNguyenThach(h) {
  if (dem(h, NGUYEN_THACH) < 1) loi("Không có Tinh Ngọc Nguyên Thạch");
  if (dem(h, HOA_THAN) < 1) loi("Không có Tinh Hỏa Than, không thể mở Tinh Ngọc Nguyên Thạch.");
  const L = D.nguyenThach, [k, n] = L[chonW(L.map((x) => x[2]))];
  cho(h, k, n); tru(h, NGUYEN_THACH, 1); tru(h, HOA_THAN, 1);
  return { tin: [`[Mở Tinh Ngọc Nguyên Thạch] nhận được ${n} ${tenMon(k)}.`] };
}
function moKhoang(h) {
  if (dem(h, KHOANG) < 1) loi("Không có Tinh Thần Khoáng");
  const s = D.da[chonW(D.da.map((x) => x.w))], T = tt(h);
  tru(h, KHOANG, 1); const v = V.them(h, KDA(s.id), 1, T.da, s.id);
  return { tin: [`[Mở Tinh Thần Khoáng] nhận được ${s.ten}${v ? "" : " (hành trang đầy — vào Kho phi phong)"}.`] };
}
function ghepManh(h) {
  if (dem(h, MANH_TTN) < 10) loi("Mảnh Thiên Tinh Ngọc không đủ, không thể ghép.");
  cho(h, THIEN_TN, 1); tru(h, MANH_TTN, 10);
  return { tin: ["Dùng 10 Mảnh Thiên Tinh Ngọc ghép Thiên Tinh Ngọc."] };
}
function ruongDa(h, id) {
  if (dem(h, RUONG_DA) < 1) loi("Không có Rương Tinh Thần Thạch");
  if (id == null) return say("Chọn Tinh Thần Thạch muốn nhận:", [...D.da.slice(0, 34).map((s) => [s.ten, "ruongDa", s.id]), dong]);
  const s = D.da[(id | 0) - 1]; if (!s) loi("Đá không có");
  const T = tt(h); tru(h, RUONG_DA, 1); const v = V.them(h, KDA(s.id), 1, T.da, s.id);
  return { tin: [`Nhận được ${s.ten}${v ? "" : " (hành trang đầy — vào Kho phi phong)"}.`] };
}
// mở Thiên Cang Phù Bao: n = "đầu:hành" (hành -1 = ngẫu nhiên) -> 1 phù cấp thấp nhất của đầu vào kho phù
function moBao(h, n) {
  const [d, e] = String(n || "").split(":").map((v) => +v), bk = e < 0 ? "p5:pp:5047" : `p5:pp:${5020 + d * 5 + e}`;
  if (!(d >= 0 && d <= 3) || !(e >= -1 && e <= 4) || (e < 0 && d !== 0)) loi("Phù Bao không rõ");
  V.bot(h, bk, 1);
  const ds = D.phu.map((f, i) => [f, i]).filter(([f]) => e < 0 || f.he === HE_THU[e]), [, a] = ds[rnd(0, ds.length - 1)], lv = D.dau[d].lo, T = tt(h), key = `${a}:${d}:${lv}`;
  T.phu[key] = (T.phu[key] | 0) + 1;
  return { tin: [`[Mở ${V.ten(bk)}] nhận được Thiên Cang Phù ${dongPhu({ a, dau: d, lv })} (vào Kho phi phong).`] };
}

function uiData(h) {
  const it = pp(h), T = tt(h), c = C();
  let itOut = null, saoInfo = null, dpInfo = null;
  if (it) {
    const Tg = tang(it), hk = laHk(it), hopLe = !!(Tg || hk);
    const lo = hopLe ? chuanLo(it) : [];
    if (hopLe) ghiTxt(it);
    const q = Q(it), sao = q.sao | 0, maxCp = c.chucPhuc[it.k] || 10;
    itOut = {
      k: it.k, ten: tenMon(it.k), hopLe, laTang: !!Tg, laHk: hk,
      tangTen: Tg ? Tg.ten : hk ? "Huyền Kim Vô Cực" : "",
      sao, cp: q.cp | 0, maxCp, txt: q.txt || [],
      lo: lo.map((x, i) => {
        const s = D.da[x.da - 1];
        return { i, sao: x.sao, da: x.da | 0, daTen: s ? s.ten : "", daDong: s ? fmt(s.nhan, giaTri(s.v, x.sao)) : "", daK: s ? KDA(s.id) : "" };
      }),
      phu: (q.phu || []).map((p, i) => ({
        i, a: p.a, dau: p.dau, lv: p.lv,
        ten: tenPhu(p), dong: dongPhu(p), jx: D.phu[p.a] ? D.phu[p.a].jx : 0,
      })),
    };
    if (Tg && sao < 10) {
      const r = Tg.r[sao], nextSao = sao + 1;
      const nextTxt = [`Phi phong ${Tg.ten}: ${nextSao}/10 sao`];
      lo.forEach((x, i) => {
        const ns = i === lo.length - 1 ? nextSao : x.sao;
        const s = D.da[x.da - 1];
        nextTxt.push(`Lỗ ${i + 1} (${ns} sao): ${s ? `${s.ten} — ${fmt(s.nhan, giaTri(s.v, ns))}` : "trống"}`);
      });
      for (const p of q.phu || []) nextTxt.push(`Thiên Cang Phù: ${dongPhu(p)}`);
      saoInfo = { r, costK: Tg.cost, costTen: tenMon(Tg.cost), costCo: dem(h, Tg.cost), tienSao: c.tienSao, du100: Math.ceil(100 / r - 1e-9), nextTxt };
    } else if (Tg && sao >= 10 && Tg.dp) {
      const thuong = Tg.dp.loai === "thuong", raK = Tg.dp.ra;
      dpInfo = thuong
        ? { loai: "thuong", raK, raTen: tenMon(raK), tl: (q.cp | 0) >= maxCp ? 100 : Tg.dp.r, cp: q.cp | 0, maxCp, costK: THIEN_TN, costTen: tenMon(THIEN_TN), costCan: 1, costCo: dem(h, THIEN_TN), tien: c.tienDotPha }
        : { loai: "caoCap", raK, raTen: tenMon(raK), tl: 100, cp: 0, maxCp: 0, costK: BACH_LUYEN, costTen: tenMon(BACH_LUYEN), costCan: c.canVoCuc, costCo: dem(h, BACH_LUYEN), tien: c.tienVoCuc };
    } else if (hk && HK.indexOf(it.k) < HK.length - 1) {
      const idx = HK.indexOf(it.k), H = D.huyenKim, con = (q.dp2 || 0) + H.ngay * 86400e3 - Date.now();
      dpInfo = {
        loai: "dp2", loMoi: idx + 1, raK: HK[idx + 1], raTen: tenMon(HK[idx + 1]),
        costK: BACH_LUYEN, costTen: "Bách Luyện / Đại Tinh Ngọc", costCan: H.can[idx],
        costCo: dem(h, BACH_LUYEN) + dem(h, DAI_TN), tien: H.tien, conNgay: con > 0 ? Math.ceil(con / 86400e3) : 0,
      };
    }
  }
  return {
    it: itOut, saoInfo, dpInfo,
    daKho: daDs(h, T).map(([s, n]) => ({ id: s.id, k: KDA(s.id), ten: s.ten, n, nhan: s.nhan, v: s.v })),
    phuKho: dsPhu(T).map((p) => ({
      k: p.k, n: p.n, a: p.a, dau: p.dau, lv: p.lv, ten: tenPhu(p), dong: dongPhu(p),
      he: D.phu[p.a].he, jx: D.phu[p.a].jx,
      canThang: p.n >= 2 && p.lv < D.dau[p.dau].hi,
      canTan: p.lv >= D.dau[p.dau].hi && p.dau < D.dau.length - 1,
      nextDauTen: D.dau[p.dau + 1] ? D.dau[p.dau + 1].ten : "",
    })),
    dauList: D.dau.map((d, i) => ({ i, ten: d.ten, lo: d.lo, hi: d.hi, tong: dsPhu(T, (p) => p.dau === i).reduce((a, p) => a + p.n, 0) })),
    gold: Math.floor(+h.gold || 0), xu: h.xu | 0,
    hoaLinhK: HOA_LINH, hoaLinhCo: V.co(h, HOA_LINH), hoaLinhXu: c.gia.hoaLinh,
    shop: Object.entries(c.gia).filter(([k]) => N.BY.get(k)).map(([k, xu], i) => ({ i, k, ten: tenMon(k), xu })),
  };
}
const moUi = (h) => ({ moUi: "pp", pp: uiData(h) });

const K = {
  ten: "pp", tde: "Phi Phong", dang: () => null,
  lam(h, b) {
    if (b.ui) {
      const r = b.viec === "mo" ? {} : K._lam(h, b);
      return { ...(r && r.msg ? { msg: r.msg } : {}), ...(r && r.tin ? { tin: r.tin } : {}), pp: uiData(h) };
    }
    if (b.viec === "mo") return moUi(h);
    return K._lam(h, b);
  },
  _lam(h, b) {
    switch (b.viec) {
      case "thoai": return mo(h);
      case "gt": return { talk: GT };
      case "saoHoi": return saoHoi(h);
      case "sao": return sao(h, b.n);
      case "dpHoi": return dpHoi(h);
      case "dp": return dp(h);
      case "vcHoi": return vcHoi(h);
      case "vc": return vc(h);
      case "dp2Hoi": return dp2Hoi(h);
      case "dp2": return dp2(h);
      case "khamDs": return khamDs(h);
      case "khamLo": return khamLo(h, b.n);
      case "kham": return kham(h, b.n);
      case "phu": return phu(h);
      case "chuLinhDs": return chuLinhDs(h);
      case "chuLinh": return chuLinh(h, b.n);
      case "hoaLinh": return hoaLinh(h, b.n);
      case "thangDs": return thangDs(h);
      case "thang": return thang(h, b.n);
      case "hoanDs": return hoanDs(h);
      case "hoan": return hoan(h, b.n);
      case "tanDs": return tanDs(h);
      case "tan": return tan(h, b.n);
      case "kho": return kho(h);
      case "mua": return mua(h, b.n);
      case "nguyenThach": return moNguyenThach(h);
      case "khoang": return moKhoang(h);
      case "manh": return ghepManh(h);
      case "ruongDa": return ruongDa(h, b.n);
      case "moBao": return moBao(h, b.n);
      default: loi("Việc không rõ");
    }
  },
};
M.dangKy(K);
module.exports = { K, tt, ghiTxt, chuanLo, D, C };
