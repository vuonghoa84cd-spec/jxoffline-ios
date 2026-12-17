// Đo hiệu năng ngay trên máy người chơi (rà soát 13/12 — anh Khoai: "tối ưu trên điện thoại dọc và ngang, tìm nguyên nhân").
// Máy thử không có card đồ họa thật nên không đo được điện thoại; công cụ này chạy trên chính máy anh: đứng yên ~40 giây, lần lượt ẨN TẠM từng
// lớp hình (nền bản đồ, nhà / cây, hiệu ứng, tên, ngày đêm / thời tiết, lớp chữ 2D, giao diện, nửa độ nét) và đo số khung / giây + thời gian vẽ của mỗi lần.
// Lớp nào ẩn đi mà FPS tăng mạnh = lớp đó làm máy nặng. Xong thì hiện lại đủ như cũ (không đổi cài đặt gì) và gửi kết quả về máy chủ
// (may-chu/gm-test.js "hn" -> du-lieu/hieu-nang.jsonl) để đọc và sửa đúng chỗ.
//   DoHieuNang.chay(A) — A = ViemDe.api (main.js: world(), may() -> { gl2, DT, cv, dpr, rs, zoom })
import { DEM_SPR } from "../char/jx-char.js"; // đếm số lần giải mã tấm nhân vật (17/12)
import { Net } from "./net.js";
import { TongKim } from "./tongkim.js";

const DO_MS = 3500, CHO_MS = 700;
const BUOC = [
  ["Bình thường", null],
  ["Ẩn nền bản đồ", { an: { nen: 1 } }],
  ["Ẩn nhà / cây", { an: { vat: 1 } }],
  ["Ẩn hiệu ứng võ công", { an: { fx: 1 } }],
  ["Ẩn tên / thanh máu", { an: { ten: 1 } }],
  ["Tắt ngày đêm / thời tiết", { moiTruong: 1 }],
  ["Ẩn lớp chữ 2D", { an2d: 1 }],
  ["Ẩn giao diện (HUD)", { hud: 1 }],
  ["Vẽ nửa độ nét (chỉ để đo)", { rs: 0.5 }],
  ["Bình thường (lần 2)", null],
];

function thongTinMay(A) {
  const m = (A.may && A.may()) || {}, o = { ua: navigator.userAgent, dpr: devicePixelRatio, man: [screen.width, screen.height], vp: [innerWidth, innerHeight],
    nhan: navigator.hardwareConcurrency || 0, ram: navigator.deviceMemory || 0, gl2: !!(m.gl2 && m.gl2.ok), dprVe: m.dpr, rs: m.rs, zoom: m.zoom,
    canvas: m.cv ? [m.cv.width, m.cv.height] : null, khung: m.DT && m.DT.on ? m.DT.khung | 0 : null, dt: !!(m.DT && m.DT.on), ngang: !!document.body.classList.contains("dt-ngang") };
  try {
    const c = m.gl2 && m.gl2.gl, ext = c && c.getExtension("WEBGL_debug_renderer_info");
    if (ext) o.gpu = c.getParameter(ext.UNMASKED_RENDERER_WEBGL);
  } catch {}
  return o;
}

// đo trong DO_MS: số khung thật sự vẽ (đếm world.draw) + thời gian JS của world.draw + khoảng cách khung (p50 / p95)
// + (17/12 — anh Khoai "tối ưu Tống Kim / đông quái"): thời gian logic (world.update), số lần gọi card / hình mỗi khung, số ảnh đang giữ
// trên card, số lần nạp ảnh lên card / xóa khỏi card trong lúc đo (nạp lại liên tục giữa trận = card thiếu chỗ -> giật)
function doMot(w, g) {
  return new Promise((ok) => {
    const goc = w.draw, gocU = w.update; let n = 0, ve = 0, lg = 0, dc = 0, spr = 0;
    w.draw = function (...a) { const t = performance.now(); const r = goc.apply(this, a); ve += performance.now() - t; n++; if (g && g.ok) { dc += g.stats.drawCalls; spr += g.stats.sprites; } return r; };
    w.update = function (...a) { const t = performance.now(); const r = gocU.apply(this, a); lg += performance.now() - t; return r; };
    const nap0 = g ? g.stats.napTong | 0 : 0, xoa0 = g ? g.stats.xoaTong | 0 : 0; const giai0 = DEM_SPR.giai;
    const kc = []; let truoc = 0, chay = true;
    const raf = (t) => { if (truoc) kc.push(t - truoc); truoc = t; if (chay) requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    const t0 = performance.now();
    setTimeout(() => {
      chay = false; w.draw = goc; w.update = gocU;
      const s = (performance.now() - t0) / 1000; kc.sort((a, b) => a - b);
      const q = (p) => (kc.length ? +kc[Math.min(kc.length - 1, Math.floor(kc.length * p))].toFixed(1) : 0);
      const r = { fps: +(n / s).toFixed(1), ve: n ? +(ve / n).toFixed(2) : 0, logic: n ? +(lg / n).toFixed(2) : 0, p50: q(0.5), p95: q(0.95) };
      if (g && g.ok) Object.assign(r, { dc: n ? Math.round(dc / n) : 0, spr: n ? Math.round(spr / n) : 0, anh: g.stats.textures | 0, tran: g.stats.tran | 0, trang: g.stats.trang | 0, mb: g.stats.mb | 0,
        nap: (g.stats.napTong | 0) - nap0, xoa: (g.stats.xoaTong | 0) - xoa0, giai: DEM_SPR.giai - giai0 });
      ok(r);
    }, DO_MS);
  });
}
// bài Tống Kim (chỉ quản trị — /api/tong-kim-qt): mở bãi thử ngay chỗ đứng, mỗi phe SO_BOT bot, đợi bot vào trận rồi đo vài lớp; xong thì hủy bãi thử
const SO_BOT = 60, CHO_TK_MS = 9000;
const BUOC_TK = [
  ["Tống Kim 60 bot", null],
  ["TK: ẩn hiệu ứng võ công", { an: { fx: 1 } }],
  ["TK: ẩn tên / thanh máu", { an: { ten: 1 } }],
  ["TK: tắt ngày đêm / thời tiết", { moiTruong: 1 }],
  ["TK: vẽ nửa độ nét", { rs: 0.5 }],
  ["Tống Kim 60 bot (lần 2)", null],
];
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));

