// Thiên Trì Mật Cảnh phía trình duyệt (soát lại 5a, 17/12 — máy chủ may-chu/thien-tri.js, gốc JX9 script/missions/tianchimijing):
// bẫy dịch chuyển của 4 tầng (đứng lên ô bẫy -> sang chỗ "front" / tầng kế), cấm Khinh công ở tầng 1 tới khi Ân Thế Cao Nhân cho dùng (khi đã
// cho thì nhảy được qua vực sang vùng khác của mê cung — engine JX không xét vùng), Rương Binh Khí vừa mở thì ẩn 180 giây, rời tầng 1 báo máy chủ
// (mất Đao / Thương / Kiếm). Vị trí: assets/data/thien-tri.json (px bản đồ web).
import { Net } from "./net.js";

const RX = 16, RY = 9; // nửa ô bẫy (ô 32 logic = 24 × 12 px web) + dư
export const ThienTri = {
  D: null, nap: false, z: 0, w: null, kc: 0, luc: 0, cho: false, an: new Map(),
  bat(A) { if (this.D || this.nap) return; this.nap = true; fetch("assets/data/thien-tri.json?v=1712").then((r) => r.json()).then((d) => { this.D = d; }).catch(() => { this.nap = false; }); },
  laZ(z) { const D = this.D; return !!D && Object.values(D.zone).includes(z); },
  goi(A, b) { const h = A.hero(); if (!h) return Promise.resolve(null); return Net.viemDe(h.slot | 0, { hd: "ttmc", ...b }).then((j) => { this.nhan(A, j); return j; }).catch(() => null); },
  nhan(A, j) {
    if (!j) return;
    if (j.ttKc != null) this.kc = j.ttKc ? 1 : 0;
    if (Array.isArray(j.ttDi)) { const w = A.world(); if (w && this.D && w.zone.id === this.D.zone.t1) { this.cho = true; w.teleport(j.ttDi[0], j.ttDi[1]); } }
    if (Array.isArray(j.ttRuong)) this.anRuong(A, j.ttRuong[0], j.ttRuong[1]);
    if (j.ttRb && this.D) { const t = Date.now(); for (const [i, luc] of Object.entries(j.ttRb)) { const con = Math.ceil((luc + 180000 - t) / 1000); if (con > 0) this.anRuong(A, +i, con); } }
  },
  anRuong(A, i, giay) {
    const w = A.world(); if (!w) return;
    const n = w.npcs.find((x) => x.vd === "ttmc" && x.vdViec === "ruong" && (x.vdN | 0) === (i | 0));
    if (n) { w.npcs = w.npcs.filter((x) => x !== n); this.an.set(i, { n, w, het: performance.now() + giay * 1000 }); }
  },
  tick(A) {
    this.bat(A);
    const w = A.world(), h = A.hero(), z = w && w.zone ? w.zone.id : 0, D = this.D;
    if (!D || !h) return;
    if (w !== this.w || z !== this.z) {
      const cu = this.z; this.w = w; this.z = z; this.an.clear(); this.cho = true; // vừa tới: đứng trên ô bẫy thì chờ bước ra
      if (cu === D.zone.t1 && z !== D.zone.t1) this.goi(A, { viec: "roiT1" }); // rời tầng 1: mất binh khí, khóa Khinh công
      if (z === D.zone.t1) this.goi(A, { viec: "trangThai" });
    }
    for (const [i, o] of this.an) if (performance.now() >= o.het) { if (o.w === w) w.npcs.push(o.n); this.an.delete(i); }
    if (!w || !this.laZ(z)) return;
    w.camKc = z === D.zone.t1 && !this.kc ? () => "Nơi này cấm dùng Khinh công — đem Đao, Thương, Kiếm trong Rương Binh Khí cho Ân Thế Cao Nhân" : null;
    w.kcCheoVung = z === D.zone.t1 && !!this.kc;
    const p = w.player; if (!p || p.hp <= 0 || p.jump) return;
    const t = performance.now(); if (t - this.luc < 700) return;
    const tren = (L) => L.some((q) => Math.abs(q[0] - p.x) <= RX && Math.abs(q[1] - p.y) <= RY);
    const gan = (L) => L.reduce((b, q) => (!b || Math.hypot(q[0] - p.x, (q[1] - p.y) * 2) < Math.hypot(b[0] - p.x, (b[1] - p.y) * 2) ? q : b), null);
    const rnd = (L) => L[Math.floor(Math.random() * L.length)];
    const di = (q) => { this.luc = t; this.cho = true; w.teleport(q[0], q[1]); };
    const sang = (zz, L, tin) => { this.luc = t + 3000; if (tin) A.P.hud.msg(tin); A.diPld({ z: zz, at: rnd(L) }); };
    // bẫy nào đang đứng lên (trap kích khi BƯỚC VÀO ô bẫy — vừa dịch chuyển tới thì phải ra khỏi mọi ô bẫy rồi mới kích tiếp, khỏi bật qua bật lại)
    let viec = null;
    if (z === D.zone.t1) {
      for (const B of Object.values(D.t1.bay)) if (tren(B.o)) { viec = () => di(rnd(D.t1.front[B.toi])); break; }
      if (!viec && tren(D.t1.toT2)) viec = () => sang(D.zone.t2, D.t2.vao, "Vào Thiên Trì Mật Cảnh tầng 2.");
    } else if (z === D.zone.t3) {
      if (tren(D.t3.ra)) viec = () => sang(D.zone.t4, D.t4.vao, "Vào Thiên Trì Mật Cảnh tầng 4.");
    } else if (z === D.zone.t4) {
      if (tren(D.t4.sf1)) viec = () => { A.P.hud.msg("Vào khu chiến đấu"); di(gan(D.t4.sf2)); };
      else if (tren(D.t4.fs1)) viec = () => { A.P.hud.msg("Về khu an toàn"); di(gan(D.t4.fs2)); };
    }
    if (this.cho) { if (!viec) this.cho = false; return; }
    if (viec) viec();
  },
};
