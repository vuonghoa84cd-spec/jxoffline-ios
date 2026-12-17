// Ngoại trang XOYO (外装 / Transmog) — tab XOYO RIÊNG, tách hẳn khỏi Cẩm Tú Nương / ngoại trang / đồ sẵn có của bản Node (anh Khoai 11/12/2026).
// Dữ liệu: assets/data/xoyo-ngoaitrang.json (tools/xoyo-pipeline/build_data.py — trích từ client XOYO: settings/transmog/config.txt, item.txt,
// catagory_shop.txt, catagory_collect.txt). Hình: assets/web/jxchar/jxchar-xoyo.json (mã kiểu dáng 5000 + dòng npcres XOYO, đã thu nhỏ 320 -> 240).
// Trạng thái nhân vật (máy chủ giữ — api.js GIU): h.xoyoNt = {
//   diem: Điểm Quà, so: { mãConfig: hết hạn ms | 0 = vĩnh viễn }, ngua: { mãNgựa: … }, halo: { mãVòngSáng: … },
//   mac: { body, head, mask, medal, horse, halo } (mã đang mặc), an: { body, head, horse, halo, mask, medal: 1 = ẩn },
//   mua: { p: số lần đã mua }, huanTuan: tuần đã nhận huân chương xếp hạng }
// Luật thẻ (item.txt + mô tả thẻ "外装时效不可叠加" — hạn KHÔNG cộng dồn): đã vĩnh viễn -> không dùng; hạn mới ngắn hơn / bằng hạn đang có -> không
// dùng; ngược lại hạn mới THAY hạn cũ. Hạn: '' vĩnh viễn, Second (giây từ lúc dùng), Date (YYYYMMDD 0 giờ), Week (0 giờ thứ Hai tới), Days, Month.
// POST /api/xoyo-nt { o, viec: "xem" | "mua" | "mac" | "an" | "doiXu" | "bxh", ... }
"use strict";

const fs = require("fs");
const path = require("path");
const D = require("./du-lieu");

const GOC = path.join(__dirname, "..");
const doc = (f, md) => { try { return JSON.parse(fs.readFileSync(path.join(GOC, f), "utf8")); } catch { return md; } };
const X = doc("assets/data/xoyo-ngoaitrang.json", { config: [], items: [], horses: [], halos: [], shop: [], collect: [], charmLv: [], renownLv: [], phieu: {} });
const CH = { boQuaHanShop: true, doiXu: { bat: true, ty: 1 }, gioToiDa: 10, huanChuong: [[1, 284], [2, 285], [3, 286], [10, 287]], ...doc("assets/data/xoyo-cauhinh.json", {}) };

const CFG = new Map(X.config.map((c) => [c.id, c]));
const ITEM = new Map(X.items.map((i) => [i.p, i]));
const NGUA = new Map(X.horses.map((n) => [n.id, n]));
const HALO = new Map(X.halos.map((n) => [n.id, n]));
const HANG = new Map(); // p -> mục cửa hàng (giá, ngày bày)
for (const lop of X.shop) for (const m of lop.items || []) if (!HANG.has(m.p)) HANG.set(m.p, m);
const PHIEU = new Map(Object.entries(X.phieu || {}).map(([p, v]) => [+p, +v]));
const VN = 7 * 3600e3, VINH_VIEN = 0, TRAN = 2100000000 * 1000;