export const DoHieuNang = {
  dang: false,
  async chay(A) { return this._chay(A, BUOC, "thuong"); },
  // Tống Kim 60 bot mỗi phe (anh Khoai 17/12): chỉ tài khoản quản trị (mở bãi thử Tống Kim)
  async chayTk(A) {
    if (this.dang) return;
    const w = A.world && A.world(), bao = (t) => { try { A.P.hud.msg(t); } catch {} };
    if (!w) return;
    if (!(Net.me && Net.me.admin)) return bao("Bài đo Tống Kim cần tài khoản quản trị (mở bãi thử Tống Kim).");
    if (TongKim.mo) return bao("Đang có Tống Kim / bãi thử — đợi xong rồi đo.");
    const x = Math.round(w.player.x), y = Math.round(w.player.y), bai = w.zone.id;
    try { await Net.tongKimQt({ viec: "mo", bai, trai: [[x - 350, y], [x + 350, y]], soBot: SO_BOT, tri: 3 }); }
    catch (e) { return bao("Không mở được bãi thử Tống Kim: " + e.message); }
    bao(`Đo Tống Kim: đã mở bãi thử ${SO_BOT} bot mỗi phe ngay chỗ anh đứng — đứng yên khoảng 40 giây, đừng bấm gì.`);
    try {
      for (let i = 0; i < 30 && !TongKim.laTo(); i++) await ngu(500); // đợi máy vào trận
      await ngu(CHO_TK_MS); // đợi bot chạy tới giữa trận đánh nhau
      const hien = await this._chay(A, BUOC_TK, "tk", { chu: TongKim.laChu() ? 1 : 0, bai, hoan: 1 });
      try { await Net.tongKimQt({ viec: "huy" }); } catch {}
      await ngu(2500);
      if (typeof hien === "function") hien();
    } finally { if (TongKim.mo) try { await Net.tongKimQt({ viec: "huy" }); } catch {} }
  },
  async _chay(A, buoc, loai, them) {
    if (this.dang) return;
    const w = A.world && A.world(); if (!w) return;
    this.dang = true;
    const m = (A.may && A.may()) || {}, hud = document.getElementById("hud"), dtEl = m.DT && m.DT.el, cv = m.cv;
    const bao = (t) => { try { A.P.hud.msg(t); } catch {} };
    if (loai !== "tk") bao("Đo hiệu năng: đứng yên khoảng 40 giây, màn hình sẽ ẩn / hiện từng lớp hình — đừng bấm gì.");
    const anGoc = w.anVe, mtGoc = w.veMoiTruong, rsGoc = m.rs || 1, kq = [];
    let rsDoi = false;
    const hoan = () => {
      w.anVe = anGoc; w.veMoiTruong = mtGoc;
      if (rsDoi && m.datRs) { m.datRs(rsGoc); rsDoi = false; }
      if (cv) cv.style.visibility = ""; if (hud) hud.style.visibility = ""; if (dtEl) dtEl.style.visibility = "";
    };
    try {
      for (const [ten, c] of buoc) {
        hoan();
        if (c && c.an) w.anVe = { ...(anGoc || {}), ...c.an };
        if (c && c.moiTruong) w.veMoiTruong = () => {};
        if (c && c.an2d && cv) cv.style.visibility = "hidden";
        if (c && c.rs && m.datRs) { m.datRs(c.rs); rsDoi = true; } // nửa độ nét: FPS tăng mạnh = card đồ họa không kịp tô điểm ảnh
        if (c && c.hud) { if (hud) hud.style.visibility = "hidden"; if (dtEl) dtEl.style.visibility = "hidden"; }
        await new Promise((r) => setTimeout(r, CHO_MS));
        kq.push({ ten, ...(await doMot(w, m.gl2)) });
      }
    } finally { hoan(); this.dang = false; }
    const may = { ...thongTinMay(A), loai, ...(them ? { chu: them.chu, bai: them.bai } : {}) }, goc = kq[0].fps || 1;
    const laGoc = (r) => r.ten.startsWith("Bình") || r.ten.startsWith("Tống Kim");
    const dong = kq.map((r) => `${r.ten}: ${r.fps}${laGoc(r) ? ` FPS · logic ${r.logic} ms · vẽ ${r.ve} ms${r.dc != null ? ` · ${r.dc} lần gọi card · ảnh trên card ${r.anh}/${r.tran}${r.mb ? ` (${r.mb} MB)` : ""}${r.trang ? ` + ${r.trang} trang` : ""} · nạp ${r.nap} / xóa ${r.xoa}${r.giai != null ? ` · giải mã SPR ${r.giai}` : ""}` : ""}` : ` (${r.fps >= goc ? "+" : ""}${Math.round(((r.fps - goc) / goc) * 100)}%)`}`);
    if (loai === "tk") dong.unshift(may.chu ? "Máy này là chủ trận (đang chạy não bot)" : "Máy này không phải chủ trận");
    // lưu trên máy (anh Khoai 13/12: đo xong tưởng tự gửi về — máy chủ bản cũ chưa nhận): giữ 8 lần đo gần nhất, lần nào chưa gửi được thì gửi lại sau
    const ds = docDs(); ds.push({ luc: Date.now(), may, kq, dong, gui: 0 }); ghiDs(ds.slice(-8));
    const daGui = await this.guiLai(A);
    if (them && them.hoan) return () => this.hien(A, ds[ds.length - 1], daGui); // Tống Kim: hiện sau khi đóng bãi thử (rời trận đóng mất hộp thoại)
    this.hien(A, ds[ds.length - 1], daGui);
  },
  // gửi các lần đo chưa gửi; trả true nếu không còn lần nào chờ
  async guiLai(A) {
    const ds = docDs(); let con = 0;
    for (const d of ds) {
      if (d.gui) continue;
      try { const j = await Net.viemDe(((A && A.hero && A.hero()) || {}).slot | 0, { hd: "gmt", viec: "hn", kq: { may: d.may, kq: d.kq, luc: d.luc } }); if (j && j.daGhi) d.gui = 1; else con++; } catch { con++; }
    }
    ghiDs(ds); return !con;
  },
  hien(A, d, daGui) {
    if (!d) { try { A.P.hud.msg("Chưa có lần đo nào được lưu trên máy này."); } catch {} return; }
    const may = d.may || {}, gio = new Date(d.luc).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) + " " + new Date(d.luc).toLocaleDateString("vi-VN");
    const t = `<color=yellow>Kết quả đo hiệu năng<color> lúc ${gio} — ${daGui || d.gui ? "đã gửi về máy chủ" : "đã lưu trên máy, sẽ tự gửi khi máy chủ cập nhật"}<enter>${(d.dong || []).join("<enter>")}<enter>Màn ${(may.vp || []).join("×")}, vẽ ${may.canvas ? may.canvas.join("×") : "?"} điểm${may.gpu ? `, ${may.gpu}` : ""}`;
    try {
      const N = A.NPCD && A.NPCD(), ds = docDs(), i = ds.findIndex((x) => x.luc === d.luc);
      const nut = [];
      if (i > 0) nut.push(["« Lần đo trước", () => this.hien(A, ds[i - 1], 0)]);
      nut.push(["Đóng", null]);
      if (N) N.choose("msgsel", "InfoText", A.richText(t, "", "Đo hiệu năng"), nut);
      else A.P.hud.msg((d.dong || []).join(" · "));
    } catch {}
  },
  // Cẩm Nang: xem lại lần đo gần nhất (+ thử gửi lại lần chưa gửi)
  async xem(A) { const ok = await this.guiLai(A); const ds = docDs(); this.hien(A, ds[ds.length - 1], ok && ds.length); },
};
const KHOA_LS = "vl-hieu-nang";
function docDs() { try { const x = JSON.parse(localStorage.getItem(KHOA_LS) || "[]"); return Array.isArray(x) ? x : []; } catch { return []; } }
function ghiDs(ds) { try { localStorage.setItem(KHOA_LS, JSON.stringify(ds)); } catch {} }
