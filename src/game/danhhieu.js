// Hệ thống Danh Hiệu & Vòng Sáng 1:1 ACEV5 (settings/playertitle.txt + 51 spritesheet SPR)
// Nhúng gọn trong F3 → tab "Danh hiệu" (trang judge 314×356), hỗ trợ chọn / gỡ / xem trước hiệu ứng & thuộc tính trực tiếp.

import { ItemDB } from "./itemdb.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const TITLE_IMG_BASE = "assets/web/titles/";
const IMG_CACHE = new Map();

const ATTR_LABEL = {
  hpMax: ["Sinh lực tối đa", ""],
  hpPct: ["Sinh lực tối đa", "%"],
  mpMax: ["Nội lực tối đa", ""],
  mpPct: ["Nội lực tối đa", "%"],
  allRes: ["Kháng tất cả", "%"],
  physRes: ["Phòng thủ vật lý", "%"],
  poisonRes: ["Kháng độc", "%"],
  coldRes: ["Kháng băng", "%"],
  fireRes: ["Kháng hỏa", "%"],
  lightRes: ["Kháng lôi", "%"],
  runPct: ["Tốc độ di chuyển", "%"],
  atkSpeed: ["Tốc độ đánh ngoại công", "%"],
  castSpeed: ["Tốc độ đánh nội công", "%"],
  physPct: ["Vật công ngoại", "%"],
  physMag: ["Vật công nội", ""],
  hitRec: ["Thời gian phục hồi", ""],
  luck: ["May mắn", ""],
  allSkill: ["Kỹ năng vốn có", ""],
  expPct: ["Kinh nghiệm", "%"],
  skillEnh: ["Sát thương kỹ năng", "%"],
  crit: ["Chí mạng", "%"],
  block: ["Hóa giải sát thương", "%"],
};

function getImg(file) {
  let im = IMG_CACHE.get(file);
  if (!im) {
    im = new Image();
    im.src = TITLE_IMG_BASE + file;
    IMG_CACHE.set(file, im);
  }
  return im;
}

const LADDER_TIERS = [
  { bac: 1, ten: "Bậc 1 · Nhập Môn", muc: [[183, 500], [208, 600], [362, 800], [3002, 800]] },
  { bac: 2, ten: "Bậc 2 · Cao Thủ", muc: [[184, 1500], [209, 1500], [203, 1800], [207, 1800], [105, 2000], [106, 2000], [199, 2000], [300, 2500]] },
  { bac: 3, ten: "Bậc 3 · Hào Kiệt", muc: [[202, 4000], [206, 4000], [210, 4500], [185, 5000], [3012, 5000], [201, 5500], [205, 5500], [198, 6000]] },
  { bac: 4, ten: "Bậc 4 · Tông Sư", muc: [[186, 8000], [211, 8500], [3005, 9000], [3004, 10000], [200, 11000], [204, 12000], [327, 12000], [328, 12000], [329, 12000], [330, 12000], [331, 12000], [332, 12000], [335, 14000]] },
  { bac: 5, ten: "Bậc 5 · Chí Tôn", muc: [[187, 18000], [3010, 20000], [3011, 20000], [3001, 24000]] },
  { bac: 6, ten: "Bậc 6 · Đỉnh Phong", muc: [[3003, 32000], [3008, 38000], [3000, 42000], [3009, 45000]] },
];
const LADDER_BY_ID = new Map();
for (const td of LADDER_TIERS) {
  for (const [id, cost] of td.muc) LADDER_BY_ID.set(id, { id, bac: td.bac, bacTen: td.ten, cost });
}

