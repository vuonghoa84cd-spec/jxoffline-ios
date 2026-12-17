// Mộc Nhân Hạng (木人巷 — XOYO; anh Khoai 11/12/2026: "đồng ý làm 10 thứ bạn đề xuất" — mục 6). XOYO chỉ có script client, luật lấy từ
// Ui/uiactivityguide/functioninfo.ini [木人巷] + activitydetail.ini [木人巷]:
//   - Cấp 120 trở lên báo danh ở Hoàng Thành Ty Đề Điểm Quan (XOYO ở Lâm An; bản mình ở Biện Kinh). Trong hạng không đi được, dùng nỏ pháo
//     bắn quái chạy vòng quanh. Mở cả ngày, mỗi người mỗi ngày tu luyện tối đa 2 giờ.
//   - Mỗi ngày vào được 200 điểm cơ bản (để mua nỏ pháo, qua ngày xóa). Bắn ngã quái được điểm thưởng (đổi thưởng, hoặc mua nỏ pháo).
//   - Nỏ pháo 7 cấp: cấp càng cao càng mạnh, tốn càng nhiều điểm; nỏ càng mạnh thì xác suất bắn ngã càng cao. Quái càng nhiều điểm càng khó ngã.
//   - Mỗi khi đủ một mức điểm thưởng được tặng 1 nỏ miễn phí uy lực cực lớn.
//   - Mỗi ngày lĩnh kinh nghiệm Mộc Nhân Hạng (tích theo thời gian ở trong hạng) được 10 điểm năng động.
// Bản mình: không có bản đồ riêng — "hạng" là khung trò chơi (src/game/hdxoyo.js), máy chủ giữ quái trên sân, tung xác suất, điểm, thời gian.
// Hội thoại / thao tác qua /api/viem-de { hd: "mnh" } (viem-de.js MAY.dangKy — không có phòng).
"use strict";
const DO = require("./do.js");
const VDE = require("./viem-de.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, dong, R, Y, soVn } = M;

// quái: [tên, chịu (kháng), điểm, tỉ lệ xuất hiện, bộ lọc màu hình, tỉ lệ hình]; nỏ: [tên, uy lực, giá]
// Xác suất ngã = uy lực / (uy lực + chịu). Nỏ đúng cấp quái: ~50 %, điểm ≈ 2,2 × giá -> bắn đúng cấp có lời chút ít, bắn lệch thì lỗ.
const GOC = {
  capVao: 120, phutNgay: 120, diemGoc: 200, soQuai: 12, hoiQuai: [4, 9], cho: 1.1, mienMoi: 300,
  quai: [
    ["Mộc nhân", 1, 2, 30, "", 1], ["Trúc nhân", 3, 7, 22, "hue-rotate(70deg) saturate(1.6)", 1], ["Đồng nhân", 8, 18, 16, "sepia(1) hue-rotate(-25deg) saturate(2.2)", 1.05],
    ["Thiết nhân", 20, 44, 12, "grayscale(1) brightness(.75) contrast(1.3)", 1.1], ["Ngân nhân", 50, 110, 9, "grayscale(1) brightness(1.6)", 1.15],
    ["Kim nhân", 120, 265, 7, "sepia(1) saturate(4) brightness(1.25)", 1.2], ["Mộc Nhân Vương", 300, 660, 4, "sepia(1) saturate(6) hue-rotate(-35deg) brightness(1.1)", 1.45],
  ],
  no: [["Nỏ gỗ", 1, 1], ["Nỏ tre", 3, 3], ["Nỏ đồng", 8, 8], ["Nỏ sắt", 20, 20], ["Nỏ bạc", 50, 50], ["Nỏ vàng", 120, 120], ["Pháo Thần Cơ", 300, 300]],
  mien: ["Thần Nỏ (miễn phí)", 3000],
  knPhut: { goc: 20000, cap: 300 },
  doi: [
    { ten: "1.000.000 kinh nghiệm", diem: 450, kn: 1000000 },
    { ten: "5 Ngũ Hoa Ngọc Lộ Hoàn", diem: 150, mon: "potion:15", n: 5 },
    { ten: "1 Bảo rương đồ xanh", diem: 1500, rx: 1 },
    { ten: "2 Xu", diem: 1000, xu: 2 },
    { ten: "300 Chân Nguyên + 30 Hộ Mạch Đơn", diem: 1200, cn: 300, hmd: 30 },
    { ten: "5 Linh Khí Đan", diem: 800, mon: "p5:dh:5563", n: 5 },
    { ten: "5 Bồi Nguyên Đan", diem: 1000, mon: "p5:dh:6873", n: 5 },
    { ten: "3 Tinh Hỏa Than", diem: 1000, mon: "ace:ms:4551", n: 3 },
    { ten: "1 Huyền Hỏa Than", diem: 1200, mon: "ace:ms:3507", n: 1 },
    { ten: "10 Đại Tinh Ngọc", diem: 1000, mon: "ace:ms:4832", n: 10 },
    { ten: "1 Hóa Linh Châu", diem: 2000, mon: "p5:pp:5017", n: 1 },
  ],
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(GOC, N.CFG.mocNhanHang || {});

// h.mocNhanHang = { ngay, giay (đã dùng hôm nay), co (điểm cơ bản hôm nay), diem (điểm thưởng — giữ qua ngày), tong (điểm thưởng đã kiếm — đếm nỏ miễn phí),
//   mien (nỏ miễn phí đang có), knCho (kinh nghiệm chờ lĩnh), nhanNgay (ngày đã lĩnh), vao (đã vào hôm nay) }
function tt(h) {
  const S = (h.mocNhanHang = h.mocNhanHang && typeof h.mocNhanHang === "object" ? h.mocNhanHang : {}), ngay = N.ngayVN(Date.now());
  if (S.ngay !== ngay) { S.ngay = ngay; S.giay = 0; S.co = 0; S.vao = 0; }
  for (const k of ["giay", "co", "diem", "tong", "mien", "knCho", "vao"]) S[k] = +S[k] || 0;
  return S;
}
// sân của từng người (bộ nhớ): tk -> { q: Map(id -> { id, l, a, v, r, t0 }), seq, cuoi (lần thao tác trước), ban (lần bắn trước) }
const SAN = new Map();
const chonLoai = (cf) => { const tong = cf.quai.reduce((t, q) => t + q[3], 0); let p = Math.random() * tong; for (let i = 0; i < cf.quai.length; i++) { p -= cf.quai[i][3]; if (p <= 0) return i; } return 0; };
function themQuai(s, cf, cho) {
  const id = ++s.seq;
  s.q.set(id, { id, l: chonLoai(cf), a: Math.random() * Math.PI * 2, v: (0.12 + Math.random() * 0.22) * (Math.random() < 0.5 ? -1 : 1), r: 0.55 + Math.random() * 0.4, t0: Date.now() + (cho || 0) });
}
function sanCua(tk) {
  let s = SAN.get(tk); const cf = C();
  if (!s) { s = { q: new Map(), seq: 0, cuoi: 0, ban: 0 }; SAN.set(tk, s); }
  while (s.q.size < cf.soQuai) themQuai(s, cf, 0);
  return s;
}
// cộng thời gian ở trong hạng (khoảng giữa 2 lần thao tác, tối đa 30 giây — khung đóng / máy treo không tính) + kinh nghiệm tích
function tinhGio(h, S, s) {
  const t = Date.now(), cf = C();
  if (s.cuoi) { const d = Math.min(30, Math.max(0, (t - s.cuoi) / 1000)); S.giay = Math.min(cf.phutNgay * 60, S.giay + d); S.knCho += Math.round(((+cf.knPhut.goc || 0) + (+cf.knPhut.cap || 0) * (h.lvl | 0)) * (d / 60)); }
  s.cuoi = t;
}
const conGiay = (S) => Math.max(0, C().phutNgay * 60 - S.giay);
function trangThai(h, tk) {
  const S = tt(h), cf = C(), s = SAN.get(tk);
  return { co: Math.floor(S.co), diem: Math.floor(S.diem), mien: S.mien | 0, con: Math.floor(conGiay(S)), knCho: Math.floor(S.knCho), tong: Math.floor(S.tong), mienMoi: cf.mienMoi,
    quai: cf.quai.map((q) => [q[0], q[1], q[2], q[4], q[5]]), no: cf.no, mienNo: cf.mien, cho: cf.cho,
    san: s ? [...s.q.values()].map((m) => [m.id, m.l, +m.a.toFixed(3), +m.v.toFixed(3), +m.r.toFixed(3), m.t0]) : [], gio: Date.now() };
}

function mo(h) {
  const S = tt(h), cf = C();
  return say(`Mộc Nhân Hạng mở cả ngày. Cấp ${R(cf.capVao)} trở lên, mỗi ngày tu luyện tối đa ${R(cf.phutNgay / 60 + " giờ")}. Vào hạng mỗi ngày được ${R(cf.diemGoc + " điểm cơ bản")} để mua nỏ pháo. Hôm nay còn ${Y(Math.floor(conGiay(S) / 60) + " phút")}; điểm thưởng ${Y(soVn(S.diem))}; kinh nghiệm chờ lĩnh ${Y(soVn(S.knCho))}.`,
    [["Vào Mộc Nhân Hạng", "vao"], ["Lĩnh kinh nghiệm tu luyện", "nhanKn"], ["Đổi điểm thưởng", "doiDs"], ["Luật Mộc Nhân Hạng", "luat"], ["Ta chỉ ghé qua", null]]);
}
const luat = () => say(`Trong hạng không đi lại được, chọn 1 trong ${R("7 cấp nỏ pháo")} rồi bắn vào quái chạy quanh. Nỏ càng mạnh càng dễ bắn ngã nhưng tốn nhiều điểm; quái càng nhiều điểm càng khó ngã — bắn đúng cấp là lợi nhất. Mua nỏ trừ điểm cơ bản trước, hết thì trừ điểm thưởng. Cứ kiếm đủ ${R(C().mienMoi + " điểm thưởng")} được tặng 1 ${Y(C().mien[0])}. Điểm cơ bản xóa mỗi ngày, điểm thưởng giữ lại để đổi thưởng.`, [["Quay lại", "mo"], dong]);
function vao(h, tk) {
  const S = tt(h), cf = C();
  if ((h.lvl | 0) < cf.capVao) return say(`Cần cấp ${R(cf.capVao)} trở lên.`, [dong]);
  if (conGiay(S) <= 0) return say(`Hôm nay ngươi đã tu luyện đủ ${cf.phutNgay / 60} giờ. Ngày mai hãy quay lại.`, [dong]);
  const tin = [];
  if (!S.vao) { S.vao = 1; S.co = cf.diemGoc; tin.push(`Nhận ${cf.diemGoc} điểm cơ bản Mộc Nhân Hạng hôm nay.`); }
  const s = sanCua(tk); s.cuoi = Date.now();
  return { tin, moUi: "mnh", mnh: trangThai(h, tk) };
}
function ban(h, tk, b) {
  const S = tt(h), cf = C(), s = SAN.get(tk);
  if (!s) loi("Chưa vào Mộc Nhân Hạng");
  tinhGio(h, S, s);
  if (conGiay(S) <= 0) return { het: 1, tin: ["Hết thời gian tu luyện hôm nay — rời Mộc Nhân Hạng."], mnh: trangThai(h, tk) };
  const t = Date.now();
  if (t - s.ban < cf.cho * 1000 - 150) return { cham: 1, mnh: trangThai(h, tk) };
  const m = s.q.get(b.id | 0);
  if (!m || m.t0 > t) return { truot: 1, mnh: trangThai(h, tk) };
  let luc, ten;
  if (b.mien) { if (S.mien < 1) loi("Không có nỏ miễn phí"); S.mien--; [ten, luc] = cf.mien; }
  else {
    const no = cf.no[b.cap | 0]; if (!no) loi("Nỏ không rõ");
    const gia = no[2]; if (S.co + S.diem < gia) return { thieu: 1, tin: [`Không đủ điểm mua ${no[0]} (${gia} điểm).`], mnh: trangThai(h, tk) };
    const tuCo = Math.min(S.co, gia); S.co -= tuCo; S.diem -= gia - tuCo; [ten, luc] = no;
  }
  s.ban = t;
  const q = cf.quai[m.l], p = luc / (luc + q[1]), trung = Math.random() < p;
  const r = { ban: { id: m.id, trung: trung ? 1 : 0, p: Math.round(p * 100) } };
  try { require("./p5.js").phat(h, "mnh", { trung: trung ? 1 : 0, l: m.l | 0 }); } catch {} // phần 5: thành tựu Mộc Nhân Hạng
  if (trung) {
    s.q.delete(m.id); S.diem += q[2];
    const truoc = Math.floor(S.tong / cf.mienMoi); S.tong += q[2]; const sau = Math.floor(S.tong / cf.mienMoi);
    r.tin = [`${ten} bắn ngã ${q[0]}: +${q[2]} điểm thưởng.`];
    if (sau > truoc) { S.mien += sau - truoc; r.tin.push(`Đủ ${sau * cf.mienMoi} điểm thưởng — tặng 1 ${cf.mien[0]}!`); }
    const [a, b2] = cf.hoiQuai; themQuai(s, cf, (a + Math.random() * (b2 - a)) * 1000);
  }
  return { ...r, mnh: trangThai(h, tk) };
}
function nhip(h, tk) { const S = tt(h), s = SAN.get(tk); if (!s) return { mnh: null }; tinhGio(h, S, s); return { ...(conGiay(S) <= 0 ? { het: 1 } : {}), mnh: trangThai(h, tk) }; }
function ra(h, tk) { const S = tt(h), s = SAN.get(tk); if (s) { tinhGio(h, S, s); s.cuoi = 0; } return { tin: [`Rời Mộc Nhân Hạng. Hôm nay còn ${Math.floor(conGiay(S) / 60)} phút tu luyện.`], mnh: null }; }
function nhanKn(h) {
  const S = tt(h), kn = Math.floor(S.knCho);
  if (kn <= 0) return say("Chưa có kinh nghiệm tu luyện để lĩnh. Vào Mộc Nhân Hạng luyện một lúc rồi quay lại.", [["Quay lại", "mo"], dong]);
  h.exp = (h.exp || 0) + kn; const len = N.lenCap(h); S.knCho = 0; S.nhanNgay = S.ngay;
  try { require("./hoat-dong-ngay.js").ghi(h, "mnh"); } catch {}
  try { require("./p5.js").phat(h, "mnh", { lanh: 1 }); } catch {} // phần 5
  return { tin: [`Lĩnh ${soVn(kn)} kinh nghiệm tu luyện Mộc Nhân Hạng${len ? ` — lên ${len} cấp` : ""}.`], ...mo(h) };
}
function doiDs(h) { const S = tt(h); return say(`Điểm thưởng: ${Y(soVn(S.diem))}. Đổi gì?`, [...C().doi.map((d, i) => [`${d.ten} — ${soVn(d.diem)} điểm`, "doi", i]), ["Quay lại", "mo"], dong]); }
function doi(h, i) {
  const S = tt(h), d = C().doi[i | 0]; if (!d) return doiDs(h);
  if (S.diem < d.diem) return say(`Cần ${R(soVn(d.diem))} điểm thưởng.`, [["Quay lại", "doiDs"], dong]);
  if (d.mon) {
    if (d.mon.startsWith("p5:")) require("./p5-vat.js").them(h, d.mon, d.n || 1);
    else { const x = N.BY.get(d.mon); if (!x) loi("Vật phẩm không rõ"); N.themChong(h, x, d.n || 1); }
  }
  S.diem -= d.diem;
  const tin = [`Đổi ${soVn(d.diem)} điểm thưởng lấy ${d.ten}.`];
  if (d.kn) { h.exp = (h.exp || 0) + d.kn; N.lenCap(h); }
  if (d.xu) h.xu = (h.xu | 0) + d.xu;
  if (d.cn || d.hmd) {
    try { const km = require("./kinh-mach.js").addKinhMach(h, d.cn | 0, d.hmd | 0); if (km && km.msg) tin.push(km.msg); } catch {}
  }
  if (d.rx) tin.push(DO.choRuongXanh(h, d.rx));
  return { tin, ...doiDs(h) };
}

const K = {
  ten: "mnh", tde: "Mộc Nhân Hạng", dang: () => null,
  lam(h, b, tk) {
    switch (b.viec) {
      case "mo": return mo(h);
      case "luat": return luat();
      case "vao": return vao(h, tk);
      case "ban": return ban(h, tk, b);
      case "nhip": return nhip(h, tk);
      case "ra": return ra(h, tk);
      case "nhanKn": return nhanKn(h);
      case "doiDs": return doiDs(h);
      case "doi": return doi(h, b.n);
      case "xem": return { mnh: SAN.has(tk.ten) ? trangThai(h, tk) : null };
      default: loi("Việc không rõ");
    }
  },
};
// lam nhận tk là tài khoản — các hàm trên dùng tk.ten làm khóa sân
const lamGoc = K.lam; K.lam = (h, b, tk) => lamGoc(h, b, tk.ten);

M.dangKy(K);
module.exports = { K, tt, get CF() { return C(); }, _thu: { SAN } };
