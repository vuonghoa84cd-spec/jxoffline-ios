// Đo hiệu năng ngay trên máy người chơi (rà soát 13/12 — anh Khoai: "tối ưu trên điện thoại dọc và ngang, tìm nguyên nhân").
// Máy thử không có card đồ họa thật nên không đo được điện thoại; công cụ này chạy trên chính máy anh: đứng yên ~40 giây, lần lượt ẨN TẠM từng
// lớp hình (nền bản đồ, nhà / cây, hiệu ứng, tên, ngày đêm / thời tiết, lớp chữ 2D, giao diện, nửa độ nét) và đo số khung / giây + thời gian vẽ của mỗi lần.
// Lớp nào ẩn đi mà FPS tăng mạnh = lớp đó làm máy nặng. Xong thì hiện lại đủ như cũ (không đổi cài đặt gì) và gửi kết quả về máy chủ
// (may-chu/gm-test.js "hn" -> du-lieu/hieu-nang.jsonl) để đọc và sửa đúng chỗ.
//   DoHieuNang.chay(A) — A = ViemDe.api (main.js: world(), may() -> { gl2, DT, cv, dpr, rs, zoom })
import { Net } from "./net.js";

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
function doMot(w) {
  return new Promise((ok) => {
    const goc = w.draw; let n = 0, ve = 0;
    w.draw = function (...a) { const t = performance.now(); const r = goc.apply(this, a); ve += performance.now() - t; n++; return r; };
    const kc = []; let truoc = 0, chay = true;
    const raf = (t) => { if (truoc) kc.push(t - truoc); truoc = t; if (chay) requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    const t0 = performance.now();
    setTimeout(() => {
      chay = false; w.draw = goc;
      const s = (performance.now() - t0) / 1000; kc.sort((a, b) => a - b);
      const q = (p) => (kc.length ? +kc[Math.min(kc.length - 1, Math.floor(kc.length * p))].toFixed(1) : 0);
      ok({ fps: +(n / s).toFixed(1), ve: n ? +(ve / n).toFixed(2) : 0, p50: q(0.5), p95: q(0.95) });
    }, DO_MS);
  });
}

export const DoHieuNang = {
  dang: false,
  async chay(A) {
    if (this.dang) return;
    const w = A.world && A.world(); if (!w) return;
    this.dang = true;
    const m = (A.may && A.may()) || {}, hud = document.getElementById("hud"), dtEl = m.DT && m.DT.el, cv = m.cv;
    const bao = (t) => { try { A.P.hud.msg(t); } catch {} };
    bao("Đo hiệu năng: đứng yên khoảng 40 giây, màn hình sẽ ẩn / hiện từng lớp hình — đừng bấm gì.");
    const anGoc = w.anVe, mtGoc = w.veMoiTruong, rsGoc = m.rs || 1, kq = [];
    let rsDoi = false;
    const hoan = () => {
      w.anVe = anGoc; w.veMoiTruong = mtGoc;
      if (rsDoi && m.datRs) { m.datRs(rsGoc); rsDoi = false; }
      if (cv) cv.style.visibility = ""; if (hud) hud.style.visibility = ""; if (dtEl) dtEl.style.visibility = "";
    };
    try {
      for (const [ten, c] of BUOC) {
        hoan();
        if (c && c.an) w.anVe = { ...(anGoc || {}), ...c.an };
        if (c && c.moiTruong) w.veMoiTruong = () => {};
        if (c && c.an2d && cv) cv.style.visibility = "hidden";
        if (c && c.rs && m.datRs) { m.datRs(c.rs); rsDoi = true; } // nửa độ nét: FPS tăng mạnh = card đồ họa không kịp tô điểm ảnh
        if (c && c.hud) { if (hud) hud.style.visibility = "hidden"; if (dtEl) dtEl.style.visibility = "hidden"; }
        await new Promise((r) => setTimeout(r, CHO_MS));
        kq.push({ ten, ...(await doMot(w)) });
      }
    } finally { hoan(); this.dang = false; }
    const may = thongTinMay(A), goc = kq[0].fps || 1;
    const dong = kq.map((r) => `${r.ten}: ${r.fps}${r.ten.startsWith("Bình") ? " FPS" : ` (${r.fps >= goc ? "+" : ""}${Math.round(((r.fps - goc) / goc) * 100)}%)`}`);
    // lưu trên máy (anh Khoai 13/12: đo xong tưởng tự gửi về — máy chủ bản cũ chưa nhận): giữ 8 lần đo gần nhất, lần nào chưa gửi được thì gửi lại sau
    const ds = docDs(); ds.push({ luc: Date.now(), may, kq, dong, gui: 0 }); ghiDs(ds.slice(-8));
    const daGui = await this.guiLai(A);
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