export const DanhHieu = {
  host: null,
  on: false,
  api: null,
  selId: 0,
  filter: "ladder", // ladder | owned | gfx | all
  query: "",
  _raf: 0,
  _state: null,

  init(api) {
    this.api = api;
  },

  costOf(t) {
    if (!t) return { loai: "free", cost: 0, bac: 0, bacTen: "" };
    const id = t.id | 0;
    if (id >= 5001 && id <= 5005) return { loai: "ts", reqTs: id - 5000, cost: 0, bac: 0, bacTen: "Trùng Sinh" };
    if (id >= 5101 && id <= 5105) return { loai: "tt", cost: 0, bac: 0, bacTen: "Thành Tựu" };
    const r = LADDER_BY_ID.get(id);
    if (r) return { loai: "dv", cost: r.cost, bac: r.bac, bacTen: r.bacTen };
    if (t.attrs && Object.keys(t.attrs).length > 0) return { loai: "dv", cost: 1500, bac: 2, bacTen: "Bậc 2 · Cao Thủ" };
    if (t.gfx) return { loai: "dv", cost: 300, bac: 0, bacTen: "Vòng sáng" };
    return { loai: "free", cost: 0, bac: 0, bacTen: "Miễn phí" };
  },

  isUnlocked(h, t) {
    if (!t) return false;
    const id = t.id | 0;
    const curId = (h && h.ace && h.ace.titleId) | 0;
    if (curId === id) return true;
    const g = this.costOf(t);
    if (g.loai === "free") return true;
    if (g.loai === "ts") return ((h && h.ace && h.ace.trungSinh) | 0) >= g.reqTs;
    if (g.loai === "tt") {
      const ds = (this._state && this._state.ttDh) || (h && h.ace && h.ace.p5 && h.ace.p5.tt && h.ace.p5.tt.dh) || (h && h.thanhTuu && h.thanhTuu.dh) || [];
      return Array.isArray(ds) && ds.includes(id);
    }
    const own = (this._state && this._state.soHuu) || (h && h.ace && h.ace.dhSoHuu) || [];
    return Array.isArray(own) && own.includes(id);
  },

  syncServer(viec = "trangthai", id = 0) {
    if (!this.api || !this.api.danhHieu) return Promise.resolve(null);
    return this.api.danhHieu({ viec, id }).then((r) => {
      if (r) this._state = r;
      if (this.on) this.render();
      return r;
    });
  },

  data() {
    return (ItemDB && ItemDB.titles) || { titles: [], gfx: {} };
  },

  byId(id) {
    const tid = id | 0;
    if (!tid) return null;
    const list = this.data().titles || [];
    return list.find((t) => t.id === tid) || null;
  },

  gfxOf(titleOrId) {
    const t = typeof titleOrId === "object" ? titleOrId : this.byId(titleOrId);
    if (!t || !t.gfx) return null;
    const g = (this.data().gfx || {})[t.gfx];
    return g || null;
  },

  formatAttrs(attrs) {
    if (!attrs) return [];
    const out = [];
    for (const [k, v] of Object.entries(attrs)) {
      if (!v) continue;
      const [label, unit] = ATTR_LABEL[k] || [k, ""];
      out.push(`${label} +${v}${unit}`);
    }
    return out;
  },

  // Chuẩn hóa tốc độ khung hình vòng sáng đồng bộ ~15–18 FPS (~0.9–1.1s / vòng quay như client JX1)
  // Các SPR ghi nhầm tổng chu kỳ (660..1375ms/frame) được quy về ~960ms/vòng, giới hạn [45..75]ms/frame.
  frameMs(g) {
    if (!g) return 60;
    const raw = g.ms || 60;
    if (raw > 120) return Math.max(50, Math.min(75, Math.round(960 / Math.max(1, g.n || 15))));
    return Math.max(45, Math.min(75, raw));
  },

  // Vẽ hiệu ứng SPR vòng sáng / danh hiệu quanh nhân vật trong world.js
  // layer = "foot" (vẽ dưới chân trước nhân vật) | "over" (vẽ thân / trên đầu sau nhân vật)
  drawEffect(ctx, titleId, x, y, topY, time, layer = "over") {
    const g = this.gfxOf(titleId);
    if (!g) return;
    return this.drawGfx(ctx, g, x, y, topY, time, layer);
  },
  // vẽ 1 tấm hiệu ứng { file, w, h, cx, cy, n, ms, pos } — dùng chung cho vòng sáng / huân chương ngoại trang XOYO (pos "Medal": biểu tượng
  // huân chương cỡ thật ngay trên đầu)
  drawGfx(ctx, g, x, y, topY, time, layer = "over") {
    if (!g) return;
    if (g.pos === "Medal") {
      if (layer !== "over") return;
      const im = getImg(g.file);
      if (!im || !im.complete || !im.naturalWidth) return;
      const f = Math.floor(((time || 0) * 1000) / Math.max(45, g.ms || 60)) % Math.max(1, g.n || 1);
      ctx.drawImage(im, f * g.w, 0, g.w, g.h, Math.round(x - g.w / 2), Math.round((topY ?? y - 90) - 44 - g.h), g.w, g.h);
      return;
    }
    const isFoot = g.pos === "Foot";
    if (layer === "foot" && !isFoot) return;
    if (layer === "over" && isFoot) return;
    const im = getImg(g.file);
    if (!im || !im.complete || !im.naturalWidth) return;
    const f = Math.floor(((time || 0) * 1000) / this.frameMs(g)) % Math.max(1, g.n || 1);
    const scale = 0.75;
    const dw = Math.round(g.w * scale), dh = Math.round(g.h * scale);
    let dx, dy;
    if (isFoot) {
      dx = Math.round(x - g.cx * scale);
      dy = Math.round(y - g.cy * scale);
    } else if (g.pos === "Body") {
      dx = Math.round(x - dw / 2);
      dy = Math.round(y - 36 - dh / 2);
    } else {
      // Head: ngay phía trên đỉnh đầu & tên nhân vật
      dx = Math.round(x - dw / 2);
      dy = Math.round((topY ?? y - 90) - 24 - dh);
    }
    ctx.drawImage(im, f * g.w, 0, g.w, g.h, dx, dy, dw, dh);
  },

  mount(pageEl) {
    if (!pageEl) return;
    for (const ch of pageEl.children) {
      if (!ch.classList.contains("adh-f3")) ch.style.display = "none";
    }
    let root = pageEl.querySelector(".adh-f3");
    if (!root) {
      root = document.createElement("div");
      root.className = "adh-f3";
      pageEl.appendChild(root);
    }
    this.host = root;
  },

  openInF3(pageEl) {
    if (pageEl) this.mount(pageEl);
    this.on = true;
    const h = this.api && this.api.hero && this.api.hero();
    const curId = (h && h.ace && h.ace.titleId) | 0;
    if (!this.selId) this.selId = curId || 183;
    this.render();
    this._startPreviewLoop();
    this.syncServer("trangthai", 0);
  },

  close() {
    this.on = false;
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = 0; }
  },

  equip(id) {
    if (this.api && this.api.danhHieu) {
      this.syncServer("chon", id | 0);
      return;
    }
    const h = this.api && this.api.hero && this.api.hero();
    if (!h) return;
    if (!h.ace) h.ace = {};
    h.ace.titleId = id | 0;
    const t = this.byId(h.ace.titleId);
    if (this.api.onTitleChange) this.api.onTitleChange(h.ace.titleId, t);
    this.render();
  },

  buy(id) {
    if (this.api && this.api.danhHieu) {
      this.syncServer("doi", id | 0);
    }
  },

  _startPreviewLoop() {
    if (this._raf) cancelAnimationFrame(this._raf);
    const step = (ts) => {
      if (!this.on || !this.host) { this._raf = 0; return; }
      const cv = this.host.querySelector(".adh-prev-cv");
      if (cv) {
        const ctx = cv.getContext("2d");
        ctx.clearRect(0, 0, cv.width, cv.height);
        const g = this.gfxOf(this.selId);
        if (g) {
          const im = getImg(g.file);
          if (im && im.complete && im.naturalWidth) {
            const f = Math.floor(ts / this.frameMs(g)) % Math.max(1, g.n || 1);
            const s = Math.min(1, (cv.width - 6) / Math.max(1, g.w), (cv.height - 6) / Math.max(1, g.h));
            const dw = Math.round(g.w * s), dh = Math.round(g.h * s);
            ctx.drawImage(im, f * g.w, 0, g.w, g.h, Math.round((cv.width - dw) / 2), Math.round((cv.height - dh) / 2), dw, dh);
          }
        }
      }
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  },

  render() {
    if (!this.host) return;
    const h = this.api && this.api.hero && this.api.hero();
    const curId = (h && h.ace && h.ace.titleId) | 0;
    const dv = Math.max(0, this._state && this._state.dv != null ? (this._state.dv | 0) : ((h && h.danhVong) | 0));
    const all = this.data().titles || [];
    const q = this.query.trim().toLowerCase();
    const byIdMap = new Map(all.map((t) => [t.id | 0, t]));
    const ladderTitles = [];
    for (const td of LADDER_TIERS) {
      for (const [id] of td.muc) {
        const x = byIdMap.get(id);
        if (x) ladderTitles.push(x);
      }
    }
    const baseList = this.filter === "ladder" ? ladderTitles : all;
    const list = baseList.filter((t) => {
      if (this.filter === "owned" && !this.isUnlocked(h, t)) return false;
      if (this.filter === "gfx" && !t.gfx) return false;
      if (q && !t.name.toLowerCase().includes(q) && !String(t.id).includes(q)) return false;
      return true;
    });
    const sel = this.byId(this.selId) || list[0] || all[0] || null;
    if (sel) this.selId = sel.id;
    const isEquipped = !!sel && sel.id === curId;
    const selOwned = !!sel && this.isUnlocked(h, sel);
    const selCost = sel ? this.costOf(sel) : { loai: "free", cost: 0, bacTen: "" };
    const selAttrs = sel ? this.formatAttrs(sel.attrs) : [];
    const curTitle = this.byId(curId);

    const oldList = this.host.querySelector(".adh-list");
    const oldScroll = oldList ? oldList.scrollTop : 0;

    let actionBtn = "";
    if (sel) {
      if (selOwned) {
        actionBtn = `<button type="button" class="adh-btn-eq${isEquipped ? " off" : ""}" data-act="${isEquipped ? "unequip" : "equip"}" data-id="${sel.id}">${isEquipped ? "Gỡ danh hiệu" : "Chọn danh hiệu"}</button>`;
      } else if (selCost.loai === "dv") {
        const can = dv >= selCost.cost;
        actionBtn = `<button type="button" class="adh-btn-buy${can ? " ok" : " low"}" data-act="buy" data-id="${sel.id}">${can ? `Đổi (${selCost.cost.toLocaleString("vi-VN")} DV)` : `Thiếu DV (${selCost.cost.toLocaleString("vi-VN")})`}</button>`;
      } else if (selCost.loai === "ts") {
        actionBtn = `<span class="adh-lock-note">Mở khi Trùng Sinh lần ${selCost.reqTs}</span>`;
      } else if (selCost.loai === "tt") {
        actionBtn = `<span class="adh-lock-note">Mở qua Thành Tựu</span>`;
      }
    }

    let lastBac = -1;
    const rowsHtml = list.map((t) => {
      const on = sel && sel.id === t.id;
      const eq = curId === t.id;
      const owned = this.isUnlocked(h, t);
      const gc = this.costOf(t);
      const duDv = gc.loai === "dv" && dv >= gc.cost;
      let hdr = "";
      if (this.filter === "ladder" && !q && gc.bac !== lastBac) {
        lastBac = gc.bac;
        hdr = `<div class="adh-tier-hdr">${esc(gc.bacTen)}</div>`;
      }
      const badge = eq
        ? `<i class="adh-tg eq">Đang dùng</i>`
        : owned
          ? (gc.cost > 0 ? `<i class="adh-tg own">Đã mở</i>` : "")
          : (gc.loai === "dv"
            ? `<i class="adh-tg ${duDv ? "cost-ok" : "cost-no"}">${gc.cost.toLocaleString("vi-VN")} DV</i>`
            : `<i class="adh-tg cost-no">${esc(gc.bacTen)}</i>`);
      return `${hdr}<div class="adh-row${on ? " on" : ""}${eq ? " eq" : ""}${!owned ? " locked" : ""}${duDv && !owned ? " can" : ""}" data-id="${t.id}">
        <span class="adh-rname">${esc(t.name)}</span>
        <span class="adh-rtags">
          ${t.gfx ? `<i class="adh-tg gfx" title="Có vòng sáng / hình ảnh">✦</i>` : ""}
          ${t.attrs && Object.keys(t.attrs).length ? `<i class="adh-tg att" title="Có thuộc tính cộng thêm">+TT</i>` : ""}
          ${badge}
        </span>
      </div>`;
    }).join("") || `<div class="adh-empty">Không tìm thấy danh hiệu phù hợp.</div>`;

    this.host.innerHTML = `
      <div class="adh-dv-hdr">
        <span>Danh Vọng hiện có: <b>${dv.toLocaleString("vi-VN")}</b></span>
        <span class="adh-dv-sub">${sel && selCost.bacTen ? esc(selCost.bacTen) : "Lộ trình 6 bậc"}</span>
      </div>
      <div class="adh-prev">
        <div class="adh-prev-box">
          <canvas class="adh-prev-cv" width="104" height="68"></canvas>
          ${sel && !sel.gfx ? `<span class="adh-nogfx">Danh hiệu chữ</span>` : ""}
        </div>
        <div class="adh-prev-info">
          <div class="adh-prev-name" title="${esc(sel ? sel.name : "")}">${esc(sel ? sel.name : "Chưa chọn")}</div>
          <div class="adh-prev-attrs">
            ${selAttrs.length ? selAttrs.map((a) => `<span class="adh-chip">${esc(a)}</span>`).join("") : `<span class="adh-none">Hiệu ứng hiển thị (không cộng chỉ số)</span>`}
          </div>
          <div class="adh-prev-btns">${actionBtn}</div>
        </div>
      </div>

      <div class="adh-bar">
        <input class="adh-search" type="text" placeholder="Tìm danh hiệu (${all.length})..." value="${esc(this.query)}">
        <div class="adh-tabs">
          <button type="button" class="${this.filter === "ladder" ? "on" : ""}" data-f="ladder">Lộ trình DV</button>
          <button type="button" class="${this.filter === "owned" ? "on" : ""}" data-f="owned">Đã sở hữu</button>
          <button type="button" class="${this.filter === "gfx" ? "on" : ""}" data-f="gfx">Vòng sáng</button>
          <button type="button" class="${this.filter === "all" ? "on" : ""}" data-f="all">Tất cả</button>
        </div>
      </div>

      <div class="adh-list">${rowsHtml}</div>

      <div class="adh-foot">
        Đang mang: <b>${esc(curTitle ? curTitle.name : "Không có")}</b>
        ${curId ? `<button type="button" class="adh-clr" data-act="unequip">Gỡ</button>` : ""}
        <button type="button" class="adh-clr" data-act="tanthu" title="Bật / Tắt vòng sáng hỗ trợ tân thủ (dưới cấp 100)">${h && h.ace && h.ace.tanThuOff ? "Bật TT" : "Tắt TT"}</button>
      </div>
    `;

    const newList = this.host.querySelector(".adh-list");
    if (newList && oldScroll) newList.scrollTop = oldScroll;

    const inp = this.host.querySelector(".adh-search");
    if (inp) {
      inp.onkeydown = (e) => e.stopPropagation();
      inp.oninput = (e) => {
        this.query = e.target.value;
        this.render();
        const i2 = this.host.querySelector(".adh-search");
        if (i2) { i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); }
      };
    }

    this.host.onclick = (e) => {
      const btn = e.target.closest("[data-act],[data-f],[data-id]");
      if (!btn) return;
      if (btn.dataset.f) {
        this.filter = btn.dataset.f;
        this.render();
        return;
      }
      if (btn.dataset.act === "buy") {
        this.buy(+btn.dataset.id);
        return;
      }
      if (btn.dataset.act === "equip") {
        this.equip(+btn.dataset.id);
        return;
      }
      if (btn.dataset.act === "unequip") {
        this.equip(0);
        return;
      }
      if (btn.dataset.act === "tanthu") {
        if (this.api && this.api.toggleTanThu) this.api.toggleTanThu();
        this.render();
        return;
      }
      if (btn.dataset.id && btn.classList.contains("adh-row")) {
        const id = +btn.dataset.id;
        if (this.selId === id) {
          const t = this.byId(id);
          if (this.isUnlocked(h, t)) this.equip(id === curId ? 0 : id);
          else this.buy(id);
        } else {
          this.selId = id;
          this.render();
        }
      }
    };
  },
};
