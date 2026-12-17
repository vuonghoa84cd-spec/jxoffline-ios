// Khung trò chơi các hoạt động XOYO / JX 9.0 không có bản đồ riêng (anh Khoai 11/12/2026: "đồng ý làm 10 thứ bạn đề xuất"):
//   MocNhanHang — Mộc Nhân Hạng (木人巷): đứng giữa sân, chọn nỏ pháo 7 cấp bắn quái chạy vòng quanh (máy chủ: may-chu/moc-nhan-hang.js).
// Máy chủ trả { moUi: "mnh", mnh } qua /api/viem-de { hd } (viemde.js xuLy gọi HdXoyo.moUi). Vẽ quái bằng kho hình NPC của game (P.npc — enemy179 Mộc nhân).
import { Net } from "./net.js";
import { dirOf } from "../dir.js";
import { DoHieuNang } from "./dohieunang.js"; // đo hiệu năng trên máy người chơi (rà soát 13/12)
import { XoyoUi, esc } from "./xoyoui.js"; // khung theo giao diện gốc XOYO (14/12)
import { ThanhTuu } from "./thanhtuu.js"; // Thành Tựu (phần 5 — anh Khoai 11/12)
import { DanhHiep } from "./danhhiep.js"; // Danh Hiệp — khung giao diện XOYO (anh Khoai 14/12)
import { KinhMach } from "./kinhmach.js"; // Kinh mạch (F3 + 4 mạch mở rộng thống nhất)
import { PhiPhong } from "./phiphong.js"; // Phi phong + Thiên Cang Phù — khung XOYO (14/12)
import { NungLuyen } from "./nungluyen.js"; // Nung luyện Văn Cương — khung XOYO (14/12)
import { HuyenKim } from "./huyenkim.js"; // Huyền Kim · Bạch Kim — khung XOYO (14/12)
import { AnhHungThap } from "./anhhungthap.js"; // Anh Hùng Tháp — khung XOYO (14/12)
import { NguHanhTran } from "./nguhanh.js"; // Ngũ Hành Trận — khung XOYO (14/12)
import { LenhBai } from "./lenhbai.js"; // Bộ lệnh bài — khung XOYO (14/12)
import { MonKhach } from "./monkhach.js"; // Môn Khách — khung XOYO (14/12)
import { ThuCungUi } from "./thucung.js";
import { ThienTri } from "./thientri.js"; // Thiên Trì Mật Cảnh — bẫy, Khinh công tầng 1 (soát lại 5a, 17/12) // Bạn Đồng Hành — khung XOYO (14/12)

const so = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
const gioChu = (s) => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
const CSS = `
.hdx-top { display: flex; gap: 8px; align-items: center; justify-content: space-between; padding: 0 10px; background: rgba(14,10,6,.82); border: 1px solid #594424; box-sizing: border-box; font-size: 11px; white-space: nowrap; color: #f3ead7; }
.hdx-top b { color: #ffd54a; }
.hdx-cv { background: radial-gradient(ellipse at center, #3c3220 0%, #231b10 60%, #120d07 100%); border: 1px solid #594424; box-sizing: border-box; cursor: crosshair; }
.hdx-goi { background: rgba(14,10,6,.7); border: 1px solid #4a3a22; box-sizing: border-box; text-align: center; font-size: 11px; line-height: 20px; color: #b8a684; }
.hdn-modal { position: fixed; inset: 0; z-index: 952; display: none; align-items: center; justify-content: center; background: rgba(0,0,0,.55); font: 13.5px/18px var(--jx), Tahoma, sans-serif; color: #f3ead7; user-select: none; }
.hdn-modal.on { display: flex; }
.hdn-the .jnt-tab { padding: 3px 10px; border: 1px solid #594424; border-radius: 3px; background: #221a10; color: #d4c4a1; cursor: pointer; font: inherit; }
.hdn-the .jnt-tab.on { border-color: #ffd54a; color: #ffd54a; background: #3a2b16; }
.hdn-trang { padding: 10px 12px; height: 340px; max-height: calc(100vh - 150px); max-height: calc(100dvh - 150px); overflow: auto; box-sizing: border-box; } /* điện thoại ngang (rà soát 13/12) */
.hdn-bang { width: 100%; border-collapse: collapse; }
.hdn-bang td { padding: 4px 6px; border-bottom: 1px solid #3a2e1c; }
.hdn-bang tr.h td { color: #ffd54a; }
.hdn-bang tr.xong td { color: #7ee07e; }
.hdn-moc { display: flex; gap: 10px; }
.hdn-o { flex: 1; border: 1px solid #594424; border-radius: 4px; padding: 10px; display: flex; flex-direction: column; gap: 6px; align-items: center; text-align: center; background: #1d160d; }
.hdn-o.co { border-color: #ffd54a; } .hdn-o.da { opacity: .6; } .hdn-o b { color: #ffd54a; } .hdn-o i { color: #7ee07e; }
.hdn-ds { display: flex; flex-direction: column; gap: 6px; }
.hdn-dong { display: flex; gap: 8px; align-items: center; justify-content: space-between; border-bottom: 1px solid #3a2e1c; padding: 4px 0; }
.hdn-dong span { flex: 1; }
.hdn-o button, .hdn-dong button { padding: 3px 9px; border: 1px solid #7d6130; border-radius: 3px; background: #3b2416; color: #ffd54a; cursor: pointer; font: 12.5px/16px var(--jx), Tahoma, sans-serif; }
.hdn-o button:disabled, .hdn-dong button:disabled { opacity: .45; cursor: default; }
`;

