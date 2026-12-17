// Kiếm Gia Mê Cung phía trình duyệt (soát lại 5b, 17/12 — máy chủ may-chu/kiem-gia.js, gốc JX9 script/missions/maze_single + maze):
// vật bấm được của gian (Bia Đá, cây, trụ, rương, tượng, Phá Oản Nhi, Long Cửu Thiên nói chuyện… — máy chủ gửi kgVat trong trạng thái phòng),
// lời NPC / câu báo của gian (kgNoi), thanh tiến độ 3 giây khi mở / hái (kgBar — như progressbar của engine: đi, đánh, bị đánh là hỏng),
// gian cuối mỗi 5 giây hồi máu (kgHoi — task_final.lua Step4:AddBlood CastSkill(93, 20)). Bản đồ: assets/web/map/full/kg948 (XOYO 特殊用地\jianzhong).
import { Net } from "./net.js";

const ZONE = 9481;
export const KiemGia = {
  A: null, VdDoi: null, xuLy: null, w: null, ds: new Map(), noi: 0, hoi: -1, bar: null,
  p() { const p = this.VdDoi && this.VdDoi.p; return p && p.kb === "kgmc" ? p : null; },
  goi(A, b) { const h = A.hero(); if (!h) return Promise.resolve(null); return Net.viemDe(h.slot | 0, { hd: "kgmc", ...b }).then((j) => (this.xuLy ? this.xuLy(j) : j)).catch(() => null); },
  don(w) { if (w) w.npcs = w.npcs.filter((n) => !n.kgVat); this.ds.clear(); },
  tick(A) {
    this.A = A;
    const w = A.world(), p = this.p(), z = w && w.zone ? w.zone.id : 0;
    if (w !== this.w) { this.don(this.w); this.w = w; this.hoi = -1; }
    if (!w || z !== ZONE || !p || p.bai !== ZONE) { if (this.ds.size) this.don(w); return; }
    // vật của gian
    const moi = new Map((p.kgVat || []).map((v) => [v[0], v]));
    for (const [id, n] of this.ds) {
      const v = moi.get(id);
      if (!v || v[2] !== n.type || v[3] !== n.x || v[4] !== n.y) { w.npcs = w.npcs.filter((q) => q !== n); this.ds.delete(id); }
      else if (n.name !== v[1]) n.name = v[1];
    }
    for (const [id, v] of moi) {
      if (this.ds.has(id)) continue;
      const n = { t: Math.random() * 2, dir: 4, kind: "npc", role: "talk", kgVat: 1, type: v[2], name: v[1], x: v[3], y: v[4],
        ...(v[5] ? { script: v[5] } : { vd: "kgmc", vdViec: "vat", vdN: id }) };
      this.ds.set(id, n); w.npcs.push(n);
      try { A.P.npc.ensure(v[2], "stand1").catch(() => {}); } catch {}
    }
    // lời NPC / câu báo
    for (const [so, ten, txt] of p.kgNoi || []) {
      if (so <= this.noi) continue;
      this.noi = so;
      A.P.hud.msg(String((ten ? ten + ": " : "") + txt).replace(/<color=?\w*>|<enter>/g, " "), ten ? [255, 213, 74] : [140, 220, 255], true);
    }
    // gian cuối: hồi máu
    if (p.kgHoi != null) {
      if (this.hoi >= 0 && p.kgHoi > this.hoi && w.player && w.player.hp > 0) { const q = w.player; q.hp = Math.min(q.hpMax, q.hp + Math.round(q.hpMax * 0.1)); }
      this.hoi = p.kgHoi;
    }
  },
  // thanh tiến độ: { id, giay, nhan }
  batBar(A, b) {
    const w = A.world(), GW = A.GW(), q0 = w && w.player; if (!q0 || !GW || this.bar) return;
    q0.target = null; if (q0.act === "attack") w.setAct(q0, "stand");
    const x0 = q0.x, y0 = q0.y, hp0 = q0.hp, t0 = performance.now(), ms = (b.giay || 3) * 1000, nhan = b.nhan || "Đang mở";
    const het = (ok) => {
      clearInterval(this.bar); this.bar = null; GW.tienDo(null);
      this.goi(A, { viec: ok ? "barXong" : "barHong", n: b.id });
      if (!ok) A.P.hud.msg("Mở thất bại.");
    };
    GW.tienDo(nhan, 0);
    this.bar = setInterval(() => {
      const q = A.world() && A.world().player;
      if (A.world() !== w || !q || q.hp <= 0 || q.hp < hp0 || q.path || q.goal || Math.hypot(q.x - x0, q.y - y0) > 4 || /attack|magic/.test(q.act || "")) return het(false);
      const k = (performance.now() - t0) / ms;
      GW.tienDo(nhan, Math.min(1, k));
      if (k >= 1) het(true);
    }, 50);
  },
  nhan(A, j) { if (j && j.kgBar) this.batBar(A, j.kgBar); },
};