const loi = (msg) => { throw Object.assign(new Error(msg), { code: 400 }); };
const ngay0 = (t) => Date.parse(new Date(t + VN).toISOString().slice(0, 10) + "T00:00:00Z") - VN; // 0 giờ hôm nay (giờ Việt Nam)
const thuHai = (t) => { const d = new Date(t + VN).getUTCDay(); return ngay0(t) + (((8 - d) % 7) || 7) * 86400e3; }; // 0 giờ thứ Hai tới
const tuanCua = (t) => new Date(thuHai(t) - 7 * 86400e3 + VN).toISOString().slice(0, 10); // ngày thứ Hai đầu tuần này
const soNgay = (v) => { const s = String(v); return Date.parse(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T00:00:00Z`) - VN; }; // YYYYMMDD
const soGio = (v) => { const s = String(v).padStart(10, "0"); return Date.parse(`20${s.slice(0, 2)}-${s.slice(2, 4)}-${s.slice(4, 6)}T${s.slice(6, 8)}:${s.slice(8, 10)}:00Z`) - VN; }; // YYMMDDhhmm
const conHan = (v, t = Date.now()) => v === VINH_VIEN || (+v > t);

// hạn khi dùng thẻ it lúc t (ms; 0 = vĩnh viễn)
function hanThe(it, t = Date.now()) {
  if (CH.vinhVien) return VINH_VIEN; // chế độ thử (anh Khoai 11/12 "fix toàn bộ vĩnh viễn"): mọi thẻ mở khóa vĩnh viễn
  const v = +it.hetV || 0;
  switch (it.het) {
    case "": case undefined: case null: return VINH_VIEN;
    case "Second": return Math.min(TRAN, t + v * 1000);
    case "Days": return Math.min(TRAN, t + v * 86400e3);
    case "Month": { const d = new Date(t + VN); d.setUTCMonth(d.getUTCMonth() + (v || 1)); return d.getTime() - VN; }
    case "Date": return soNgay(v);
    case "Week": return thuHai(t);
    default: return Math.min(TRAN, t + v * 1000);
  }
}

// chuẩn hóa + bỏ món hết hạn (mặc món hết hạn thì cởi)
function chuan(h) {
  const S = (h.xoyoNt = h.xoyoNt && typeof h.xoyoNt === "object" ? h.xoyoNt : {});
  S.diem = Math.max(0, Math.floor(+S.diem || 0));
  for (const k of ["so", "ngua", "halo", "mac", "an", "mua"]) if (!S[k] || typeof S[k] !== "object") S[k] = {};
  const t = Date.now();
  if (CH.vinhVien) for (const k of ["so", "ngua", "halo"]) for (const id of Object.keys(S[k])) S[k][id] = VINH_VIEN; // chế độ thử: món đã có (kể cả đã hết hạn) thành vĩnh viễn
  for (const [k, M] of [["so", CFG], ["ngua", NGUA], ["halo", HALO]])
    for (const id of Object.keys(S[k])) if (!M.has(+id) || !conHan(S[k][id], t)) delete S[k][id];
  const coi = (o, ok) => { if (S.mac[o] && !ok(S.mac[o])) delete S.mac[o]; };
  coi("body", (id) => S.so[id] != null && (CFG.get(+id) || {}).part === "body");
  coi("head", (id) => S.so[id] != null && (CFG.get(+id) || {}).part === "head");
  coi("mask", (id) => S.so[id] != null && (CFG.get(+id) || {}).loai === "mask");
  coi("medal", (id) => S.so[id] != null && (CFG.get(+id) || {}).loai === "medal");
  coi("horse", (id) => S.ngua[id] != null);
  coi("halo", (id) => S.halo[id] != null);
  return S;
}

// Mị Lực (魅力) / Danh Vọng (名望): tổng của mọi ngoại trang còn hạn; bậc theo charmLv / renownLv
function tinh(S) {
  let mi = 0, dv = 0;
  for (const id of Object.keys(S.so)) { const c = CFG.get(+id); if (c) { mi += c.charm | 0; dv += c.renown | 0; } }
  for (const id of Object.keys(S.ngua)) { const c = NGUA.get(+id); if (c) { mi += c.charm | 0; dv += c.renown | 0; } }
  for (const id of Object.keys(S.halo)) { const c = HALO.get(+id); if (c) { mi += c.charm | 0; dv += c.renown | 0; } }
  let capMi = 0, capDv = 0;
  X.charmLv.forEach((r, i) => { if (mi >= r[0]) capMi = i + 1; });
  X.renownLv.forEach((r, i) => { if (dv >= r[0]) capDv = i + 1; });
  const a = capMi ? X.charmLv[capMi - 1] : [0, 0, 0], b = capDv ? X.renownLv[capDv - 1] : [0, 0, 0, 0];
  // chỉ số: Mị Lực -> sinh lực / nội lực tối đa; Danh Vọng -> bỏ qua kháng tính % / kháng hút % / tăng hiệu quả kỹ năng % (trình duyệt cộng — itemdb.js)
  return { mi, dv, capMi, capDv, cs: { hp: a[1] | 0, mp: a[2] | 0, boQuaKhang: b[1] | 0, khangHut: b[2] | 0, kyNang: b[3] | 0 } };
}

// trao 1 thẻ (đã chọn được — mua / dùng / quà): trả về danh sách tên đã mở khóa. Luật hạn như mô tả đầu tệp
function trao(S, it, t = Date.now()) {
  const het = hanThe(it, t);
  if (het !== VINH_VIEN && het <= t) loi(`${it.n}: thẻ đã quá hạn dùng`);
  const dich = it.loai === "horse" ? [["ngua", it.ngua, NGUA]] : it.loai === "halo" ? [["halo", it.halo, HALO]] : (it.ids || []).map((id) => ["so", id, CFG]);
  if (!dich.length || dich.some(([, id, M]) => !M.has(id))) loi(`${it.n}: dữ liệu ngoại trang không có`);
  const duoc = dich.filter(([k, id]) => { const cu = S[k][id]; if (cu == null) return true; if (cu === VINH_VIEN) return false; return het === VINH_VIEN || het > cu + 60e3; });
  if (!duoc.length) loi(dich.every(([k, id]) => S[k][id] === VINH_VIEN) ? `Đã sở hữu vĩnh viễn ${it.n.replace(/\s*\(.*\)$/, "")} — không cần dùng thêm` : `Hạn ngoại trang đang có dài hơn — hạn không cộng dồn, không dùng được ${it.n}`);
  for (const [k, id] of duoc) S[k][id] = het;
  return { ten: duoc.map(([, id, M]) => M.get(id).n), het };
}

// CheckCanSell: món đang bày không (giờ hiện/ẩn YYMMDDhhmm, ngày hiện/ẩn trong tháng)
function dangBan(m, t = Date.now()) {
  if (!m || !(+m.gia > 0)) return false;
  if (CH.boQuaHanShop) return true;
  if (m.hien && t < soGio(m.hien)) return false;
  if (m.an && t >= soGio(m.an)) return false;
  const ng = new Date(t + VN).getUTCDate();
  if (m.hienNgay && ng < +m.hienNgay) return false;
  if (m.anNgay && ng >= +m.anNgay) return false;
  return true;
}

// ---- quà tặng chờ nhận (người nhận chưa vào game): du-lieu/xoyo-qua.json { tênNv: [{ p, tu, luc }] } ----
const QUA_F = path.join(D.ROOT, "xoyo-qua.json");
const docQua = () => { try { return JSON.parse(fs.readFileSync(QUA_F, "utf8")) || {}; } catch { return {}; } };
const ghiQua = (Q) => { try { fs.writeFileSync(QUA_F, JSON.stringify(Q)); } catch (e) { console.error("XOYO quà:", e.message); } };
function nhanQua(h, S) {
  const Q = docQua(), L = Q[h.name]; if (!Array.isArray(L) || !L.length) return [];
  const tin = [];
  for (const q of L) { const it = ITEM.get(q.p); if (!it) continue; try { const r = trao(S, it); tin.push(`${q.tu} tặng bạn ${it.n}: mở khóa ${r.ten.join(", ")}`); } catch (e) { tin.push(`${q.tu} tặng bạn ${it.n} — ${e.message}`); } }
  delete Q[h.name]; ghiQua(Q);
  return tin;
}
function timNv(ten) { for (const tk of D.dsTk()) for (const h of tk.nv || []) if (h && h.name === ten) return h; return null; }

// ---- xếp hạng Mị Lực tuần: 0 giờ thứ Hai chốt bảng tuần trước, 10 hạng đầu nhận huân chương tới thứ Hai sau ----
const BXH_F = path.join(D.ROOT, "xoyo-bxh.json");
let BXH = (() => { try { return JSON.parse(fs.readFileSync(BXH_F, "utf8")); } catch { return { tuan: "", top: [] }; } })();
let bxhLuc = 0, bxhNay = [];
function bangHienTai() {
  if (Date.now() - bxhLuc < 60e3) return bxhNay;
  const L = [];
  for (const tk of D.dsTk()) (tk.nv || []).forEach((h, o) => {
    if (!h || !h.name || tk.admin || !h.xoyoNt) return;
    const t = tinh(chuanTam(h.xoyoNt)); if (t.mi > 0) L.push({ key: tk.ten + "|" + o, ten: h.name, mi: t.mi, dv: t.dv });
  });
  L.sort((a, b) => b.mi - a.mi || b.dv - a.dv || a.ten.localeCompare(b.ten));
  bxhNay = L.slice(0, 50); bxhLuc = Date.now();
  return bxhNay;
}
function chuanTam(S0) { const h = { xoyoNt: JSON.parse(JSON.stringify(S0)) }; return chuan(h); } // không sửa nhân vật người khác
function chotTuan() {
  const tuan = tuanCua(Date.now());
  if (BXH.tuan === tuan) return BXH;
  bxhLuc = 0;
  // lần đầu bật tính năng (chưa có tuần nào): chỉ ghi tuần, không phát huân chương theo bảng chưa đủ 1 tuần
  BXH = { tuan, top: BXH.tuan ? bangHienTai().slice(0, 10).map((r, i) => ({ ...r, hang: i + 1 })) : [] };
  try { fs.writeFileSync(BXH_F, JSON.stringify(BXH)); } catch (e) { console.error("XOYO bxh:", e.message); }
  return BXH;
}
const huanCua = (hang) => { for (const [toi, id] of CH.huanChuong) if (hang <= toi) return id; return 0; };
function nhanHuan(S, key) {
  const B = chotTuan(); if (!B.tuan || S.huanTuan === B.tuan) return null;
  S.huanTuan = B.tuan;
  const r = B.top.find((x) => x.key === key); if (!r) return null;
  const id = huanCua(r.hang); if (!CFG.has(id)) return null;
  const het = thuHai(Date.now()), cu = S.so[id];
  if (cu !== VINH_VIEN && !(cu > het)) S.so[id] = het;
  return `Mị Lực tuần trước hạng ${r.hang}: nhận huân chương ${CFG.get(id).n} tới 0 giờ thứ Hai tới`;
}

// gửi trình duyệt (api.js nvCua). lk: mã kiểu dáng đang mặc (itemdb.js looksOf đè — ngựa chỉ khi đang cưỡi ngựa thật)
function gui(h) {
  const S = chuan(h), lk = apLooks(h, { horse: 1 }); if (lk.horse === 1) delete lk.horse;
  // mặt nạ hóa thân (NpcResType — world.js maskResOf), vòng sáng (tấm hình — danhhieu.js), huân chương (tấm hình + chỉ số — itemdb.js)
  const an = S.an || {}, m = S.mac || {};
  const mk = !an.mask && m.mask && CFG.get(+m.mask); if (mk && mk.res) lk.mask = mk.res;
  const hl = !an.halo && m.halo && HALO.get(+m.halo); if (hl && hl.gfx) lk.halo = { id: hl.id, ...hl.gfx };
  const md = !an.medal && m.medal && CFG.get(+m.medal); if (md && md.gfx) lk.medal = { id: md.id, ...md.gfx, attr: md.attr || [] };
  return Object.assign(S, tinh(S), { lk, thuNghiem: CH.thuNghiem ? 1 : 0 });
} // ghi luôn vào h.xoyoNt: lúc vào game trình duyệt có ngay

// mã kiểu dáng XOYO đè lên kiểu dáng Node (do.js kieuDang, itemdb.js looksOf) — chỉ khi mặc ở tab XOYO và không ẩn
function apLooks(h, L) {
  const S = h && h.xoyoNt; if (!S || !S.mac) return L;
  const an = S.an || {}, t = Date.now(), co = (k, id) => id && S[k] && conHan(S[k][id], t);
  const b = S.mac.body, hd = S.mac.head, ng = S.mac.horse;
  if (!an.body && co("so", b) && CFG.get(+b)) L.armor = CFG.get(+b).look;
  if (!an.head && co("so", hd) && CFG.get(+hd)) L.helm = CFG.get(+hd).look;
  if (!an.horse && L.horse > 0 && co("ngua", ng) && NGUA.get(+ng)) L.horse = NGUA.get(+ng).look; // chỉ đổi hình khi đang cưỡi ngựa thật
  return L;
}

// dùng thẻ trong túi (do.js dungVat — dung.loai "xoyoNt"): thẻ ngoại trang / ngựa / vòng sáng, phiếu Điểm Quà
function dungThe(h, D0) {
  const S = chuan(h), p = +D0.p, it = ITEM.get(p);
  if (PHIEU.has(p)) { S.diem += PHIEU.get(p); return { msg: `Nhận ${PHIEU.get(p).toLocaleString("vi-VN")} Điểm Quà (Ngoại trang XOYO) — hiện có ${S.diem.toLocaleString("vi-VN")}` }; }
  if (!it) loi("Thẻ ngoại trang XOYO không có trong dữ liệu");
  const r = trao(S, it);
  return { msg: `Mở khóa ngoại trang XOYO: ${r.ten.join(", ")} — ${r.het === VINH_VIEN ? "vĩnh viễn" : "tới " + new Date(r.het + VN).toISOString().slice(0, 16).replace("T", " ")}. Mặc ở tab XOYO (Ngoại trang)` };
}

const MAC = { body: "so", head: "so", mask: "so", medal: "so", horse: "ngua", halo: "halo" };
function lam(h, b, tk) {
  const S = chuan(h), viec = String(b.viec || "xem"), tin = [];
  const key = tk ? tk.ten + "|" + (b.o | 0) : "";
  tin.push(...nhanQua(h, S));
  if (key) { const m = nhanHuan(S, key); if (m) tin.push(m); }
  switch (viec) {
    case "xem": break;
    case "mua": { // giỏ hàng: [{ p, cho? }] tối đa gioToiDa món; cho = tên nhân vật nhận quà
      const gio = Array.isArray(b.gio) ? b.gio.slice(0, 50) : [];
      if (!gio.length) loi("Giỏ hàng trống");
      if (gio.length > (CH.gioToiDa | 0 || 10)) loi(`Mỗi lần mua tối đa ${CH.gioToiDa} món`);
      const thu = { so: { ...S.so }, ngua: { ...S.ngua }, halo: { ...S.halo } }, nguoi = new Map();
      let tong = 0;
      for (const g of gio) {
        const p = +g.p, it = ITEM.get(p), m = CH.thuNghiem ? (it ? { gia: 0 } : null) : HANG.get(p); // thuNghiem: mọi thẻ, miễn phí (anh Khoai 11/12 "bỏ giá để test")
        if (!m || !it || (!CH.thuNghiem && !dangBan(m))) loi("Món này không còn bày bán");
        if (m.soLan > 0 && ((S.mua[p] | 0) + gio.filter((x) => +x.p === p).length) > m.soLan) loi(`${it.n}: đã đủ số lần mua`);
        const cho = String(g.cho || "").trim();
        if (cho && cho !== h.name) { if (!nguoi.has(cho)) nguoi.set(cho, timNv(cho)); if (!nguoi.get(cho)) loi(`Không có nhân vật tên ${cho}`); }
        else trao(thu, it); // tự mua: thử mở khóa trước (đã vĩnh viễn / hạn dài hơn thì báo, không trừ điểm)
        tong += +m.gia;
      }
      if (S.diem < tong) loi(`Không đủ Điểm Quà: cần ${tong.toLocaleString("vi-VN")}, đang có ${S.diem.toLocaleString("vi-VN")}`);
      S.diem -= tong;
      const Q = nguoi.size ? docQua() : null;
      for (const g of gio) {
        const p = +g.p, it = ITEM.get(p), cho = String(g.cho || "").trim();
        S.mua[p] = (S.mua[p] | 0) + 1;
        if (cho && cho !== h.name) { (Q[cho] = Q[cho] || []).push({ p, tu: h.name, luc: Date.now() }); tin.push(`Đã gửi ${it.n} tặng ${cho}`); }
        else { const r = trao(S, it); tin.push(`Mở khóa ${r.ten.join(", ")}`); }
      }
      if (Q) ghiQua(Q);
      tin.unshift(`Đã mua ${gio.length} món — trừ ${tong.toLocaleString("vi-VN")} Điểm Quà`);
      break;
    }
    case "mac": { // { loai: body|head|mask|medal|horse|halo, id } — id 0 = cởi
      const o = String(b.loai), k = MAC[o]; if (!k) loi("Ô ngoại trang không đúng");
      const id = b.id | 0;
      if (!id) { delete S.mac[o]; break; }
      if (!conHan(S[k][id])) loi("Chưa sở hữu ngoại trang này (hoặc đã hết hạn)");
      if (k === "so") { const c = CFG.get(id); if (!c || (o === "body" || o === "head" ? c.part !== o : c.loai !== o)) loi("Ngoại trang không mặc được ở ô này"); }
      S.mac[o] = id; delete S.an[o];
      break;
    }
    case "an": { const o = String(b.loai); if (!MAC[o]) loi("Ô ngoại trang không đúng"); if (b.an) S.an[o] = 1; else delete S.an[o]; break; }
    case "doiXu": {
      if (!CH.doiXu || !CH.doiXu.bat) loi("Chưa mở đổi Xu lấy Điểm Quà");
      const n = Math.floor(+b.xu || 0); if (!(n > 0) || n > 1e7) loi("Số Xu không hợp lệ");
      if ((h.xu | 0) < n) loi("Không đủ Xu");
      h.xu = (h.xu | 0) - n; const d = Math.floor(n * (+CH.doiXu.ty || 1)); S.diem += d;
      tin.push(`Đổi ${n.toLocaleString("vi-VN")} Xu lấy ${d.toLocaleString("vi-VN")} Điểm Quà`);
      break;
    }
    case "bxh": return { ok: 1, tin, xoyo: gui(h), bxh: { tuan: tuanCua(Date.now()), nay: bangHienTai().slice(0, 20).map(({ key, ...r }) => r), truoc: BXH.top.map(({ key, ...r }) => r) } };
    default: loi("Việc không đúng");
  }
  return { ok: 1, tin, xoyo: gui(h) };
}

module.exports = { lam, gui, apLooks, dungThe, chuan, tinh, hanThe, trao, dangBan, X, CH, _noi: { thuHai, tuanCua, soNgay, soGio, huanCua } };