export const MocNhanHang = {
  A: null, el: null, cv: null, st: null, lech: 0, sel: 0, mien: false, raf: 0, ping: 0, bay: [], chu: [], busy: false, an: new Set(),

  _dom() {
    if (this.el) return;
    if (!document.getElementById("hdx-css")) { const s = document.createElement("style"); s.id = "hdx-css"; s.textContent = CSS; document.head.appendChild(s); }
    const el = XoyoUi.khung("hdx-modal", 784, 536, 952);
    el.firstChild.innerHTML =
      XoyoUi.im("\\spr\\ui4\\主界面\\活动引导\\guide.spr", 0, 0, 0, { co: 1, w: 784, h: 536 })
      + XoyoUi.t(240, 7, 304, 20, "Mộc Nhân Hạng", { cls: "c", c: "rgb(255,217,78)", f: 14, lh: 20 })
      + XoyoUi.btn("\\spr\\ui4\\common\\关闭.spr", 754, 4, "", "close")
      + `<div class="a hdx-top" style="left:12px;top:36px;width:760px;height:30px"></div>`
      + `<canvas class="a hdx-cv" width="760" height="400" style="left:12px;top:70px;width:760px;height:400px"></canvas>`
      + `<div class="a hdx-no" style="left:12px;top:474px;width:760px;height:30px"></div>`
      + `<div class="a hdx-goi" style="left:12px;top:508px;width:760px;height:20px">Chọn nỏ rồi bấm quái để bắn (đúng cấp chịu lợi nhất). Đóng khung là rời hạng.</div>`;
    this.el = el; this.cv = el.querySelector("canvas");
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]"); if (!b || !b.dataset.act) return;
      const a = b.dataset.act;
      if (a === "close") return this.dong();
      if (a === "no") { this.sel = +b.dataset.n; this.mien = false; this.veNut(); }
      if (a === "mien") { this.mien = !this.mien; this.veNut(); }
    });
    this.cv.addEventListener("pointerdown", (e) => this.bam(e));
  },
  async mo(A, st) {
    this.A = A;
    await XoyoUi.tai().catch(() => null);
    this._dom(); this.nhan(st);
    this.el.classList.add("on"); this.el._co();
    if (!this.raf) { const f = () => { this.raf = requestAnimationFrame(f); this.ve(); }; this.raf = requestAnimationFrame(f); }
    clearInterval(this.ping); this.ping = setInterval(() => this.goi({ viec: "nhip" }, true), 20000);
  },
  dong(imLang) {
    if (!this.el || !this.el.classList.contains("on")) return;
    this.el.classList.remove("on"); cancelAnimationFrame(this.raf); this.raf = 0; clearInterval(this.ping); this.ping = 0;
    if (!imLang) this.goi({ viec: "ra" }, true);
  },
  nhan(st) {
    if (!st) return;
    this.st = st; this.lech = st.gio - Date.now();
    for (const id of [...this.an]) if (!st.san.some((m) => m[0] === id)) this.an.delete(id);
    this.veTop(); this.veNut();
  },
  async goi(b, im) {
    const A = this.A, h = A && A.hero(); if (!h) return null;
    try {
      const j = await Net.viemDe(h.slot | 0, { hd: "mnh", ...b });
      A.applyServer(j);
      for (const t of j.tin || []) A.P.hud.msg(String(t));
      if (j.mnh) this.nhan(j.mnh);
      if (j.het) { this.dong(true); }
      return j;
    } catch (e) { if (!im && e.ma !== "het-phien") A.P.hud.msg(e.message); return null; }
  },
  veTop() {
    const s = this.st; if (!s || !this.el) return;
    this.el.querySelector(".hdx-top").innerHTML = `<span>Cơ bản <b>${so(s.co)}</b></span><span>Thưởng <b>${so(s.diem)}</b></span><span>Nỏ MP <b>${s.mien}</b></span>`
      + `<span>Còn <b>${gioChu(s.con)}</b></span><span>KN chờ <b>${so(s.knCho)}</b></span><span>Tặng nỏ sau <b>${so(s.mienMoi - (s.tong % s.mienMoi))}</b>đ</span>`;
  },
  veNut() {
    const s = this.st; if (!s || !this.el) return;
    const co = s.co + s.diem, N4 = "\\spr\\ui4\\common\\大按钮四字.spr";
    let h = s.no.map((n, i) => {
      const sel = !this.mien && this.sel === i;
      return XoyoUi.btn(N4, i * 95, 2, `Nỏ ${i + 1} (${n[2]}đ)`, "no", i, {
        sel, off: co < n[2], f: 10, st: `white-space:nowrap;${sel ? "color:#fff3b0" : ""}`, tip: `${n[0]} · Uy lực ${n[1]} · Tốn ${n[2]} điểm`,
      });
    }).join("");
    h += XoyoUi.btn(N4, s.no.length * 95, 2, `Miễn phí (${s.mien})`, "mien", "", {
      sel: this.mien, off: !(s.mien > 0), f: 10, st: `white-space:nowrap;${this.mien ? "color:#fff3b0" : ""}`, tip: s.mienNo[0],
    });
    this.el.querySelector(".hdx-no").innerHTML = h;
  },
  // vị trí quái lúc t (giờ máy chủ): vòng elip quanh giữa sân
  viTri(m, t) {
    const W = this.cv.width, H = this.cv.height, cx = W / 2, cy = H / 2 + 20;
    const [, , a, v, r, t0] = m, g = a + v * Math.max(0, t - t0) / 1000;
    return { x: cx + Math.cos(g) * (W * 0.44) * r, y: cy + Math.sin(g) * (H * 0.40) * r, vx: -Math.sin(g) * v, vy: Math.cos(g) * v };
  },
  bam(e) {
    const s = this.st; if (!s || this.busy) return;
    const R = this.cv.getBoundingClientRect(), x = ((e.clientX - R.left) * this.cv.width) / R.width, y = ((e.clientY - R.top) * this.cv.height) / R.height, t = Date.now() + this.lech;
    let tot = null, d0 = 50;
    for (const m of s.san) { if (m[5] > t || this.an.has(m[0])) continue; const p = this.viTri(m, t), d = Math.hypot(p.x - x, p.y - 30 - y); if (d < d0) { d0 = d; tot = m; } }
    if (!tot) return;
    this.busy = true;
    const p = this.viTri(tot, t); this.bay.push({ x0: this.cv.width / 2, y0: this.cv.height / 2 + 10, x1: p.x, y1: p.y - 30, t: performance.now() });
    this.A.P.audio && this.A.P.audio.ui && this.A.P.audio.ui("click");
    this.goi(this.mien ? { viec: "ban", id: tot[0], mien: 1 } : { viec: "ban", id: tot[0], cap: this.sel }).then((j) => {
      this.busy = false;
      if (j && j.ban) {
        const q = j.ban.trung ? "Ngã!" : "Trượt";
        this.chu.push({ x: p.x, y: p.y - 70, s: j.ban.trung ? `${q}` : `${q} (${j.ban.p}%)`, mau: j.ban.trung ? "#ffd54a" : "#bbb", t: performance.now() });
        if (j.ban.trung) this.an.add(j.ban.id);
        if (this.mien && !(this.st && this.st.mien > 0)) this.mien = false;
        this.veNut();
      }
    });
  },
  ve() {
    const s = this.st, cv = this.cv; if (!s || !cv) return;
    const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, t = Date.now() + this.lech, bay = performance.now(), npc = this.A.P.npc;
    ctx.clearRect(0, 0, W, H);
    // sân: vòng đá
    ctx.strokeStyle = "rgba(255,213,74,.18)"; ctx.lineWidth = 2;
    for (const k of [0.55, 0.95]) { ctx.beginPath(); ctx.ellipse(W / 2, H / 2 + 20, W * 0.44 * k, H * 0.40 * k, 0, 0, Math.PI * 2); ctx.stroke(); }
    // nỏ ở giữa
    ctx.fillStyle = "#5a4020"; ctx.fillRect(W / 2 - 16, H / 2 + 4, 32, 14); ctx.fillStyle = "#c9a45a"; ctx.fillRect(W / 2 - 22, H / 2 - 2, 44, 6); ctx.fillStyle = "#ffd54a"; ctx.fillRect(W / 2 - 2, H / 2 - 14, 4, 16);
    const ds = s.san.filter((m) => m[5] <= t && !this.an.has(m[0])).map((m) => ({ m, p: this.viTri(m, t) })).sort((a, b) => a.p.y - b.p.y);
    for (const { m, p } of ds) {
      const q = s.quai[m[1]] || s.quai[0];
      ctx.save(); if (q[3]) ctx.filter = q[3];
      const r = npc && npc.draw(ctx, "enemy179", { act: "walk", dir: dirOf(p.vx, p.vy * 2), t: bay / 1000 + m[0], x: p.x, y: p.y, scale: (q[4] || 1) * 0.9 });
      ctx.restore();
      if (!r) { ctx.fillStyle = "#8a6c36"; ctx.beginPath(); ctx.arc(p.x, p.y - 20, 14, 0, Math.PI * 2); ctx.fill(); }
      ctx.font = "12px Tahoma, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = m[1] >= 5 ? "#ffd54a" : "#f3ead7";
      ctx.fillText(`${q[0]} · ${q[2]}đ`, p.x, Math.max(14, (r && r.top ? r.top : p.y - 50) - 4));
      ctx.fillStyle = "#9c8c6c"; ctx.fillText(`chịu ${q[1]}`, p.x, p.y + 14);
    }
    // tên nỏ bay
    this.bay = this.bay.filter((b) => bay - b.t < 260);
    for (const b of this.bay) { const k = (bay - b.t) / 260; ctx.strokeStyle = "#ffe9a0"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x0 + (b.x1 - b.x0) * Math.max(0, k - 0.2), b.y0 + (b.y1 - b.y0) * Math.max(0, k - 0.2)); ctx.lineTo(b.x0 + (b.x1 - b.x0) * k, b.y0 + (b.y1 - b.y0) * k); ctx.stroke(); }
    this.chu = this.chu.filter((c) => bay - c.t < 1200);
    for (const c of this.chu) { const k = (bay - c.t) / 1200; ctx.globalAlpha = 1 - k; ctx.font = "bold 16px Tahoma, sans-serif"; ctx.fillStyle = c.mau; ctx.textAlign = "center"; ctx.fillText(c.s, c.x, c.y - k * 30); ctx.globalAlpha = 1; }
  },
};

