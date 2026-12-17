// Bảng đổi ngoại hình Cẩm Tú Nương — chọn từng mã ngoại trang hợp lệ từ jxchar.json kèm khung demo nhân vật động trực tiếp
import { looksOf, ItemDB } from "./itemdb.js";
// Phi phong 1..10 theo thứ tự hạng phi phong ACE (Lăng Vân → Vô Cực); 11 là kiểu đặc biệt (男披风22)
// Vũ khí không có hình trên người ở bất kỳ bản nào (ACE, XOYO, JX9): ám khí 20, song triền thủ 45-48
const KHONG_HINH = new Set([20, 45, 46, 47, 48]);
const MANTLE_VI = { 1: "Phi Phong Lăng Vân", 2: "Phi Phong Tuyệt Thế", 3: "Phi Phong Phá Quân", 4: "Phi Phong Ngạo Tuyết", 5: "Phi Phong Kình Lôi", 6: "Phi Phong Ngự Phong", 7: "Phi Phong Phệ Quang", 8: "Phi Phong Khấp Thần", 9: "Phi Phong Kình Thiên", 10: "Phi Phong Vô Cực", 11: "Phi Phong Tuyệt Đỉnh" };

const TABS = [
  { k: "weapon", part: "rweapon", field: "weapon", label: "Vũ Khí", chon: "weapon" },
  { k: "armor", part: "body", field: "armor", label: "Áo", chon: "armor" },
  { k: "helm", part: "head", field: "helm", label: "Nón", chon: "helm" },
  { k: "mantle", part: "mantle", field: "mantle", label: "Phi Phong", chon: "pp", allowZero: true },
];

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export const NgoaiTrang = {
  el: null,
  api: null,
  tab: "weapon",
  sel: 1,
  dir: 0,
  fight: false,
  ride: false,
  busy: false,
  _raf: 0,
  _t0: 0,
  _look: null,

  open(api) {
    this.api = api;
    this.busy = false;
    const h = api.hero && api.hero();
    if (!h) return;
    this.ride = !h.rideOff && !!(looksOf(h).horse);
    this.tab = "weapon";
    this.fight = true; // đao/kiếm một tay chỉ hiện trên tay ở thế chiến đấu (bảng npcres gốc) — tab Vũ Khí mở sẵn thế chiến đấu
    this._syncSelToHero();
    this._ensureDom();
    this.el.classList.add("on");
    this.render();
    this._startAnim();
  },

  close() {
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = 0; }
    if (this.el) this.el.classList.remove("on");
  },

  _validIds(tabObj) {
    const P = this.api && this.api.P;
    const h = this.api && this.api.hero && this.api.hero();
    const sex = (h && h.sex) || "m";
    const rows = P && P.jx && P.jx.meta && P.jx.meta.sex && P.jx.meta.sex[sex] && P.jx.meta.sex[sex].rows;
    const partMap = rows && rows[tabObj.part];
    let ids = partMap ? Object.keys(partMap).map(Number).filter((x) => !isNaN(x) && x > 0 && x < 5000).sort((a, b) => a - b) : []; // mã 5000+: ngoại trang XOYO — chỉ ở tab XOYO
    if (!ids.length) {
      if (tabObj.k === "weapon") ids = Array.from({ length: 62 }, (_, i) => i + 1);
      else if (tabObj.k === "armor") ids = Array.from({ length: 54 }, (_, i) => i + 1);
      else if (tabObj.k === "helm") ids = [...Array.from({ length: 28 }, (_, i) => i + 1), 34, 36, 37];
      else ids = Array.from({ length: 11 }, (_, i) => i + 1);
    }
    // Áo 22-42 = thân áo 1-21 + phần vai (nón lá / áo tơi / cờ — hình áo cấp cao của bảng gốc): trùng thân áo, hình vai dễ gây hiểu lầm
    // -> không bày trong Cẩm Tú Nương (đồ đang mặc vẫn vẽ như cũ). Anh Khoai 11/12.
    if (tabObj.k === "armor") { const sh = rows && rows.shoulder; if (sh) ids = ids.filter((x) => !sh[x]); }
    return tabObj.allowZero ? [0, ...ids] : ids;
  },

  // Tên tiếng Việt: lấy từ món đồ cùng mã hình trong ItemDB (ace-items); không có thì dịch loại hình (gói jxchar chỉ có tên kỹ thuật tiếng Trung)
  _tenViet() {
    if (this._tv) return this._tv;
    const m = { armor: {}, helm: {}, weapon: {} };
    // ưu tiên: đồ ACE (ace:*) > đồ cơ bản; không có [tiền tố] > có; tên ngắn hơn. Bỏ tên vật phẩm sự kiện ("Nhận …")
    const hang = (x) => (String(x.k || "").startsWith("ace:") ? 0 : 2) + (/^\[/.test(x.n) ? 1 : 0);
    if (ItemDB.by) for (const x of ItemDB.by.values()) {
      if (!x || !m[x.g] || !(x.id > 0) || !x.n || x.id >= 5000 || /^Nhận\s/i.test(x.n)) continue;
      const n = String(x.n).replace(/^\[[^\]]*\]\s*/, "").replace(/\s*\([^)]*\)\s*$/, "").trim();
      const cu = m[x.g][x.id], h = hang(x);
      if (!cu || h < cu.h || (h === cu.h && n.length < cu.n.length)) m[x.g][x.id] = { n: n.charAt(0).toUpperCase() + n.slice(1), h };
    }
    return (this._tv = m);
  },
  _dichLoai(raw) {
    if (!raw || typeof raw !== "string") return "";
    const LOAI = [["单手剑", "Kiếm"], ["单手雷剑", "Lôi Kiếm"], ["单手火刀", "Hỏa Đao"], ["单手刀", "Đao"], ["长枪", "Thương"], ["长棍", "Côn"], ["双剑", "Song Kiếm"], ["双锤", "Song Chùy"], ["双刀", "Song Đao"]];
    const HE = { 金: "Kim", 木: "Mộc", 水: "Thủy", 火: "Hỏa", 土: "Thổ", 雷: "Lôi" };
    const l = LOAI.find(([c]) => raw.startsWith(c));
    if (!l) return "";
    const he = (raw.match(/[-(]([金木水火土雷])/) || [])[1];
    const so = (raw.slice(l[0].length).match(/^类?(\d+)/) || [])[1];
    return l[1] + (so ? " " + so : "") + (he ? " hệ " + HE[he] : "");
  },
  _labelOf(tabObj, id) {
    if (id === 0) return "Ẩn Phi Phong";
    if (tabObj.k === "weapon" && KHONG_HINH.has(id)) return this._labelGoc(tabObj, id) + " (không hiện hình)";
    return this._labelGoc(tabObj, id);
  },
  _labelGoc(tabObj, id) {
    if (tabObj.k === "mantle") return MANTLE_VI[id] ? `#${id} ${MANTLE_VI[id]}` : `Phi Phong #${id}`;
    const t = this._tenViet()[tabObj.k] && this._tenViet()[tabObj.k][id];
    if (t) return `#${id} ${t.n}`;
    if (tabObj.k === "weapon") {
      const P = this.api && this.api.P;
      const h = this.api && this.api.hero && this.api.hero();
      const names = P && P.jx && P.jx.meta && P.jx.meta.sex && P.jx.meta.sex[(h && h.sex) || "m"] && P.jx.meta.sex[(h && h.sex) || "m"].names;
      const d = this._dichLoai(names && names[tabObj.part] && names[tabObj.part][id]);
      if (d) return `#${id} ${d}`;
    }
    return `${tabObj.label} #${id}`;
  },

  _curHeroId(tabObj) {
    const h = this.api && this.api.hero && this.api.hero();
    if (!h) return 1;
    const L = looksOf(h);
    return (L[tabObj.field] ?? (tabObj.allowZero ? 0 : 1)) | 0;
  },

  _syncSelToHero() {
    const tObj = TABS.find((t) => t.k === this.tab) || TABS[0];
    const ids = this._validIds(tObj);
    const cur = this._curHeroId(tObj);
    this.sel = ids.includes(cur) ? cur : ids[0];
    this._rebuildLook();
  },

  _rebuildLook() {
    const P = this.api && this.api.P;
    const h = this.api && this.api.hero && this.api.hero();
    if (!P || !P.jx || !h) { this._look = null; return; }
    const tObj = TABS.find((t) => t.k === this.tab) || TABS[0];
    const L = looksOf(h);
    L[tObj.field] = this.sel;
    if (!this.ride) L.horse = 0;
    else if (!L.horse) L.horse = 1;
    this._look = P.jx.look({ sex: h.sex || "m", ...L });
  },

  _ensureDom() {
    if (this.el) return;
    const el = document.createElement("div");
    el.id = "jx-nt-modal";
    el.innerHTML = `<div class="jnt-win">
      <div class="jnt-hd">
        <span>Cẩm Tú Nương — Đổi Ngoại Hình Trang Bị</span>
        <button type="button" class="jnt-x" data-act="close">✕</button>
      </div>
      <div class="jnt-tabs"></div>
      <div class="jnt-body">
        <div class="jnt-prev">
          <div class="jnt-cv-wrap">
            <canvas class="jnt-cv" width="240" height="240"></canvas>
            <div class="jnt-badge"></div>
          </div>
          <div class="jnt-prev-ctrl">
            <button type="button" data-act="rotL" title="Xoay trái">↺</button>
            <button type="button" data-act="pose" class="jnt-pose">Đứng</button>
            <button type="button" data-act="ride" class="jnt-ride">Đi bộ</button>
            <button type="button" data-act="rotR" title="Xoay phải">↻</button>
          </div>
          <div class="jnt-xu"></div>
        </div>
        <div class="jnt-list-wrap">
          <div class="jnt-list"></div>
        </div>
      </div>
      <div class="jnt-foot">
        <button type="button" class="jnt-btn jnt-apply" data-act="apply">Đổi ngoại hình này (20 Tiền Đồng)</button>
        <button type="button" class="jnt-btn jnt-rst" data-act="restore">Khôi phục gốc (Miễn phí)</button>
        <button type="button" class="jnt-btn" data-act="close">Đóng</button>
      </div>
    </div>`;
    el.onclick = (e) => {
      if (e.target === el) return this.close();
      const btn = e.target.closest("[data-act],[data-tab],[data-id]");
      if (!btn) return;
      if (btn.dataset.tab) {
        this.tab = btn.dataset.tab;
        if (this.tab === "weapon") this.fight = true;
        this._syncSelToHero();
        this.render();
        return;
      }
      if (btn.dataset.id != null) {
        this.sel = +btn.dataset.id;
        this._rebuildLook();
        this.render();
        return;
      }
      const act = btn.dataset.act;
      if (act === "close") return this.close();
      if (act === "xoyo") { this.close(); return this.api.moXoyo(); }
      if (act === "rotL") { this.dir = (this.dir + 7) % 8; return; }
      if (act === "rotR") { this.dir = (this.dir + 1) % 8; return; }
      if (act === "pose") { this.fight = !this.fight; this.render(); return; }
      if (act === "ride") { this.ride = !this.ride; this._rebuildLook(); this.render(); return; }
      if (act === "apply") return this._apply();
      if (act === "restore") return this._restore();
    };
    document.body.appendChild(el);
    this.el = el;
  },

  async _apply() {
    if (this.busy || !this.api || !this.api.goiHQ) return;
    const tObj = TABS.find((t) => t.k === this.tab) || TABS[0];
    this.busy = true;
    this.render();
    try {
      await this.api.goiHQ({ viec: "camtunuong", chon: tObj.chon, id: this.sel });
      this._rebuildLook();
    } finally {
      this.busy = false;
      this.render();
    }
  },

  async _restore() {
    if (this.busy || !this.api || !this.api.goiHQ) return;
    this.busy = true;
    this.render();
    try {
      await this.api.goiHQ({ viec: "camtunuong", chon: "restore" });
      this._syncSelToHero();
    } finally {
      this.busy = false;
      this.render();
    }
  },

  render() {
    if (!this.el) return;
    const h = this.api && this.api.hero && this.api.hero();
    const tObj = TABS.find((t) => t.k === this.tab) || TABS[0];
    const ids = this._validIds(tObj);
    const curId = this._curHeroId(tObj);

    this.el.querySelector(".jnt-tabs").innerHTML = TABS.map((t) => {
      const cnt = this._validIds(t).length;
      return `<button type="button" class="jnt-tab${t.k === this.tab ? " on" : ""}" data-tab="${t.k}">${esc(t.label)} (${cnt})</button>`;
    }).join("") + (this.api && this.api.moXoyo ? `<button type="button" class="jnt-tab xnt-vao" data-act="xoyo" title="Ngoại trang XOYO — cửa hàng, tủ đồ, Mị Lực (riêng, không đụng ngoại trang ở đây)">XOYO ★</button>` : "");

    const badge = this.el.querySelector(".jnt-badge");
    badge.textContent = this._labelOf(tObj, this.sel) + (this.sel === curId ? " · Đang mặc" : "");
    this.el.querySelector(".jnt-pose").textContent = this.fight ? "Chiến đấu" : "Đứng";
    this.el.querySelector(".jnt-ride").textContent = this.ride ? "Cưỡi ngựa" : "Đi bộ";
    this.el.querySelector(".jnt-xu").innerHTML = `Tiền Đồng hiện có: <b>${((h && h.xu) | 0).toLocaleString("vi-VN")}</b>`;

    const listEl = this.el.querySelector(".jnt-list");
    listEl.innerHTML = ids.map((id) => {
      const isSel = id === this.sel;
      const isCur = id === curId;
      return `<button type="button" class="jnt-item${isSel ? " sel" : ""}${isCur ? " cur" : ""}" data-id="${id}">
        <span class="jnt-in">${esc(this._labelOf(tObj, id))}</span>
        ${isCur ? `<span class="jnt-tag" title="Đang dùng">✓</span>` : ""}
      </button>`;
    }).join("");

    const apBtn = this.el.querySelector(".jnt-apply");
    apBtn.disabled = this.busy || this.sel === curId;
    apBtn.textContent = this.sel === curId ? "Đang dùng mẫu này" : "Đổi ngoại hình này (20 Tiền Đồng)";
    this.el.querySelector(".jnt-rst").disabled = this.busy;
  },

  _startAnim() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._t0 = performance.now();
    const step = (now) => {
      if (!this.el || !this.el.classList.contains("on")) { this._raf = 0; return; }
      const cv = this.el.querySelector(".jnt-cv");
      const P = this.api && this.api.P;
      if (cv && P && P.jx && this._look) {
        const ctx = cv.getContext("2d");
        ctx.clearRect(0, 0, cv.width, cv.height);
        const scale = 2; // tỉ lệ nguyên 2× giữ pixel sắc nét, không méo hàng
        const cx = Math.round(cv.width / 2), cy = this.ride ? 186 : 176;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        // Đế sân nhẹ dưới chân nhân vật
        ctx.fillStyle = "rgba(255,213,74,0.12)";
        ctx.beginPath();
        ctx.ellipse(0, 2, 34, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        const t = ((now - this._t0) / 1000) % 1.2;
        const act = this.fight ? "FightStand" : "NormalStand1";
        P.jx.draw(ctx, this._look, { act, dir: this.dir, t, duration: 1.2, x: 0, y: 0, alpha: 1, shadow: true });
        ctx.restore();
      }
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  },
};
