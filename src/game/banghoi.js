// Giao diện Bang Hội gọn 3 tab (Bang hội · Phúc lợi bang · Shop cống hiến) — nối trực tiếp may-chu/bang-hoi.js
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const vn = (n) => Math.round(+n || 0).toLocaleString("vi-VN");

const ATTR_TEN = {
  lifemax_v: (v) => `Sinh lực tối đa +${vn(v)}`,
  skill_enhance: (v) => `Tăng công kích kỹ năng +${v}%`,
  allres_p: (v) => `Kháng tất cả +${v}%`,
  lucky_v: (v) => `May mắn +${v}`,
  expenhance_p: (v) => `Kinh nghiệm luyện công +${v}%`,
};
const fmtAttr = ([k, v]) => (ATTR_TEN[k] ? ATTR_TEN[k](v) : `${k} +${v}`);

const CSS = `
#bh-modal{display:none;position:fixed;inset:0;z-index:954;background:rgba(0,0,0,.58);align-items:center;justify-content:center;padding:max(6px,env(safe-area-inset-top,0px)) max(6px,env(safe-area-inset-right,0px)) max(6px,env(safe-area-inset-bottom,0px)) max(6px,env(safe-area-inset-left,0px));box-sizing:border-box;font:12.5px/1.4 "VK Sans Serif 13",Tahoma,sans-serif;color:#f3ead7}
#bh-modal.on{display:flex}
.bh-box{width:640px;max-width:100%;max-height:100%;background:linear-gradient(180deg,#251d13,#16110b);border:2px solid #8a6c3a;border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.85);display:flex;flex-direction:column;overflow:hidden}
.bh-hd{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:linear-gradient(180deg,#3d2e1b,#281e12);border-bottom:1px solid #6b522c}
.bh-title{font-weight:bold;color:#ffd54a;font-size:14px;letter-spacing:.3px}
.bh-close{background:#4d2018;border:1px solid #a05544;color:#ffd8cc;width:24px;height:24px;border-radius:3px;cursor:pointer;font-weight:bold;line-height:20px;text-align:center}
.bh-tabs{display:flex;gap:6px;padding:8px 12px 0;background:#1b150d;border-bottom:1px solid #594424;flex-wrap:wrap}
.bh-tab{padding:6px 12px;background:#271f14;border:1px solid #594424;border-bottom:none;border-radius:4px 4px 0 0;color:#c9b98f;cursor:pointer;font-size:12px}
.bh-tab.on{background:#3a2d1b;color:#ffd54a;font-weight:bold;border-color:#9e7d44}
.bh-body{padding:12px;overflow-y:auto;flex:1;min-height:0}
.bh-card{background:rgba(16,12,8,.78);border:1px solid #594424;border-radius:4px;padding:10px;margin-bottom:10px}
.bh-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.bh-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
@media (max-width:600px){.bh-grid{grid-template-columns:1fr}.bh-body{padding:9px}}
.bh-btn{background:linear-gradient(180deg,#5d4726,#3e2e16);border:1px solid #9e7d44;color:#ffe6a1;padding:5px 10px;border-radius:3px;cursor:pointer;font-size:12px;white-space:nowrap}
.bh-btn:hover{filter:brightness(1.12)}
.bh-btn:disabled{opacity:.45;cursor:not-allowed}
.bh-btn.red{background:linear-gradient(180deg,#6e2820,#471913);border-color:#b2564a;color:#ffd6ce}
.bh-btn.grn{background:linear-gradient(180deg,#2b5e30,#1a3d1e);border-color:#5ba862;color:#d6ffda}
.bh-inp,.bh-sel{background:#120d08;border:1px solid #6b522c;color:#f3ead7;padding:5px 8px;border-radius:3px;font-size:13px;max-width:100%;box-sizing:border-box}
.bh-bar{height:8px;background:#120d08;border:1px solid #594424;border-radius:4px;overflow:hidden;margin:6px 0}
.bh-bar>i{display:block;height:100%;background:linear-gradient(90deg,#c9922b,#ffd54a)}
.bh-list{display:flex;flex-direction:column;gap:6px}
.bh-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;background:#20180e;border:1px solid #4a3a22;border-radius:4px;flex-wrap:wrap}
.bh-muted{color:#a99a7c;font-size:11.5px}
.bh-msg{margin-bottom:8px;padding:6px 9px;border-radius:3px;background:#2a2114;border:1px solid #8a6c3a;color:#ffd54a;font-size:12px}
`;