// ---------- Long Môn Tiêu Cục: xe tiêu theo người, sơn tặc phục kích, Tiêu sư ở đích (máy chủ: may-chu/long-mon.js) ----------
// hero.xhd.lm.dang = { id, sao, z, a, b, phuc[], quai[], lv, dauLinh, luc, han, xe } (api.js nvCua xhd — may-chu/hoat-dong-ngay.js tomTat)
const XE_TOC = 150, XE_XA = 650, XE_GAN = 90, CUOP_GAN = 160, PHUC_GAN = 380;
export const LongMon = {
  A: null, w: null, xe: null, su: null, id: 0, phuc: new Set(), cuop: [], gui: 0, bao: 0, hong: false,
  luu() { try { localStorage.setItem("vl_lmtc", JSON.stringify({ id: this.id, phuc: [...this.phuc], xe: this.xe ? [this.xe.x, this.xe.y, this.xe.mau] : null })); } catch {} },
  doc(id) { try { const o = JSON.parse(localStorage.getItem("vl_lmtc") || "null"); return o && o.id === id ? o : null; } catch { return null; } },
  go(w) { if (!w) return; w.npcs = w.npcs.filter((n) => !n.lmXe && !n.lmDich); this.xe = null; this.su = null; this.w = null; },
  tick(A, dt) {
    this.A = A;
    const w = A.world(), h = A.hero(), L = h && h.xhd && h.xhd.lm && h.xhd.lm.dang;
    if (!w || !L || w.zone.id !== L.z || A.zoneLoad()) { if (this.w && (this.w !== w || !L)) this.go(this.w); if (!L) { this.id = 0; this.hong = false; } return; }
    if (this.w !== w || this.id !== L.id) {
      if (this.w) this.go(this.w);
      const cu = this.doc(L.id);
      this.id = L.id; this.w = w; this.phuc = new Set(cu ? cu.phuc : []); this.cuop = []; this.hong = false;
      const at = cu && cu.xe ? cu.xe : L.xe || L.a;
      this.xe = { t: 0, dir: 0, type: L.sao >= 7 ? "enemy244" : L.sao >= 4 ? "enemy243" : "enemy241", name: "", role: "talk", lmXe: 1, x: at[0], y: at[1], mau: cu && cu.xe ? cu.xe[2] : 100, kind: "npc" };
      this.su = { t: 0, dir: 0, type: "passerby180", name: "Tiêu sư Long Môn", role: "talk", lmDich: 1, x: L.b[0], y: L.b[1], kind: "npc" };
      w.npcs.push(this.xe, this.su);
    }
    const xe = this.xe, p = w.player, now = performance.now() / 1000;
    xe.t = now; this.su.t = now;
    this.cuop = this.cuop.filter((m) => m.hp > 0 && w.mobs.includes(m));
    // ổ phục kích: xe tới gần -> sơn tặc xông ra
    L.phuc.forEach((pt, i) => {
      if (this.phuc.has(i) || Math.hypot(xe.x - pt[0], xe.y - pt[1]) > PHUC_GAN) return;
      this.phuc.add(i); this.luu();
      const n = 2 + Math.ceil(L.sao / 2) + (L.dauLinh && i === L.phuc.length - 1 ? 0 : 0);
      for (let k = 0; k < n; k++) { const m = w.spawnMob(false, 0, { id: L.quai[k % L.quai.length], lvl: L.lv, near: [pt[0], pt[1]], aggro: true }); if (m) { m.name = "Sơn tặc cướp tiêu"; this.cuop.push(m); } }
      if (L.dauLinh && i === L.phuc.length - 1) { const m = w.spawnMob(false, 0, { id: L.dauLinh, lvl: L.lv + 5, near: [pt[0], pt[1]], aggro: true }); if (m) { m.name = "Sơn tặc đầu lĩnh"; m.dacBiet = true; if (m.hpMax) { m.hpMax *= 8; m.hp = m.hpMax; } this.cuop.push(m); } }
      A.P.hud.msg("Sơn tặc phục kích cướp tiêu! Dẹp hết chúng thì xe tiêu mới đi tiếp.", [255, 120, 90], true);
    });
    const chan = this.cuop.some((m) => Math.hypot(m.x - xe.x, m.y - xe.y) < 700);
    const d = Math.hypot(p.x - xe.x, p.y - xe.y), song = p.hp > 0;
    let di = false;
    if (!chan && song && d > XE_GAN && d < XE_XA) {
      const k = Math.min(1, (XE_TOC * dt) / d), dx = (p.x - xe.x) * k, dy = (p.y - xe.y) * k;
      xe.x += dx; xe.y += dy; xe.dir = dirOf(dx, dy * 2); di = true;
    }
    xe.act = di ? "walk" : "stand1";
    // sơn tặc cạnh xe mà người ở xa (hoặc đã ngã) -> xe mất máu
    const ke = this.cuop.filter((m) => Math.hypot(m.x - xe.x, m.y - xe.y) < CUOP_GAN).length;
    if (ke && (d > 400 || !song)) xe.mau = Math.max(0, xe.mau - ke * 1.2 * dt);
    xe.name = `Tiêu xa ${"★".repeat(L.sao)} (${Math.ceil(xe.mau)}%)${chan ? " — bị chặn" : d >= XE_XA ? " — mất dấu" : ""}`;
    if (xe.mau <= 0 && !this.hong) { this.hong = true; this.goi({ viec: "hong" }); }
    if (now - this.gui > 15) { this.gui = now; this.luu(); this.goi({ viec: "xe", at: [Math.round(xe.x), Math.round(xe.y)] }, true); }
  },
  async goi(b, im) {
    const A = this.A, h = A && A.hero(); if (!h) return null;
    try {
      const j = await Net.viemDe(h.slot | 0, { hd: "lmtc", ...b });
      if (im) { A.applyServer(j); return j; }
      return HdXoyo.xuLy ? HdXoyo.xuLy({ ...j, hd: "lmtc" }) : j;
    } catch (e) { if (e.ma !== "het-phien") A.P.hud.msg(e.message); return null; }
  },
  noi(n) {
    const xe = this.xe;
    if (n.lmXe) return this.A.P.hud.msg(`${xe ? xe.name : "Tiêu xa"} — đi theo người áp tiêu, đưa tới Tiêu sư ở cuối tiêu lộ.`);
    const gan = !!xe && Math.hypot(xe.x - n.x, xe.y - n.y) < 300;
    return this.goi({ viec: "giao", gan: gan ? 1 : 0 });
  },
};

