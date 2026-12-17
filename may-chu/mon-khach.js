// Môn Khách (phần 5 — anh Khoai 11/12/2026 23:03, hạng mục 4: "gộp vào Tự làm: Uy Vọng, thời gian chờ, trả thêm 50% để xong ngay").
// Luật theo XOYO (Ui/uiactivityguide/functioninfo.ini [门客系统] — XOYO chỉ có kịch bản phía trình duyệt, không có bảng số):
//   - Cấp 120 trở lên (đã trùng sinh thì không xét cấp): bỏ 100 vạn lượng thuê 1 môn khách vĩnh viễn, hoặc dùng "Thư chiêu mộ môn khách tạm thời"
//     thuê 1 môn khách 7 ngày (dùng nhiều lần thì cộng dồn hạn).
//   - Môn khách làm thay: nhiệm vụ Mặc Thạch lão nhân, nhiệm vụ hằng ngày, Tín sứ, Sát thủ thường. Node có: nhiệm vụ hằng ngày = Dã Tẩu,
//     Sát thủ = Boss Sát thủ của Nhiếp Thí Trần (Mặc Thạch / Tín sứ Node không có — bỏ).
//   - Phái đi tốn Uy Vọng theo loại × số lần; phái xong đếm ngược, hết giờ nhận thưởng; trả thêm 50 % Uy Vọng thì xong ngay.
//   - Không phái 2 môn khách cùng 1 loại nhiệm vụ. Chưa nhận thưởng thì chưa phái lại loại đó; nhận thưởng xét chỗ trống hành trang.
//   - Người chơi vẫn tự làm được, nhưng giới hạn mỗi ngày không đổi (môn khách dùng chung lượt ngày: Dã Tẩu 40, Sát thủ satThu.moiNgay).
//   - Phái môn khách vẫn được điểm năng động, thành tựu (bắn sự kiện "dt" / "st" như tự làm).
//   - Trùng sinh: không được còn môn khách đang làm và phải nhận hết thưởng (hoi-quan.js / trung-sinh-p5.js gọi chanTs).
//   - Uy Vọng: XOYO rơi vật phẩm "Uy Danh Viễn Bá" (100) / "Uy Chấn Bát Phương" (500) ở thuyền Phong Lăng Độ, 10 Boss Hoàng Kim, Viêm Đế Bảo
//     Tàng, Sát thủ cao cấp, Võ Lâm Liên Đấu. Liên Đấu Node không có -> thay bằng Tống Kim (≥ 3000 điểm).
//     Vật phẩm THẬT (12/12 tối): p5:mk:4345 Uy Danh Viễn Bá, p5:mk:4346 Uy Chấn Bát Phương, p5:mk:4347 Thư Chiêu Mộ Môn Khách Tạm Thời
//     (assets/data/p5-items.json, hình XOYO script/menke). Rơi ra là vật phẩm; dùng (chuột phải) mới cộng Uy Vọng / thuê. Không có Thư thì
//     thuê tạm bằng Xu (cau-hinh.json p5.monKhach.giaTam). Lượng Uy Vọng lẻ (không chia hết 100) vẫn cộng thẳng điểm.
// Thưởng: làm đúng hàm của nhiệm vụ (da-tau.js mkLam — nhận / giao / xong / chọn ô thưởng như Trợ Thủ; sat-thu.js mkLam — kinh nghiệm, Sát Thủ
// lệnh, thưởng 9x như hạ boss; không có lượt rơi bảng boss vì môn khách không đánh trên bãi).
// Trạng thái h.ace.p5.mk = { vv (0/1), han (hết hạn môn khách tạm, ms), uv (Uy Vọng), ds: { dt|st: { n, uv, luc, xong } } }
// Thao tác: /api/viem-de { hd: "mk", viec } — mở từ dòng "Môn Khách" ở bảng nhiệm vụ (src/game/hdxoyo.js).
"use strict";
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");
const V = require("./p5-vat.js");
const UV100 = "p5:mk:4345", UV500 = "p5:mk:4346", THU_TAM = "p5:mk:4347";
const DTAU = () => require("./da-tau.js");
const SAT = () => require("./sat-thu.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, Y, soVn } = M;
const dong = ["Đóng", null];
const GOC = {
  capMo: 120, giaVinhVien: 1000000, giaTam: 30, ngayTam: 7, xongNgay: 0.5,
  viec: { dt: { ten: "Nhiệm vụ Dã Tẩu", uv: 10, giay: 120 }, st: { ten: "Nhiệm vụ Sát thủ", uv: 20, giay: 180 } },
  // Uy Vọng nhận được (XOYO: vật phẩm 100 / 500)
  nhan: { pld: 100, btg: 100, btgKetLieu: 500, vd: 100, st90: 20, tk: 100 },
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? tron(a[k], v) : v; return o; };
const C = () => tron(tron(GOC, (N.CFG.p5 && N.CFG.p5.monKhach) || {}), N.CFG.monKhach || {}); // F10 → Cấu hình → monKhach (đọc lúc dùng); p5.monKhach cũ vẫn nhận
const LOAI = ["dt", "st"];
const oTrong = (h) => 200 - (h.bag || []).reduce((a, it) => { const [w, hh] = N.coMon(it); return a + w * hh; }, 0); // như da-tau.js

function tt(h) {
  const S = P5.p5(h);
  const T = (S.mk = S.mk && typeof S.mk === "object" ? S.mk : {});
  T.uv = Math.max(0, T.uv | 0); T.ds = T.ds && typeof T.ds === "object" ? T.ds : {};
  return T;
}
const tamCon = (T) => Math.max(0, (T.han || 0) - Date.now());
const soMk = (T) => (T.vv ? 1 : 0) + (tamCon(T) > 0 ? 1 : 0); // số môn khách đang có
const dangDi = (T) => LOAI.filter((k) => T.ds[k]).length;
const tsCua = (h) => (h.ace && h.ace.trungSinh) | 0;
const duCap = (h) => tsCua(h) > 0 || (h.lvl | 0) >= C().capMo;
const gio = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)} phút ${String(s % 60).padStart(2, "0")} giây`; };
const ngayGio = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 16).replace("T", " ");

// lượt còn trong ngày của từng loại (giới hạn chung với người chơi)
function con(h, k) {
  if (k === "dt") return DTAU().mkCon(h);
  if (k === "st") return SAT().mkCon(h);
  return 0;
}

// ---------- Uy Vọng: nghe sự kiện hoạt động ----------
function cong(h, n, nguon) {
  if (!(n > 0)) return [];
  const T = tt(h);
  if (n % 100 === 0) { // rơi vật phẩm như XOYO
    const k = n % 500 === 0 ? UV500 : UV100, q = n / (k === UV500 ? 500 : 100);
    try { V.them(h, k, q); return [`${nguon}: nhận được ${q} ${V.ten(k)}.`]; } catch { /* hành trang đầy -> cộng điểm */ }
  }
  T.uv += n;
  return [`${nguon}: nhận được ${n} điểm Uy Vọng (đang có ${T.uv}).`];
}
// dùng vật phẩm (itemdb.js — dung { loai: "p5", hd: "mk", viec: "dungVat", n: id })
function dungVat(h, n) {
  const T = tt(h);
  if (+n === 4345 || +n === 4346) { const k = +n === 4345 ? UV100 : UV500, v = +n === 4345 ? 100 : 500; V.bot(h, k, 1); T.uv += v; return { tin: [`Dùng ${V.ten(k)}: + ${v} Uy Vọng (đang có ${T.uv}).`], moUi: "mk", mk: uiData(h) }; }
  if (+n === 4347) return tamHoi(h);
  loi("Vật phẩm không rõ");
}
P5.dangKy("monKhach", (h, loai, d) => {
  if (h._mk) return []; // môn khách làm: không nhận Uy Vọng
  const c = C().nhan;
  if (loai === "pld") return cong(h, c.pld, "Thuyền Phong Lăng Độ");
  if (loai === "btg") return cong(h, d.ketLieu ? c.btgKetLieu : c.btg, "Boss Hoàng Kim");
  if (loai === "vd" && d.xong) return cong(h, c.vd, "Viêm Đế Bảo Tàng");
  if (loai === "st" && (d.cap | 0) >= 90) return cong(h, c.st90, "Sát thủ cao cấp");
  if (loai === "tk" && (d.diem | 0) >= 3000) return cong(h, c.tk, "Tống Kim");
  return [];
});

// ---------- hội thoại ----------
function thongTin(h) {
  const T = tt(h), c = C(), dong2 = [];
  dong2.push(`Môn khách vĩnh viễn: ${T.vv ? Y("có") : "chưa"}`);
  dong2.push(`Môn khách tạm thời: ${tamCon(T) > 0 ? Y(`còn tới ${ngayGio(T.han)}`) : "chưa"}`);
  dong2.push(`Uy Vọng: ${Y(soVn(T.uv))}`);
  for (const k of LOAI) {
    const v = c.viec[k], D = T.ds[k];
    if (!D) { dong2.push(`${v.ten}: rảnh (còn ${con(h, k)} lượt hôm nay)`); continue; }
    const cl = D.xong - Date.now();
    dong2.push(`${v.ten}: ${D.n} lần — ${cl > 0 ? `còn ${gio(cl)}` : Y("đã xong, chờ nhận thưởng")}`);
  }
  return dong2.join("<enter>");
}
function mo(h) {
  const T = tt(h), c = C(), opts = [];
  if (!duCap(h)) return say(`Đại hiệp cấp ${c.capMo} trở lên (đã trùng sinh thì không xét cấp) mới có thể thu nhận môn khách.`, [["Giới thiệu", "gt"], dong]);
  if (!T.vv) opts.push([`Thuê môn khách vĩnh viễn (${soVn(c.giaVinhVien / 10000)} vạn lượng)`, "thueHoi"]);
  opts.push([`${tamCon(T) > 0 ? "Gia hạn" : "Thuê"} môn khách tạm thời ${c.ngayTam} ngày (${V.co(h, THU_TAM) > 0 ? `1 ${V.ten(THU_TAM)}` : `${c.giaTam} Xu`})`, "tamHoi"]);
  if ((T.uv | 0) >= 0 && (V.co(h, UV100) || V.co(h, UV500))) opts.push([`Dùng hết ${V.ten(UV100)} / ${V.ten(UV500)} trong hành trang (${V.co(h, UV100)} / ${V.co(h, UV500)})`, "dungHet"]);
  for (const k of LOAI) {
    const D = T.ds[k], v = c.viec[k];
    if (!D) opts.push([`Phái môn khách: ${v.ten}`, "phai", k]);
    else if (D.xong > Date.now()) opts.push([`${v.ten}: xong ngay (${Math.ceil(D.uv * c.xongNgay)} Uy Vọng)`, "nhanhHoi", k]);
    else opts.push([`${v.ten}: nhận thưởng`, "nhan", k]);
  }
  opts.push(["Giới thiệu", "gt"], dong);
  return say(`Danh tiếng đại hiệp vang khắp giang hồ, môn khách nguyện chạy việc thay đại hiệp.<enter>${thongTin(h)}`, opts);
}
const GT = ["Cấp 120 trở lên (đã trùng sinh thì không xét cấp): 100 vạn lượng thuê 1 môn khách vĩnh viễn, hoặc thuê 1 môn khách tạm thời 7 ngày (thuê thêm thì cộng dồn hạn).",
  "Môn khách làm thay nhiệm vụ Dã Tẩu và nhiệm vụ Sát thủ. Phái đi tốn Uy Vọng, xong thời gian chờ thì nhận thưởng; trả thêm 50% Uy Vọng thì xong ngay. Mỗi loại nhiệm vụ chỉ phái 1 môn khách.",
  "Uy Vọng có được ở thuyền Phong Lăng Độ, Boss Hoàng Kim, Viêm Đế Bảo Tàng, Sát thủ cấp 90 trở lên, Tống Kim (3000 điểm trở lên).",
  "Lưu ý: đại hiệp vẫn tự làm nhiệm vụ được, nhưng số lần mỗi ngày dùng chung với môn khách. Chưa nhận thưởng thì chưa phái lại được. Trước khi trùng sinh phải nhận hết thưởng."];

function thueHoi(h) {
  const c = C();
  return say(`Thuê 1 môn khách vĩnh viễn cần ${Y(soVn(c.giaVinhVien) + " lượng")}, xác nhận?`, [["Thuê", "thue"], ["Trở lại", "mo"]]);
}
function thue(h) {
  const T = tt(h), c = C();
  if (!duCap(h)) loi(`Cần cấp ${c.capMo} trở lên`);
  if (T.vv) loi("Đại hiệp đã có môn khách vĩnh viễn");
  if ((h.gold || 0) < c.giaVinhVien) loi(`Không đủ ${soVn(c.giaVinhVien)} lượng`);
  h.gold -= c.giaVinhVien; T.vv = 1;
  return { tin: ["Thu nhận thành công 1 môn khách vĩnh viễn."], ...mo(h) };
}
function tamHoi(h) {
  const c = C();
  const thu = V.co(h, THU_TAM) > 0;
  return say(`Thuê môn khách tạm thời ${c.ngayTam} ngày cần ${Y(thu ? `1 ${V.ten(THU_TAM)}` : c.giaTam + " Xu")}${thu ? "" : ` (không có ${V.ten(THU_TAM)})`}, xác nhận?`, [["Thuê", "tam"], ["Trở lại", "mo"]]);
}
function tam(h) {
  const T = tt(h), c = C();
  if (!duCap(h)) loi(`Cần cấp ${c.capMo} trở lên`);
  if (V.co(h, THU_TAM) > 0) V.bot(h, THU_TAM, 1);
  else { if ((h.xu | 0) < c.giaTam) loi(`Cần ${c.giaTam} Xu hoặc 1 ${V.ten(THU_TAM)}`); h.xu -= c.giaTam; }
  T.han = Math.max(Date.now(), T.han || 0) + c.ngayTam * 86400e3;
  return { tin: [`Môn khách tạm thời có hạn tới ${ngayGio(T.han)}.`], ...mo(h) };
}

// chọn số lần: n = "dt" -> danh sách số; n = "dt:5" -> phái
function phai(h, n) {
  const T = tt(h), c = C(), [k, s] = String(n || "").split(":"), v = c.viec[k];
  if (!v) loi("Loại nhiệm vụ không rõ");
  if (!duCap(h)) loi(`Cần cấp ${c.capMo} trở lên`);
  if (T.ds[k]) return say("Đã có môn khách đi làm nhiệm vụ này rồi, không thể phái thêm.", [["Trở lại", "mo"], dong]);
  if (!soMk(T)) return say("Đại hiệp chưa có môn khách nào.", [["Trở lại", "mo"], dong]);
  if (dangDi(T) >= soMk(T)) return say("Môn khách đều đang bận việc.", [["Trở lại", "mo"], dong]);
  const toi = con(h, k);
  if (toi <= 0) return say(`Hôm nay ${v.ten} không còn lượt (hoặc chưa đủ điều kiện nhận).`, [["Trở lại", "mo"], dong]);
  if (s == null) {
    const ds = [...new Set([1, 5, 10, 20, toi].filter((x) => x <= toi))];
    return say(`${v.ten}: mỗi lần tốn ${Y(v.uv)} Uy Vọng, ${gio(v.giay * 1000)}. Còn ${Y(toi)} lượt hôm nay, Uy Vọng đang có ${Y(T.uv)}. Phái mấy lần?`,
      [...ds.map((x) => [`${x} lần (${x * v.uv} Uy Vọng)`, "phai", `${k}:${x}`]), ["Trở lại", "mo"], dong]);
  }
  const so = Math.max(1, Math.min(toi, s | 0)), uv = so * v.uv;
  if (T.uv < uv) return say(`Uy Vọng không đủ: cần ${uv}, đang có ${T.uv}.`, [["Trở lại", "mo"], dong]);
  T.uv -= uv;
  T.ds[k] = { n: so, uv, luc: Date.now(), xong: Date.now() + so * v.giay * 1000 };
  return { tin: [`Đã phái môn khách làm ${so} lần ${v.ten}, tiêu hao ${uv} Uy Vọng, ${gio(so * v.giay * 1000)} sau quay về.`], ...mo(h) };
}
function nhanhHoi(h, k) {
  const T = tt(h), D = T.ds[k], c = C(); if (!D) return mo(h);
  if (D.xong <= Date.now()) return mo(h);
  const uv = Math.ceil(D.uv * c.xongNgay);
  return say(`Tiêu hao thêm ${Y(uv)} Uy Vọng để môn khách hoàn thành ngay (đang có ${T.uv})?`, [["Xác nhận", "nhanh", k], ["Trở lại", "mo"]]);
}
function nhanh(h, k) {
  const T = tt(h), D = T.ds[k], c = C(); if (!D) loi("Không có môn khách đang làm nhiệm vụ này");
  if (D.xong <= Date.now()) return mo(h);
  const uv = Math.ceil(D.uv * c.xongNgay);
  if (T.uv < uv) loi(`Uy Vọng không đủ: cần ${uv}`);
  T.uv -= uv; D.xong = Date.now();
  return { tin: [`Tiêu hao ${uv} Uy Vọng, môn khách đã hoàn thành ${c.viec[k].ten}.`], ...mo(h) };
}

// nhận thưởng: làm từng lần bằng hàm của nhiệm vụ; lượt không làm được (hết lượt ngày vì đã tự làm, túi đầy…) trả lại Uy Vọng
function nhan(h, k) {
  const T = tt(h), D = T.ds[k], c = C(), v = c.viec[k];
  if (!D) loi("Không có môn khách đang làm nhiệm vụ này");
  if (D.xong > Date.now()) return say(`Môn khách chưa về, còn ${gio(D.xong - Date.now())}.`, [["Trở lại", "mo"], dong]);
  if (oTrong(h) < 5) return say("Hành trang không đủ 5 ô trống, hãy sắp xếp lại rồi nhận thưởng.", [["Trở lại", "mo"], dong]);
  const tin = [];
  let xong = 0, ly = "";
  h._mk = 1;
  try {
    for (let i = 0; i < D.n; i++) {
      const r = k === "dt" ? DTAU().mkLam(h, {}) : SAT().mkLam(h);
      for (const t of r.tin || []) tin.push(t);
      if (!r.ok) { ly = r.ly || ""; break; }
      xong++;
      if (k === "st") traoSt(h, r, tin);
    }
  } finally { delete h._mk; }
  const tra = Math.floor(D.uv * (D.n - xong) / D.n);
  if (tra > 0) T.uv += tra;
  delete T.ds[k];
  const dau = `Môn khách đã hoàn thành ${xong}/${D.n} lần ${v.ten}.` + (xong < D.n ? ` ${ly ? ly + ". " : ""}Hoàn lại ${tra} Uy Vọng.` : "");
  return { tin: [dau, ...tin.slice(-40)], ...mo(h) };
}
// thưởng Sát thủ (như do.js gietQuai khi hạ boss của nhiệm vụ): kinh nghiệm, 1 Sát Thủ lệnh, thưởng thêm 9x
function traoSt(h, r, tin) {
  if (r.kn > 0) { h.exp = (h.exp || 0) + r.kn; N.lenCap(h); }
  const tui = [];
  const vao = (k, n) => { const x = N.BY.get(k); if (!x) return; try { N.themChong(h, x, n); tui.push(`${n} ${String(x.n || k).trim()}`); } catch { tin.push(`Hành trang đầy, mất ${n} ${String(x.n || k).trim()}`); } };
  vao(r.lenh, 1);
  for (const [k, n] of r.thuongThem || []) vao(k, n | 0 || 1);
  tin.push(`Môn khách hạ ${r.ten} (sát thủ cấp ${r.cap}): ${soVn(r.kn)} kinh nghiệm${tui.length ? ", " + tui.join(", ") : ""}.`);
  if (r.cnMsg) tin.push(r.cnMsg);
}

// trùng sinh: không được còn môn khách đang đi / chưa nhận thưởng -> câu từ chối | ""
function chanTs(h) {
  const T = (((h || {}).ace || {}).p5 || {}).mk;
  return T && T.ds && LOAI.some((k) => T.ds[k]) ? "Trước khi trùng sinh, môn khách không được đang làm nhiệm vụ và phải nhận hết phần thưởng (Môn Khách ở bảng nhiệm vụ)." : "";
}

const stripHtml = (s) => String(s || "").replace(/<color=?\w*>/g, "").replace(/<enter>/g, " · ");
function uiData(h) {
  const T = tt(h), c = C(), tc = tamCon(T);
  return {
    duCap: duCap(h), capMo: c.capMo, vv: T.vv ? 1 : 0, han: T.han || 0, tamCon: tc, tamDen: tc > 0 ? ngayGio(T.han) : "",
    soMk: soMk(T), dangDi: dangDi(T), uv: T.uv | 0,
    uv100: V.co(h, UV100), uv500: V.co(h, UV500), thuTam: V.co(h, THU_TAM),
    tenUv100: V.ten(UV100), tenUv500: V.ten(UV500), tenThuTam: V.ten(THU_TAM),
    giaVv: c.giaVinhVien, giaTam: c.giaTam, ngayTam: c.ngayTam, xongNgay: c.xongNgay,
    gold: h.gold || 0, xu: h.xu | 0, now: Date.now(),
    viec: LOAI.map((k) => {
      const v = c.viec[k], D = T.ds[k];
      return { k, ten: v.ten, uv: v.uv, giay: v.giay, con: con(h, k), dang: D ? { n: D.n, uv: D.uv, luc: D.luc, xong: D.xong, nhanhUv: Math.ceil(D.uv * c.xongNgay) } : null };
    }),
    gt: GT,
  };
}
function _lam(h, b) {
  switch (b.viec) {
    case "mo": case "thoai": return mo(h);
    case "gt": return { talk: GT };
    case "thueHoi": return thueHoi(h);
    case "thue": return thue(h);
    case "tamHoi": return tamHoi(h);
    case "dungVat": return dungVat(h, b.n);
    case "dungHet": { const T = tt(h), a = V.co(h, UV100), b5 = V.co(h, UV500); V.bot(h, UV100, a); V.bot(h, UV500, b5); T.uv += a * 100 + b5 * 500; return { tin: [`+ ${a * 100 + b5 * 500} Uy Vọng (đang có ${T.uv}).`], ...mo(h) }; }
    case "tam": return tam(h);
    case "phai": return phai(h, b.n);
    case "nhanhHoi": return nhanhHoi(h, b.n);
    case "nhanh": return nhanh(h, b.n);
    case "nhan": return nhan(h, b.n);
    default: loi("Việc không rõ");
  }
}
const K = {
  ten: "mk", tde: "Môn Khách", dang: () => null,
  lam(h, b) {
    if (b.ui) {
      if (b.viec === "mo") return { mk: uiData(h) };
      const r = _lam(h, b);
      const msg = r.msg || (!r.tin && r.say ? stripHtml(r.say.text) : "");
      return { ...(msg ? { msg } : {}), ...(r.tin ? { tin: r.tin } : {}), mk: uiData(h) };
    }
    if (b.viec === "mo") return { moUi: "mk", mk: uiData(h) };
    return _lam(h, b);
  },
};
M.dangKy(K);
module.exports = { K, tt, chanTs, C, uiData };