export const BangHoiUI = {
  api: null,
  el: null,
  tab: 0,
  bh: null,
  ds: [],
  phucLoi: null,
  shop: [],
  mocCap: [0, 2000, 8000, 20000, 50000],
  createMode: false,
  createCb: null,
  createQt: false,
  msg: "",

  _dom() {
    if (this.el) return;
    if (!document.getElementById("bh-css")) {
      const s = document.createElement("style");
      s.id = "bh-css";
      s.textContent = CSS;
      document.head.appendChild(s);
    }
    const el = document.createElement("div");
    el.id = "bh-modal";
    el.innerHTML = `<div class="bh-box"><div class="bh-hd"><span class="bh-title">Bang Hội</span><button class="bh-close" data-act="close" title="Đóng">×</button></div><div class="bh-tabs"></div><div class="bh-body"></div></div>`;
    el.addEventListener("click", (e) => {
      if (e.target === el) return this.close();
      const b = e.target.closest("[data-act]");
      if (!b || b.disabled) return;
      this._act(b.dataset.act, b.dataset.v);
    });
    el.addEventListener("keydown", (e) => { e.stopPropagation(); });
    document.body.appendChild(el);
    this.el = el;
  },

  open(api, tab = 0) {
    this._dom();
    if (api) this.api = api;
    this.createMode = false;
    this.createCb = null;
    this.tab = tab | 0;
    this.msg = "";
    this.el.classList.add("on");
    this.refresh();
  },

  openCreate(api, cb, qt = false) {
    this._dom();
    if (api) this.api = api;
    this.createMode = true;
    this.createCb = cb || null;
    this.createQt = !!qt;
    this.tab = 0;
    this.msg = "";
    this.el.classList.add("on");
    this.render();
    this.refresh();
  },

  toggle(api) {
    this._dom();
    if (api) this.api = api;
    if (this.el.classList.contains("on")) this.close();
    else this.open(api, 0);
  },

  close() {
    if (this.el) this.el.classList.remove("on");
  },

  reset() {
    this.bh = null;
    this.ds = [];
    this.msg = "";
    this.createMode = false;
    this.createCb = null;
    this.close();
  },

  update(bh, ds) {
    if (bh !== undefined) this.bh = bh || null;
    if (Array.isArray(ds)) this.ds = ds;
    if (bh && Array.isArray(bh.mocCap)) this.mocCap = bh.mocCap;
    if (bh && bh.phucLoi) this.phucLoi = bh.phucLoi;
    if (bh && Array.isArray(bh.shop)) this.shop = bh.shop;
    if (this.el && this.el.classList.contains("on")) this.render();
  },

  refresh() {
    if (!this.api || !this.api.bh) return;
    this.api.bh({ viec: "xem" }, { im: true }).then((j) => {
      if (!j) return;
      if (j.loi) { this.msg = j.loi; this.render(); return; }
      if ("bh" in j) this.bh = j.bh || null;
      if (Array.isArray(j.ds)) this.ds = j.ds;
      if (j.phucLoi) this.phucLoi = j.phucLoi;
      if (Array.isArray(j.shop)) this.shop = j.shop;
      if (Array.isArray(j.mocCap)) this.mocCap = j.mocCap;
      if (this.el && this.el.classList.contains("on")) this.render();
    });
  },

  _goi(b, onOk) {
    if (!this.api || !this.api.bh) return;
    this.api.bh(b, { im: true }).then((j) => {
      if (!j) return;
      if (j.loi) { this.msg = j.loi; this.render(); return; }
      if (j.msg) this.msg = j.msg;
      if ("bh" in j) this.bh = j.bh || null;
      if (Array.isArray(j.ds)) this.ds = j.ds;
      if (onOk) onOk(j);
      if (this.bh) this.createMode = false;
      this.render();
    });
  },

  _act(act, v) {
    if (act === "close") return this.close();
    if (act === "tab") { this.tab = v | 0; this.msg = ""; return this.render(); }
    if (act === "lapMode") { this.createMode = v === "1"; this.msg = ""; return this.render(); }
    if (act === "lap") {
      const ten = (this.el.querySelector(".bh-in-ten")?.value || "").trim();
      const phe = (this.el.querySelector(".bh-in-phe")?.value || 0) | 0;
      const cb = this.createCb;
      return this._goi({ viec: "lap", ten, phe, ...(this.createQt ? { qt: 1 } : {}) }, (j) => {
        if (cb) { this.createCb = null; cb(j); }
      });
    }
    if (act === "xin") return this._goi({ viec: "xin", id: v | 0 });
    if (act === "dd") return this._goi({ viec: "diemDanh" });
    if (act === "chGold") return this._goi({ viec: "congHien", loai: "gold", so: v | 0 });
    if (act === "chKlh") return this._goi({ viec: "congHien", loai: "klh", so: v | 0 });
    if (act === "duyetOk") return this._goi({ viec: "duyet", k: v, ok: 1 });
    if (act === "duyetNo") return this._goi({ viec: "duyet", k: v, ok: 0 });
    if (act === "duoi") return this._goi({ viec: "duoi", k: v });
    if (act === "chuyenChu") return this._goi({ viec: "chuyenChu", k: v });
    if (act === "doiTen") {
      const ten = (this.el.querySelector(".bh-in-re")?.value || "").trim();
      return this._goi({ viec: "doiTen", ten });
    }
    if (act === "roi") return this._goi({ viec: "roi" });
    if (act === "giaiTan") {
      if (!confirm("Chắc chắn giải tán bang hội này?")) return;
      return this._goi({ viec: "giaiTan" });
    }
    if (act === "mua") return this._goi({ viec: "doiThuong", chon: v });
  },

  render() {
    if (!this.el) return;
    const tabsEl = this.el.querySelector(".bh-tabs");
    const bodyEl = this.el.querySelector(".bh-body");
    const B = this.bh;

    if (!B) {
      tabsEl.innerHTML = `<button class="bh-tab${!this.createMode ? " on" : ""}" data-act="lapMode" data-v="0">Danh sách Bang (${this.ds.length})</button>`
        + `<button class="bh-tab${this.createMode ? " on" : ""}" data-act="lapMode" data-v="1">Lập Bang Hội</button>`;
      let h = this.msg ? `<div class="bh-msg">${esc(this.msg)}</div>` : "";
      if (this.createMode) {
        h += `<div class="bh-card"><div style="color:#ffd54a;font-weight:bold;margin-bottom:8px">Kiến lập Bang Hội${this.createQt ? " (Quản trị)" : ""}</div>`
          + `<div class="bh-list">`
          + `<div class="bh-row"><span style="width:90px">Tên bang:</span><input class="bh-inp bh-in-ten" maxlength="20" placeholder="2–20 ký tự" style="flex:1"></div>`
          + `<div class="bh-row"><span style="width:90px">Phe phái:</span><select class="bh-sel bh-in-phe" style="flex:1"><option value="0">Chính phái</option><option value="1">Tà phái</option><option value="2">Trung lập</option></select></div>`
          + `<div class="bh-muted">${this.createQt ? "Chế độ Quản trị: bỏ qua cấp, ngân lượng và Nhạc Vương Kiếm." : "Điều kiện: Đạt cấp 60 · 100 vạn lượng · 1 Nhạc Vương Kiếm."}</div>`
          + `<div style="text-align:right;margin-top:4px"><button class="bh-btn grn" data-act="lap">Thành lập ngay</button></div>`
          + `</div></div>`;
      } else {
        h += `<div class="bh-list">`;
        if (!this.ds.length) h += `<div class="bh-card bh-muted">Chưa có bang hội nào — chọn tab "Lập Bang Hội" để lập bang mới.</div>`;
        for (const x of this.ds) {
          h += `<div class="bh-item"><div><b style="color:#ffd54a">${esc(x.ten)}</b> <span class="bh-muted">(Cấp ${x.cap || 1} · ${esc(x.pheTen || "")})</span><div class="bh-muted">Bang chủ: ${esc(x.chuTen || x.chu || "?")} · Thành viên: ${x.soTv || 0}</div></div>`
            + `<button class="bh-btn" data-act="xin" data-v="${x.id}">Xin gia nhập</button></div>`;
        }
        h += `</div>`;
      }
      bodyEl.innerHTML = h;
      return;
    }

    const tabs = ["Bang Hội", "Phúc Lợi Bang", "Shop Cống Hiến"];
    tabsEl.innerHTML = tabs.map((t, i) => `<button class="bh-tab${this.tab === i ? " on" : ""}" data-act="tab" data-v="${i}">${t}</button>`).join("");
    let h = this.msg ? `<div class="bh-msg">${esc(this.msg)}</div>` : "";

    if (this.tab === 0) {
      const cap = B.cap || 1, moc = B.mocCap || this.mocCap, cur = B.congHienTong | 0;
      const next = cap < 5 ? moc[cap] : moc[moc.length - 1], prev = moc[Math.max(0, cap - 1)] || 0;
      const pct = cap >= 5 ? 100 : Math.max(0, Math.min(100, Math.round(((cur - prev) * 100) / Math.max(1, next - prev))));
      h += `<div class="bh-card">`
        + `<div class="bh-row"><div><b style="color:#ffd54a;font-size:15px">${esc(B.ten)}</b> <span style="color:#7ee07e">[Cấp ${cap}/5]</span> <span class="bh-muted">(${esc(B.pheTen)})</span></div>`
        + `<button class="bh-btn grn" data-act="dd"${B.daDiemDanh ? " disabled" : ""}>${B.daDiemDanh ? "Đã điểm danh hôm nay" : `Điểm danh (+${B.diemDanhCh || 50} CH)`}</button></div>`
        + `<div class="bh-muted" style="margin-top:4px">Bang chủ: <b>${esc(B.chuTen)}</b> · Thành viên: ${B.soTv}/${B.maxTv} · Quỹ: ${vn(B.quy)} lượng</div>`
        + `<div class="bh-row" style="margin-top:6px"><span>Cống hiến bang: <b>${vn(cur)}</b>${cap < 5 ? ` / ${vn(next)}` : " (Tối đa)"}</span><span>Cống hiến cá nhân: <b style="color:#ffd54a">${vn(B.chCaNhan)}</b></span></div>`
        + `<div class="bh-bar"><i style="width:${pct}%"></i></div>`
        + `<div class="bh-row" style="margin-top:6px"><span class="bh-muted">Cống hiến nhanh:</span><div class="bh-row">`
        + `<button class="bh-btn" data-act="chGold" data-v="10">+10v lượng</button>`
        + `<button class="bh-btn" data-act="chGold" data-v="50">+50v lượng</button>`
        + `<button class="bh-btn" data-act="chGold" data-v="100">+100v lượng</button>`
        + `<button class="bh-btn" data-act="chKlh" data-v="1">+1 KLH</button>`
        + `<button class="bh-btn" data-act="chKlh" data-v="5">+5 KLH</button>`
        + `</div></div></div>`;

      if ((B.cho || []).length) {
        h += `<div class="bh-card"><div style="color:#ffd54a;font-weight:bold;margin-bottom:6px">Đơn xin gia nhập (${B.cho.length})</div><div class="bh-list">`;
        for (const d of B.cho) {
          h += `<div class="bh-item"><span><b>${esc(d.ten)}</b> <span class="bh-muted">(Cấp ${d.cap || 1})</span></span><div class="bh-row">`
            + `<button class="bh-btn grn" data-act="duyetOk" data-v="${esc(d.k)}">Duyệt</button>`
            + `<button class="bh-btn red" data-act="duyetNo" data-v="${esc(d.k)}">Từ chối</button></div></div>`;
        }
        h += `</div></div>`;
      }

      h += `<div class="bh-card"><div style="color:#ffd54a;font-weight:bold;margin-bottom:6px">Thành viên (${(B.tv || []).length})</div><div class="bh-list">`;
      for (const m of B.tv || []) {
        const isChu = B.cv === 4, canKick = B.cv >= 3 && m.cv < B.cv;
        h += `<div class="bh-item"><div><b>${esc(m.ten)}</b> <span style="color:${m.cv === 4 ? "#ffd54a" : "#7ee07e"}">[${esc(m.cvTen)}]</span> <span class="bh-muted">· CH: ${vn(m.ch)}</span></div><div class="bh-row">`
          + (isChu && m.cv !== 4 ? `<button class="bh-btn" data-act="chuyenChu" data-v="${esc(m.k)}">Nhường chủ</button>` : "")
          + (canKick ? `<button class="bh-btn red" data-act="duoi" data-v="${esc(m.k)}">Đuổi</button>` : "")
          + `</div></div>`;
      }
      h += `</div></div>`;

      h += `<div class="bh-card bh-row">`
        + (B.cv === 4 ? `<div class="bh-row"><input class="bh-inp bh-in-re" maxlength="20" placeholder="Tên bang mới (50v lượng)" style="width:180px"><button class="bh-btn" data-act="doiTen">Đổi tên</button></div><button class="bh-btn red" data-act="giaiTan">Giải tán bang</button>`
          : `<span class="bh-muted">Rời bang sẽ mất phúc lợi bị động của bang.</span><button class="bh-btn red" data-act="roi">Rời bang</button>`)
        + `</div>`;
    } else if (this.tab === 1) {
      const cap = B.cap || 1, pl = B.phucLoi || this.phucLoi || {}, moc = B.mocCap || this.mocCap;
      h += `<div class="bh-card"><div style="color:#ffd54a;font-weight:bold">Phúc lợi bị động toàn bang (tự cộng vào nhân vật qua chỉ số Phần 5)</div><div class="bh-muted">Cấp bang hiện tại: <b style="color:#7ee07e">Cấp ${cap}</b> (${vn(B.congHienTong)} CH)</div></div><div class="bh-grid">`;
      for (let lv = 1; lv <= 5; lv++) {
        const on = lv === cap, ok = cap >= lv, lines = pl[lv] || [];
        h += `<div class="bh-card" style="margin-bottom:0;border-color:${on ? "#7ee07e" : ok ? "#8a6c3a" : "#3a2e1d"};opacity:${ok ? 1 : .65}">`
          + `<div class="bh-row"><b style="color:${on ? "#7ee07e" : "#ffd54a"}">Cấp ${lv} ${on ? "(Đang hưởng)" : ok ? "(Đã mở)" : "(Chưa mở)"}</b><span class="bh-muted">≥ ${vn(moc[lv - 1] || 0)} CH</span></div>`
          + `<ul style="margin:6px 0 0 16px;padding:0;color:#e8d9b0">${lines.map((a) => `<li>${esc(fmtAttr(a))}</li>`).join("")}</ul></div>`;
      }
      h += `</div>`;
    } else {
      const ds = B.shop || this.shop || [];
      h += `<div class="bh-card bh-row"><span>Điểm cống hiến cá nhân hiện có: <b style="color:#ffd54a;font-size:14px">${vn(B.chCaNhan)} CH</b></span><span class="bh-muted">Kiếm thêm từ Dã Tẩu, Minh Chủ, Phong Lăng Độ, Săn Nhím & Điểm danh</span></div><div class="bh-grid">`;
      for (const s of ds) {
        h += `<div class="bh-item"><div><b style="color:#ffd54a">${esc(s.ten)}</b><div class="bh-muted">${esc(s.mo)}</div><div style="color:#7ee07e;font-size:11.5px">Giá: ${vn(s.ch)} CH</div></div>`
          + `<button class="bh-btn" data-act="mua" data-v="${esc(s.id)}"${(B.chCaNhan | 0) < s.ch ? " disabled" : ""}>Đổi</button></div>`;
      }
      h += `</div>`;
    }

    bodyEl.innerHTML = h;
  },
};