// Khung "Kiếm Hiệp Bảo Điển" theo giao diện gốc XOYO (anh Khoai 14/12): Ui/ui3_1024/uiactivityguide/activityguide.ini (656×455, thẻ 分页) +
// activitycalendar.ini (bảng năng động 活跃度: danh sách hoạt động, thanh tiến độ, 4 mốc thưởng 20/50/80/100) + find_miss_award.ini (tìm lại thưởng).
// Hình: assets/web/ui/xoyo (spr/Ui4/主界面/活动引导, 奖励找回, spr/Ui3/activityguide). Máy chủ may-chu/hoat-dong-ngay.js không đổi.
export const HoatDong = {
  A: null, el: null, d: null, the: 0, chon: 0,
  _dom() {
    if (this.el) return;
    this.el = XoyoUi.khung("hdn-modal", 656, 455, 952); this.w = this.el.firstChild;
    this.el.addEventListener("click", (e) => {
      if (e.target === this.el) return this.el.classList.remove("on");
      const b = e.target.closest("[data-act]"); if (!b || !b.dataset.act) return;
      const a = b.dataset.act, n = b.dataset.n;
      if (a === "close") return this.el.classList.remove("on");
      if (a === "the") { this.the = +n; return this.ve(); }
      if (a === "chon") { this.chon = +n; return this.ve(); }
      if (a === "moc") return this.goi({ viec: "nhanMoc", n: +n });
      if (a === "dd") return this.goi({ viec: "diemDanh" });
      if (a === "doi") return this.goi({ viec: "doi", n: +n });
      if (a === "tl") { const [d, ma, hm] = n.split("|"); return this.goi({ viec: "timLai", d, ma, hm: hm === "1" ? 1 : 0 }); }
      if (a === "tlHet") { const hm = n === "1"; const L = (this.d && this.d.tl) || []; (async () => { for (const x of L) await this.goi({ viec: "timLai", d: x.d, ma: x.ma, hm: hm ? 1 : 0 }, true); this.ve(); })(); }
    });
  },
  async mo(A, d) { this.A = A; await XoyoUi.tai().catch(() => null); this._dom(); if (d) this.d = d; this.el.classList.add("on"); this.el._co(); this.ve(); },
  async goi(b, im) {
    const A = this.A, h = A && A.hero(); if (!h) return;
    try { const j = await Net.viemDe(h.slot | 0, { hd: "hdn", ...b }); A.applyServer(j); for (const t of j.tin || []) A.P.hud.msg(String(t)); if (j.hdn) { this.d = j.hdn; if (!im) this.ve(); } }
    catch (e) { if (e.ma !== "het-phien") A.P.hud.msg(e.message); }
  },
  ve() {
    const d = this.d, X = XoyoUi; if (!d || !this.w) return;
    const ngay = new Date(), THE = ["Năng động", "Hành Hiệp Lệnh", `Tìm lại thưởng${d.tl.length ? ` (${d.tl.length})` : ""}`];
    let h = X.im("\\spr\\ui4\\主界面\\活动引导\\guide.spr", 0, 0) + X.t(228, 7, 200, 17, "Kiếm Hiệp Bảo Điển", { cls: "c", c: "rgb(255,217,78)", f: 13, lh: 17 })
      + X.btn("\\spr\\ui4\\common\\关闭.spr", 628, 3, "", "close")
      + X.t(440, 31, 210, 18, `Hôm nay: ${ngay.getDate()}/${ngay.getMonth() + 1}/${ngay.getFullYear()}`, { cls: "r", c: "#e8d9b0", f: 12, lh: 18 });
    THE.forEach((t, i) => { h += X.btn("\\spr\\ui4\\common\\分页.spr", 10 + 66 * i, 29, t, "the", i, { sel: this.the === i, f: 10.5, st: this.the === i ? "color:#fff3b0" : "" }); });
    h += `<div class="a" style="left:4px;top:49px;width:648px;height:398px">` + [this.pNd, this.pHhl, this.pTl][this.the].call(this, d) + `</div>`;
    this.w.innerHTML = h;
  },
  // activitycalendar.ini
  pNd(d) {
    const X = XoyoUi, sel = d.hd[this.chon] || d.hd[0];
    let h = X.im("\\spr\\ui4\\主界面\\活动引导\\calendar.spr", 0, 0) + X.im("\\spr\\ui3\\activityguide\\gameicon.spr", 10, 10)
      + X.t(60, 20, 260, 20, `Năng động hôm nay: <span style="color:rgb(255,217,78)">${d.nd}</span>/100`, { f: 13, lh: 20 })
      + X.im("\\spr\\ui3\\activityguide\\progressbarback.spr", 345, 20) + X.im("\\spr\\ui3\\activityguide\\progressbar.spr", 345, 20, 0, { w: Math.round(285 * Math.min(1, d.nd / 100)) })
      + X.t(345, 33, 285, 14, `Hành Hiệp Lệnh ${d.hhl} · lệnh nhận hôm nay ${d.hhlNgay}/${d.hhlToiDa}`, { cls: "r", c: "#c9b98f", f: 11 })
      + X.t(7, 59, 60, 12, "Hôm nay", { c: "rgb(255,217,78)", lh: 12 }) + X.t(80, 59, 170, 12, "Tên hoạt động", { cls: "c", c: "rgb(255,217,78)", lh: 12 }) + X.t(257, 59, 132, 12, "Năng động / tối đa", { cls: "c", c: "rgb(255,217,78)", lh: 12 });
    let li = "";
    d.hd.forEach((x, i) => {
      const xong = x.n >= x.can, on = sel === x;
      li += `<div class="a pk" data-act="chon" data-n="${i}" style="left:0;top:${i * 22}px;width:379px;height:22px;${on ? "background:rgba(255,200,80,.18);" : ""}">`
        + X.t(0, 4, 60, 14, `${Math.min(x.n, x.can)}/${x.can}`, { cls: "c", c: xong ? "#7ee07e" : "#e8d9b0" })
        + X.t(62, 4, 190, 14, esc(x.ten), { c: xong ? "#7ee07e" : "#f3ead7" }) + X.t(250, 4, 129, 14, `${x.ndDa}/${x.nd}`, { cls: "c", c: x.ndDa >= x.nd ? "#7ee07e" : "rgb(255,217,78)" }) + `</div>`;
    });
    // 17/12: danh sách dài hơn khung (điện thoại không hiện thanh cuộn) -> dải mờ + "còn N hoạt động" ở đáy, cuộn tới cuối thì ẩn
    const conDuoi = Math.max(0, d.hd.length - Math.floor(318 / 22));
    h += `<div class="sc" style="left:7px;top:77px;width:393px;height:318px"${conDuoi ? ` onscroll="const g=this.nextElementSibling;if(g)g.style.opacity=this.scrollTop+this.clientHeight>=this.scrollHeight-6?0:1"` : ""}>${li}<div style="height:${d.hd.length * 22}px"></div></div>`;
    if (conDuoi) h += `<div class="a" style="left:7px;top:365px;width:393px;height:30px;pointer-events:none;transition:opacity .2s;background:linear-gradient(rgba(20,14,6,0),rgba(20,14,6,.95));color:#ffd54a;font-size:11.5px;text-align:center;line-height:36px;text-shadow:1px 1px 0 #000">▼ còn ${conDuoi} hoạt động — kéo xuống để xem</div>`;
    if (sel) h += X.t(407, 59, 220, 18, esc(sel.ten), { c: "rgb(255,217,78)", f: 13, lh: 18 })
      + X.t(405, 80, 227, 145, [`Hôm nay đã làm: <b>${Math.min(sel.n, sel.can)}/${sel.can}</b> lượt`, `Năng động nhận được: <b>${sel.ndDa}/${sel.nd}</b>`, `Hành Hiệp Lệnh: <b>${sel.hhl || "—"}</b>`, sel.n >= sel.can ? '<span style="color:#7ee07e">Đã hoàn thành hôm nay</span>' : '<span style="color:#ff8a6b">Chưa hoàn thành</span>'].join("<br>"), { cls: "w", c: "#e8d9b0", f: 12, lh: 20 });
    h += X.t(407, 230, 200, 16, "Thưởng năng động", { c: "rgb(255,217,78)", lh: 16 });
    d.moc.slice(0, 4).forEach((m, i) => {
      const y = 248 + 37 * i, du = d.nd >= m.nd, qua = [m.kn ? `${so(m.kn)} KN` : "", m.rx ? `${m.rx} rương` : "", m.xu ? `${m.xu} Xu` : ""].filter(Boolean).join(", ");
      h += X.im("\\spr\\ui4\\主界面\\活动引导\\calenderawardback.spr", 404, y) + X.im("\\spr\\ui3\\activityguide\\expicon.spr", 411, y + 6)
        + X.t(440, y + 3, 128, 14, `Năng động đạt ${m.nd} điểm`, { c: du ? "#7ee07e" : "#e8d9b0", f: 11.5 }) + X.t(440, y + 18, 128, 14, qua, { c: "#c9b98f", f: 10.5 })
        + X.btn("\\spr\\ui4\\common\\小按钮四字.spr", 570, y + 8, m.da ? "Đã nhận" : "Nhận", "moc", i, { off: m.da || !du, f: 11.5, st: !m.da && du ? "color:rgb(30,255,30)" : "" });
    });
    return h;
  },
  // Hành Hiệp Lệnh: điểm danh + đổi thưởng (khung trang page1.spr của guideinfo.ini)
  pHhl(d) {
    const X = XoyoUi;
    let h = X.im("\\spr\\ui4\\主界面\\活动引导\\page1.spr", 0, 0) + X.im("\\spr\\ui3\\activityguide\\gameicon.spr", 10, 10)
      + X.t(60, 15, 560, 32, `Hành Hiệp Lệnh đang có: <span style="color:rgb(255,217,78)">${d.hhl}</span> · nhận hôm nay ${d.hhlNgay}/${d.hhlToiDa}`, { f: 14, lh: 32 });
    const rows = [{ ten: `Điểm danh hôm nay: +${d.hhlDiemDanh} Hành Hiệp Lệnh`, nut: d.diemDanh ? "Đã nhận" : "Nhận", act: "dd", n: "", off: !!d.diemDanh }]
      .concat(d.doi.map((x, i) => ({ ten: esc(x.ten), nut: `${x.hhl} lệnh`, act: "doi", n: i, off: d.hhl < x.hhl })));
    let li = "";
    rows.forEach((r, i) => { li += `<div class="a" style="left:2px;top:${i * 35}px;width:530px;height:30px">` + X.im("\\spr\\ui4\\主界面\\奖励找回\\奖励项目底.spr", 0, 0) + X.t(8, 7, 400, 16, r.ten, { c: "#f3ead7", f: 12.5, lh: 16 }) + X.btn("\\spr\\ui4\\common\\大按钮二字.spr", 450, 2, r.nut, r.act, r.n, { off: r.off, f: 11.5 }) + `</div>`; });
    return h + `<div class="sc" style="left:50px;top:62px;width:550px;height:330px">${li}<div style="height:${rows.length * 35}px"></div></div>`;
  },
  // find_miss_award.ini (cột: hoạt động / số lần / tìm thường / tìm hoàn mỹ)
  pTl(d) {
    const X = XoyoUi;
    let h = X.im("\\spr\\ui4\\主界面\\活动引导\\page1.spr", 0, 0)
      + X.t(46, 12, 110, 20, "Hoạt động", { c: "rgb(255,217,78)", lh: 20 }) + X.t(130, 12, 110, 20, "Ngày", { c: "rgb(255,217,78)", lh: 20 })
      + X.t(250, 12, 150, 20, "Tìm lại thường", { c: "rgb(255,217,78)", lh: 20 }) + X.t(420, 12, 150, 20, "Tìm lại hoàn mỹ", { c: "rgb(255,217,78)", lh: 20 });
    let li = "";
    d.tl.forEach((x, i) => {
      li += `<div class="a" style="left:2px;top:${i * 35}px;width:530px;height:35px">` + X.im("\\spr\\ui4\\主界面\\奖励找回\\奖励项目底.spr", 0, 0)
        + X.t(3, 0, 100, 30, esc(x.ten), { cls: "w vc", c: "#f3ead7", f: 11.5, lh: 13 }) + X.t(90, 0, 60, 30, x.d.split("-").reverse().slice(0, 2).join("/"), { cls: "c vc", c: "#e8d9b0", st: "justify-content:center" })
        + X.t(150, 0, 120, 30, `${so(x.kn)} KN<br>${so(x.tien)} lượng`, { cls: "w vc c", c: "#c9b98f", f: 10.5, lh: 12, st: "justify-content:center" }) + X.btn("\\spr\\ui4\\common\\大按钮二字.spr", 270, 2, "Tìm thường", "tl", `${x.d}|${x.ma}|0`, { f: 11 })
        + X.t(345, 0, 105, 30, `${so(x.knHM)} KN<br>${x.xu} Xu`, { cls: "w vc c", c: "#c9b98f", f: 10.5, lh: 12, st: "justify-content:center" }) + X.btn("\\spr\\ui4\\common\\大按钮二字.spr", 450, 2, "Hoàn mỹ", "tl", `${x.d}|${x.ma}|1`, { f: 11 }) + `</div>`;
    });
    if (!d.tl.length) li = X.t(0, 20, 530, 20, "Không có hoạt động nào bỏ lỡ trong 3 ngày qua.", { cls: "c", c: "#a99a7c", f: 13, lh: 20 });
    h += `<div class="sc" style="left:46px;top:38px;width:551px;height:270px">${li}<div style="height:${d.tl.length * 35}px"></div></div>`;
    h += X.btn("\\spr\\ui4\\common\\大按钮四字.spr", 159, 313, "Tìm thường hết", "tlHet", 0, { off: !d.tl.length, f: 11.5 }) + X.btn("\\spr\\ui4\\common\\大按钮四字.spr", 399, 313, "Hoàn mỹ hết", "tlHet", 1, { off: !d.tl.length, f: 11.5 })
      + X.t(46, 350, 140, 20, "Hướng dẫn tìm lại thưởng:", { c: "rgb(255,217,78)", lh: 20 })
      + X.t(46, 370, 560, 26, "Hoạt động hằng ngày bỏ lỡ trong 3 ngày gần nhất có thể tìm lại: thường tốn lượng, hoàn mỹ tốn Xu và nhận nhiều kinh nghiệm hơn.", { cls: "w", c: "#c9b98f", f: 11.5, lh: 13 });
    return h;
  },
};

// Trùng Sinh 7 (anh Khoai 11/12 — may-chu/trung-sinh-p5.js, JX9 translife_7.lua / npc_beidou.lua / npcdeath_beidou_boss.lua): dùng Tín Phong ở bãi
// luyện công -> Bắc Đẩu Lão Nhân (chiến đấu, npc 2199 hình enemy081, cấp 95, 10 triệu sinh lực, 10 phút) hiện cạnh mình; hạ được -> máy chủ ghi
// (bdChet) -> Bắc Đẩu Lão Nhân (đối thoại, npc 2200) đứng chỗ boss ngã 5 phút; nói chuyện -> nhận Phong Hiệt.
const BD_MAU = 771, BD_HINH = "enemy081";
export const BacDau = {
  boss: null, npc: null, w: null, het: 0, noiHet: 0, cho: null,
  don() { const w = this.w; if (w) { if (this.boss) { const i = w.mobs.indexOf(this.boss); if (i >= 0) w.mobs.splice(i, 1); } if (this.npc) w.npcs = w.npcs.filter((n) => n !== this.npc); } this.boss = null; this.npc = null; },
  goi(A, d) {
    const w = A.world(); if (!w || !w.player) return;
    this.don(); this.w = w;
    const p = w.player, m = w.spawnMob(false, 0, { id: BD_MAU, lvl: d.lv | 0 || 95, near: [p.x, p.y], aggro: true });
    if (!m) return A.P.hud.msg("Không gọi được Bắc Đẩu Lão Nhân ở chỗ này — thử chỗ trống hơn.");
    m.name = "Bắc Đẩu Lão Nhân"; m.bacDau = 1; m.dacBiet = true;
    if (d.mau > 0) { m.hpMax = d.mau; m.hp = d.mau; }
    if (Array.isArray(d.st)) m.dmg = d.st.slice();
    this.boss = m; this.het = d.het || Date.now() + 600000;
  },
  chet(A, m) { this.cho = [m.x, m.y]; this.boss = null; },
  noi(A, d) {
    const w = A.world(); if (!w) return;
    if (this.npc) w.npcs = w.npcs.filter((n) => n !== this.npc);
    const at = this.cho || (w.player ? [w.player.x + 60, w.player.y] : [0, 0]);
    this.w = w; this.noiHet = d.het || Date.now() + 300000;
    this.npc = { t: 0, dir: 4, kind: "npc", role: "talk", bacDau: 1, type: BD_HINH, name: "Bắc Đẩu Lão Nhân", x: at[0], y: at[1] };
    w.npcs.push(this.npc); try { A.P.npc.ensure(BD_HINH, "stand1").catch(() => {}); } catch {}
  },
  tick(A) {
    const w = A.world(), t = Date.now();
    if (this.w && w !== this.w) { this.don(); this.w = null; return; }
    if (this.boss && (t > this.het || !this.boss.alive && this.boss.hp > 0)) { this.don(); A.P.hud.msg("Bắc Đẩu Lão Nhân đã rời đi."); }
    if (this.npc) { this.npc.t = performance.now() / 1000; if (t > this.noiHet) { w.npcs = w.npcs.filter((n) => n !== this.npc); this.npc = null; } }
  },
};


// Bạn Đồng Hành (anh Khoai 11/12 — phần 5, JX9 petsys; máy chủ may-chu/thu-cung.js): đang gọi (h.ace.p5.tc.pet.goi)
// NPC hình JX9 feature.txt (boss018 Cổ Bách …) đi theo mượt 60fps + tự đánh quái phụ chủ nhân; bấm vào mở khung Bạn Đồng Hành.
const TC_DUNG = 46, TC_DI = 92, TC_CHAY = 148, TC_XA = 760, TC_TAM_QUAI = 420;
const TC_ACTS = ["stand1", "fightStand", "walk", "run", "fightRun", "attack1", "attack2"];
const tcDist = (ax, ay, bx, by) => Math.hypot(ax - bx, (ay - by) * 2);
export const ThuCung = {
  n: null, w: null, res: "",
  pet(A) { const h = A.hero(), T = h && h.ace && h.ace.p5 && h.ace.p5.tc; return T && T.pet && T.pet.cap > 0 ? T.pet : null; },
  bo() { if (this.w && this.n) this.w.npcs = this.w.npcs.filter((x) => x !== this.n); this.n = null; this.w = null; },
  _setAct(n, act) { if (n.act !== act) { n.act = act; n.t = 0; } },
  _move(w, n, tx, ty, spd, dt) {
    const dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy * 2);
    if (!(d > 0.5)) return false;
    const step = Math.min(d, spd * dt), k = step / d, sx = dx * k, sy = dy * k;
    const nx = n.x + sx, ny = n.y + sy, M = w.map;
    if (!M || !M.walkable || M.walkable(nx, ny)) { n.x = nx; n.y = ny; }
    else if (Math.abs(sx) > 0.05 && M.walkable(nx, n.y)) n.x = nx;
    else if (Math.abs(sy) > 0.05 && M.walkable(n.x, ny)) n.y = ny;
    else { n.x = nx; n.y = ny; }
    n.dir = dirOf(dx, dy * 2);
    return true;
  },
  _findTarget(w, pl, n) {
    if (!w.mobs || !w.mobs.length || w.resting || pl.hp <= 0 || pl.an) return null;
    const AD = w.hero && w.hero.auto && w.hero.auto.danh, neSat = !AD || AD.neSat !== false;
    const cungPheTk = (m) => !!(w.tk && (m.tkb || m.tkn) && m.tkPhe === w.tk.phe);
    const ok = (m) => !!m && m.alive && !m.dummy && !m.coc && !cungPheTk(m) && w.mobs.includes(m) && tcDist(pl.x, pl.y, m.x, m.y) <= TC_TAM_QUAI;
    if (ok(pl.target)) return pl.target;
    if (ok(n._tgt)) return n._tgt;
    let best = null, bd = Infinity;
    for (const m of w.mobs) if (ok(m) && m.aggro) { const d = tcDist(n.x, n.y, m.x, m.y); if (d < bd) { bd = d; best = m; } }
    if (best || !w.auto) return best;
    for (const m of w.mobs) if (ok(m) && !(m.sat && neSat)) { const d = tcDist(n.x, n.y, m.x, m.y); if (d < bd) { bd = d; best = m; } }
    return best;
  },
  _landHit(w, pl, p, m) {
    const n = this.n;
    if (!n || !m || !m.alive || !w.hit) return;
    if (tcDist(n.x, n.y, m.x, m.y) > 160 + (m.radius || 14)) return;
    const cap = Math.max(1, Math.min(20, p.cap | 0));
    const lo = Math.max(20, pl.dmgMin || (pl.lvl || 1) * 12), hi = Math.max(lo, pl.dmgMax || Math.round(lo * 1.3));
    const base = lo + Math.random() * (hi - lo);
    const mul = 0.18 + cap * 0.016;
    const crit = Math.random() < (0.1 + cap * 0.008);
    const v = Math.max(cap * 25, Math.round(base * mul * (crit ? 1.5 : 1)));
    w.hit(pl, m, { v, crit, pet: true });
    if (w.P && w.P.fx && pl.atkFx) w.spawnFx(pl.atkFx, m);
  },
  tick(A, dt) {
    const w = A.world(), p = this.pet(A), pl = w && w.player;
    const hien = !!(p && p.goi && w && pl && w.zone && !(A.zoneLoad && A.zoneLoad()));
    if (!hien) { if (this.n) this.bo(); return; }
    if (this.w !== w || !this.n || this.res !== p.res) {
      this.bo(); this.w = w; this.res = p.res || "boss018";
      this.n = { t: 0, dir: pl.dir || 0, act: "stand1", kind: "npc", role: "talk", thuCung: 1, type: this.res, name: p.ten, x: pl.x - 48, y: pl.y + 18, _moving: false, _tgt: null, _swing: null, _atkCd: 0, _atkFlip: 0 };
      w.npcs.push(this.n);
      if (A.P && A.P.npc && A.P.npc.ensure) for (const act of TC_ACTS) A.P.npc.ensure(this.res, act).catch(() => {});
    }
    const n = this.n;
    n.name = `${p.ten} (cấp ${p.cap})`;
    if (!(dt > 0)) return;
    n._atkCd = Math.max(0, (n._atkCd || 0) - dt);
    const dp = tcDist(pl.x, pl.y, n.x, n.y);
    if (dp > TC_XA) {
      n.x = pl.x - 48; n.y = pl.y + 18;
      n._moving = false; n._tgt = null; n._swing = null;
      this._setAct(n, "stand1");
      return;
    }

    // Đang vung đòn: giữ nguyên nhịp tới khi xong động tác
    if (n._swing) {
      const sw = n._swing;
      if (sw.m && sw.m.alive) n.dir = dirOf(sw.m.x - n.x, (sw.m.y - n.y) * 2);
      if (!sw.hit && n.t >= sw.hitAt) { sw.hit = true; this._landHit(w, pl, p, sw.m); }
      if (n.t < sw.dur) return;
      n._swing = null;
      n._atkCd = Math.max(0.25, 0.72 - Math.min(20, p.cap | 0) * 0.02);
      this._setAct(n, "fightStand");
    }

    // Chiến đấu: đánh quái cùng chủ hoặc quái đang lao vào đánh
    const m = this._findTarget(w, pl, n);
    n._tgt = m;
    if (m && dp <= 480) {
      n._moving = false;
      const dm = tcDist(n.x, n.y, m.x, m.y), atkR = 76 + (m.radius || 14);
      if (dm <= atkR) {
        n.dir = dirOf(m.x - n.x, (m.y - n.y) * 2);
        if (n._atkCd <= 0) {
          const act = (n._atkFlip = 1 - (n._atkFlip || 0)) ? "attack1" : "attack2";
          const rawDur = (A.P && A.P.npc && A.P.npc.duration && A.P.npc.duration(this.res, act)) || 0.7;
          const dur = Math.max(0.45, Math.min(0.88, rawDur * 0.85));
          n._swing = { m, dur, hitAt: dur * 0.52, hit: false };
          n.act = act; n.t = 0;
        } else {
          this._setAct(n, "fightStand");
        }
        return;
      }
      const runSpd = Math.min(460, Math.max(250, (pl.speed || 260) * 1.15));
      this._move(w, n, m.x, m.y, runSpd, dt);
      const hasFightRun = !!(A.P && A.P.npc && A.P.npc.type && (A.P.npc.type(this.res) || {}).acts && A.P.npc.type(this.res).acts.fightRun);
      this._setAct(n, hasFightRun ? "fightRun" : "run");
      return;
    }

    // Đi theo sau lưng chủ nhân mượt theo khoảng trễ (hysteresis tránh giật đứng/đi)
    if (!n._moving && dp > TC_DI) n._moving = true;
    else if (n._moving && dp <= TC_DUNG) n._moving = false;
    if (n._moving) {
      const fast = dp > TC_CHAY || pl.act === "run";
      const spd = fast ? Math.min(440, Math.max(220, (pl.speed || 260) * 1.08)) : 165;
      this._move(w, n, pl.x, pl.y, spd, dt);
      this._setAct(n, fast ? "run" : "walk");
    } else {
      this._setAct(n, "stand1");
    }
  },
};

// viemde.js xuLy: j.moUi -> mở khung; tick mỗi khung hình (ViemDe.tick / ViemDe.step); NPC xe tiêu / Tiêu sư; liên kết bảng nhiệm vụ "vd:hd" / "vd:lm"
export const HdXoyo = {
  _t: 0,
  moUi(A, j) {
    if (j.moUi === "mnh") MocNhanHang.mo(A, j.mnh);
    if (j.moUi === "hdn") HoatDong.mo(A, j.hdn);
    if (j.moUi === "tt") ThanhTuu.mo(A, j.tt);
    if (j.moUi === "kmr") KinhMach.openFromKmr(j.kmr); // Kinh mạch mở rộng đồng bộ vào F3 > Kinh mạch (14/12)
    if (j.moUi === "pp") PhiPhong.mo(A, j.pp); // Phi phong + Thiên Cang Phù kiểu XOYO (14/12)
    if (j.moUi === "nl") NungLuyen.mo(A, j.nl); // Trang bị dung luyện kiểu XOYO (14/12)
    if (j.moUi === "hbk") HuyenKim.mo(A, j.hbk); // Huyền Kim · Bạch Kim kiểu XOYO (14/12)
    if (j.moUi === "aht") AnhHungThap.mo(A, j.aht); // Anh Hùng Tháp kiểu XOYO (14/12)
    if (j.moUi === "nht") NguHanhTran.mo(A, j.nht); // Ngũ Hành Trận kiểu XOYO (14/12)
    if (j.moUi === "dh") DanhHiep.mo(A, j.dh); // khung Danh Hiệp kiểu XOYO (anh Khoai 14/12)
    if (j.moUi === "lb") LenhBai.mo(A, j.lb); // Bộ lệnh bài — khung XOYO (14/12)
    if (j.moUi === "mk") MonKhach.mo(A, j.mk); // Môn Khách — khung XOYO (14/12)
    if (j.moUi === "tc") ThuCungUi.mo(A, j.tcUi); // Bạn Đồng Hành — khung XOYO (14/12)
    if (j.moUi === "hn") DoHieuNang.chay(A); // Đo hiệu năng máy này (bảng Thử nghiệm Phần 5 — rà soát 13/12)
  },
  step(A, dt) { LongMon.tick(A, dt); ThuCung.tick(A, dt); },
  tick(A) { BacDau.tick(A); HoaDang.tick(A); ThienTri.A = A; ThienTri.tick(A); },
  thienTri(j) { if (ThienTri.A) ThienTri.nhan(ThienTri.A, j); },
  tatDen(id) { HoaDang.tat(id); },
  noiNpc(n) { return LongMon.noi(n); },
  link(A, a) {
    if (a === "tt") { ThanhTuu.A = A; return ThanhTuu.goi({ viec: "mo" }).then((j) => j && ThanhTuu.mo(A, j.tt)); } // rà soát 13/12: trước chỉ hỏi máy chủ mà không mở khung
    if (a === "hd") { HoatDong.A = A; return HoatDong.goi({ viec: "mo" }).then(() => HoatDong.mo(A)); }
    if (a === "lm") { const h = A.hero(), L = h && h.xhd && h.xhd.lm && h.xhd.lm.dang, w = A.world(); if (L && w && w.zone.id === L.z && LongMon.xe) return A.P.hud.msg(LongMon.xe.name); return LongMon.goi({ viec: "mo" }); }
  },
  // bảng nhiệm vụ góc trái: chỉ hiện nhiệm vụ đang chạy dở (áp tiêu đang đi, Môn Khách đang chạy)
  nhiemVu(A, ngay, CAM, XAM, XANH) {
    const h = A.hero(), X = h && h.xhd; if (!X) return;
    const L = X.lm && X.lm.dang;
    if (L) {
      const con = Math.max(0, L.han - (Date.now() - L.luc) / 1000), m = Math.floor(con / 60), s = Math.floor(con % 60);
      ngay.push({ k: "lmtc", ten: "Long Môn Tiêu Cục", phu: "★".repeat(L.sao), dong: [[[LongMon.xe && LongMon.id === L.id ? LongMon.xe.name : "Xe tiêu ở Long Môn tiêu lộ", CAM]], [[`còn ${m}:${String(s).padStart(2, "0")}`, XAM], [" · "], ["Xe tiêu", XANH, "vd:lm"]]], icon: "ms:1604", hom: [X.lm.luot | 0, X.lm.toiDa | 0], td: null, trang: "lam" });
    }
    const M = h.ace && h.ace.p5 && h.ace.p5.mk;
    if (M && M.ds && (M.ds.dt || M.ds.st)) {
      const ds = M.ds, lines = [];
      for (const [k, t] of [["dt", "Dã Tẩu"], ["st", "Sát thủ"]]) {
        const D = ds[k]; if (!D) continue;
        const s = Math.ceil((D.xong - Date.now()) / 1000);
        lines.push([[`${t}: ${D.n} lần — ${s > 0 ? `còn ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "chờ nhận thưởng"}`, CAM]]);
      }
      lines.push([["Mở", XANH, "vd:mk"]]);
      ngay.push({ k: "mk", ten: "Môn Khách", phu: `Uy Vọng ${M.uv | 0}`, dong: lines, icon: "ms:399", hom: null, td: null, trang: "lam" });
    }
    // gói hằng ngày XOYO (may-chu/hang-ngay-xoyo.js — đề xuất 8, 17/12): Long Nhi, Mặc Thạch, Long Mạch / kho báu
    const Q = h.ace && h.ace.p5 && h.ace.p5.hnx, hom = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    if (Q) {
      if (Q.mt) ngay.push({ k: "mtl", ten: "Mặc Thạch Lão Nhân", phu: `Thần Cơ ${Q.tc | 0}`, dong: [[[`${Q.mt.mo || "Việc của Mặc Thạch"}${Q.mt.n != null && Q.mt.can > 1 ? ` (${Math.min(Q.mt.n, Q.mt.can)}/${Q.mt.can})` : ""}`, CAM]], [["Gặp Mặc Thạch", XANH, "vd:mtl"]]], icon: "ms:399", hom: null, td: null, trang: "lam" });
      if (Q.lm && Q.lm.r != null) ngay.push({ k: "lmh", ten: "Long Mạch", phu: "", dong: Q.lm.da ? [[["Mang Long Huyệt Thạch về Triều Đình Chiêu Mộ Sứ", CAM]], [["Gặp Chiêu Mộ Sứ", XANH, "vd:lmh"]]] : [[[`Long Mạch Đồ: ${Q.lm.t}`, CAM]], [["Dùng La Bàn", XANH, "vd:lmb"]]], icon: "ace:ms:1247", hom: null, td: null, trang: "lam" });
      if (Array.isArray(Q.kbXd) && Q.kbXd.length) ngay.push({ k: "kbd", ten: "Tàng Bảo Đồ", phu: "", dong: [[[`Tàng bảo đồ xác định: ${Q.kbXd.length} tấm`, CAM]], [["Dùng La Bàn", XANH, "vd:lmk"]]], icon: "ace:ms:4074", hom: null, td: null, trang: "lam" });
    }
  },
};

// Hoa Đăng (máy chủ may-chu/hang-ngay-xoyo.js hd "ddl" — JX9 great_night/lantern, XOYO [猜灯谜]): 19:30–20:00 hoa đăng (NPC 1077 — hình passerby203)
// hiện ở 1 bản đồ trong Thanh Thành / Vũ Di / Điểm Thương / Hoa Sơn. Máy chủ giữ danh sách hoa đăng còn sáng; ở 4 bản đồ đó trình duyệt hỏi danh sách
// (8 giây / lần lúc có, 30 giây lúc không) rồi dựng NPC; bấm -> main.js onTalk n.vd -> { hd: "ddl", viec: "den", n: id }; ai bấm trước thì hoa đăng tắt.
const HD_BAI = new Set([2, 21, 167, 193]);
export const HoaDang = {
  w: null, z: 0, luc: 0, cho: 8000, dang: false, ds: new Map(),
  bo() { if (this.w) this.w.npcs = this.w.npcs.filter((n) => !n.hoaDang); this.ds.clear(); },
  tat(id) { const n = this.ds.get(id); if (n && this.w) this.w.npcs = this.w.npcs.filter((x) => x !== n); this.ds.delete(id); },
  tick(A) {
    const w = A.world(), h = A.hero(), z = w && w.zone ? w.zone.id : 0;
    if (w !== this.w || z !== this.z) { this.bo(); this.w = w; this.z = z; this.luc = 0; }
    if (!w || !h || !HD_BAI.has(z) || this.dang) return;
    const t = performance.now(); if (this.luc && t - this.luc < this.cho) return;
    this.luc = t; this.dang = true;
    Net.viemDe(h.slot | 0, { hd: "ddl", viec: "ds", z }).then((j) => {
      this.dang = false; if (this.w !== w || this.z !== z || !j || !Array.isArray(j.dsDen)) return;
      this.cho = j.dsDen.length ? 8000 : 30000;
      const moi = new Set(j.dsDen.map((r) => r[0]));
      for (const id of [...this.ds.keys()]) if (!moi.has(id)) this.tat(id);
      for (const [id, x, y] of j.dsDen) if (!this.ds.has(id)) {
        const n = { t: 0, dir: 0, act: "stand1", kind: "npc", role: "talk", type: "passerby203", name: "Hoa Đăng", x, y, hoaDang: id, vd: "ddl", vdViec: "den", vdN: id };
        this.ds.set(id, n); w.npcs.push(n);
      }
      if (j.dsDen.length) try { A.P.npc.ensure("passerby203", "stand1").catch(() => {}); } catch {}
    }).catch(() => { this.dang = false; });
  },
};
