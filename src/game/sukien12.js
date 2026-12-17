// Bảng Sự Kiện Giang Hồ 12 Tháng — 61 Sự Kiện Bách Niên Kỳ Lễ (Ctrl + E / icon Sự Kiện / Lễ Quan)

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const fmt = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
const iconUrl = (ic) => (ic ? `assets/web/icon/${ic}` : "");
const TIER_META = {
  1: "Sàn 1.5% EXP · +25–45 CN · +3–5 HMĐ · +5 DV · 25% PD/VD · 20% Xu · 8% P5",
  2: "Sàn 3.5% EXP · +50–80 CN · +6–10 HMĐ · +10 DV · 45% PD/VD · 35% Xu · 15% P5",
  3: "Sàn 6–8% EXP · +90–140 CN · +12–18 HMĐ · +20 DV · 70% PD/VD · 60% Xu · 25% P5",
};

export const SuKien12 = {
  api: null,
  el: null,
  win: null,
  on: false,
  data: null,
  selMonth: 0,
  selEvId: 0,
  busy: false,

  init(api) {
    this.api = api;
  },

  ensureDom() {
    if (this.el) return;
    const modal = document.createElement("div");
    modal.id = "jx-sk12-modal";
    modal.innerHTML = `<div class="sk12-win">
      <div class="sk12-head">
        <span class="sk12-title">Sự Kiện Giang Hồ 12 Tháng — 61 Sự Kiện Bách Niên Kỳ Lễ</span>
        <button type="button" class="sk12-close" title="Đóng (Esc)">×</button>
      </div>
      <div class="sk12-tabs"></div>
      <div class="sk12-subtabs"></div>
      <div class="sk12-banner"></div>
      <div class="sk12-aux"></div>
      <div class="sk12-body">
        <div class="sk12-left">
          <div class="sk12-sec-hdr">
            <span>Xưởng Ghép &amp; Sử Dụng Sự Kiện</span>
            <span class="sk12-evdiem"></span>
          </div>
          <div class="sk12-recipes"></div>
        </div>
        <div class="sk12-right">
          <div class="sk12-sec-hdr">
            <span>Thưởng Đạt Mốc</span>
            <span class="sk12-moc-pt">0 / 2.000</span>
          </div>
          <div class="sk12-pbar"><i class="sk12-pfill"></i></div>
          <div class="sk12-mocs"></div>
          <div class="sk12-moc-foot"></div>
        </div>
      </div>
      <div class="sk12-foot"></div>
    </div>`;
    document.body.appendChild(modal);
    this.el = modal;
    this.win = modal.querySelector(".sk12-win");

    modal.querySelector(".sk12-close").onclick = () => this.close();
    modal.onclick = (e) => {
      if (e.target === modal) this.close();
    };
    this._bindDrag(modal.querySelector(".sk12-head"), this.win);
    this._bindClicks();
  },

  _bindDrag(head, win) {
    let dx = 0, dy = 0, dragging = false;
    head.onmousedown = (e) => {
      if (e.target.closest(".sk12-close")) return;
      dragging = true;
      const r = win.getBoundingClientRect();
      dx = e.clientX - r.left;
      dy = e.clientY - r.top;
      win.style.position = "fixed";
      win.style.left = r.left + "px";
      win.style.top = r.top + "px";
      win.style.margin = "0";
      e.preventDefault();
    };
    addEventListener("mousemove", (e) => {
      if (!dragging) return;
      const x = Math.max(4, Math.min(innerWidth - win.offsetWidth - 4, e.clientX - dx));
      const y = Math.max(4, Math.min(innerHeight - win.offsetHeight - 4, e.clientY - dy));
      win.style.left = x + "px";
      win.style.top = y + "px";
    });
    addEventListener("mouseup", () => { dragging = false; });
  },

  _call(body) {
    if (!this.api || !this.api.net || this.busy) return Promise.resolve(null);
    this.busy = true;
    return this.api.net({
      thang: this.selMonth || undefined,
      evId: this.selEvId || undefined,
      ...body,
    }).then((r) => {
      this.busy = false;
      if (r && r.months) {
        this.data = r;
        this.selMonth = r.selMonth || this.selMonth || 1;
        this.selEvId = r.selEvId || (r.event && r.event.id) || this.selEvId;
      }
      if (this.on) this.render();
      return r;
    }).catch(() => {
      this.busy = false;
      return null;
    });
  },

  open(thang, evId) {
    this.ensureDom();
    if (thang) this.selMonth = thang | 0;
    if (evId) this.selEvId = evId | 0;
    this.on = true;
    this.el.classList.add("on");
    this.render();
    this._call({ viec: "bang12" });
  },

  close() {
    this.on = false;
    if (this.el) this.el.classList.remove("on");
  },

  toggle() {
    if (this.on) this.close();
    else this.open();
  },

  _bindClicks() {
    this.win.onclick = (e) => {
      const btn = e.target.closest("[data-act],[data-thang],[data-evid]");
      if (!btn || this.busy) return;
      if (btn.dataset.thang) {
        this.selMonth = +btn.dataset.thang;
        this.selEvId = 0;
        this._call({ viec: "bang12", thang: this.selMonth, evId: 0 });
        return;
      }
      if (btn.dataset.evid) {
        this.selEvId = +btn.dataset.evid;
        this._call({ viec: "bang12", thang: this.selMonth, evId: this.selEvId });
        return;
      }
      const act = btn.dataset.act;
      if (act === "mohop") {
        this._call({ viec: "moHop" });
      } else if (act === "gmactive") {
        const id = +btn.dataset.id || this.selEvId;
        this._call({ viec: "cauhinh", activeId: id }).then(() => this._call({ viec: "bang12" }));
      } else if (act === "muaaux") {
        this._call({ viec: "muaPhuLieu", k: btn.dataset.k, n: 1 });
      } else if (act === "ghep1") {
        this._call({ viec: "ghep", rid: btn.dataset.rid, n: 1 }).then(() => this._call({ viec: "bang12" }));
      } else if (act === "ghepmax") {
        const n = Math.max(1, +btn.dataset.max || 1);
        this._call({ viec: "ghep", rid: btn.dataset.rid, n }).then(() => this._call({ viec: "bang12" }));
      } else if (act === "dung") {
        this._call({ viec: "dungNhanh", k: btn.dataset.k, n: +btn.dataset.n || 1 });
      } else if (act === "nhanmoc") {
        this._call({ viec: "nhanMoc", idx: +btn.dataset.idx });
      } else if (act === "lammoi") {
        this._call({ viec: "lamMoiMoc" });
      }
    };
  },

  render() {
    if (!this.win) return;
    const d = this.data;
    if (!d || !d.event) {
      this.win.querySelector(".sk12-recipes").innerHTML = `<div class="sk12-loading">Đang tải dữ liệu sự kiện 12 tháng...</div>`;
      return;
    }
    const ev = d.event;
    const curM = this.selMonth || d.selMonth || d.curMonth;

    // 1. 12 Tab tháng (kèm số lượng sự kiện trong tháng)
    this.win.querySelector(".sk12-tabs").innerHTML = (d.months || []).map((m) => {
      const cls = ["sk12-tab", m.thang === curM ? "sel" : "", m.active ? "live" : ""].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" data-thang="${m.thang}" title="Tháng ${m.thang} (${m.count} sự kiện)">Th ${m.thang}<i>(${m.count})</i>${m.active ? "●" : ""}</button>`;
    }).join("");

    // 1b. Thanh chọn từng sự kiện trong tháng đang xem (5–6 sự kiện/tháng, tổng 61 sự kiện)
    this.win.querySelector(".sk12-subtabs").innerHTML = (d.monthSlots || []).map((s) => {
      const cls = ["sk12-sub", s.selected ? "sel" : "", s.active ? "live" : ""].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" data-evid="${s.evId}" title="#${s.evId}. ${esc(s.name)} (${esc(s.from)} – ${esc(s.to)})">
        <span class="sk12-sub-d">${esc(s.from)}–${esc(s.to)}</span>
        <span class="sk12-sub-n">${s.active ? "● " : ""}#${s.evId}. ${esc(s.name)}</span>
      </button>`;
    }).join("");

    // 2. Banner sự kiện đang chọn xem
    const ttTag = ev.isActive
      ? (d.paused ? `<span class="sk12-badge warn">Tạm dừng rơi · Vẫn ghép</span>` : `<span class="sk12-badge on">Đang mở · Rơi ${d.dropRate}%</span>`)
      : `<span class="sk12-badge off">Xem trước · Lịch ${esc(ev.from || "")}–${esc(ev.to || "")}</span>`;
    const gmBtn = d.isAdmin && !ev.isActive
      ? `<button type="button" class="sk12-btn gm" data-act="gmactive" data-id="${ev.id}">[GM] Bật</button>`
      : "";
    this.win.querySelector(".sk12-banner").innerHTML = `
      <div class="sk12-ban-l">
        <div class="sk12-ban-name">Tháng ${ev.thang} · #${ev.id}. ${esc(ev.name)} ${ttTag}</div>
        <div class="sk12-ban-desc">${esc(ev.desc)}</div>
      </div>
      <div class="sk12-ban-r">
        ${gmBtn}
        <span class="sk12-box-cnt">Hộp quà sự kiện: <b>${fmt(ev.hopTong)}</b></span>
        <button type="button" class="sk12-btn gold" data-act="mohop"${ev.isActive && ev.hopTong > 0 ? "" : " disabled"}>Mở Hết Túi</button>
      </div>`;

    // 3. Dải mua nhanh phụ liệu
    const auxHtml = (ev.phuLieu || []).map((p) => {
      const cls = p.co > 0 ? "sk12-aux-item ok" : "sk12-aux-item";
      const dis = ev.isActive ? "" : " disabled";
      return `<button type="button" class="${cls}" data-act="muaaux" data-k="${esc(p.k)}"${dis} title="Mua 5× ${esc(p.ten)} giá 10 vạn lượng">
        ${p.ic ? `<img src="${esc(iconUrl(p.ic))}" alt="">` : ""}
        <span class="sk12-aux-n">${esc(p.ten)} ×${p.sl} <i>(${p.co})</i></span>
        <span class="sk12-aux-g">10 Vạn</span>
      </button>`;
    }).join("");
    this.win.querySelector(".sk12-aux").innerHTML = `<span class="sk12-aux-lbl">Mua nhanh phụ liệu (5 cái/lần):</span><div class="sk12-aux-row">${auxHtml || "<i>Không cần phụ liệu riêng</i>"}</div>`;

    // 4. Cột trái: Xưởng ghép & dùng nhanh
    this.win.querySelector(".sk12-evdiem").textContent = ev.diemEv > 0 ? `Điểm Event: ${fmt(ev.diemEv)}` : `Cấp yêu cầu: ≥ ${ev.minLv}`;
    const recipeCards = (ev.recipes || []).map((r) => {
      const out = r.output;
      const tier = r.tier || 1;
      const rewTxt = [
        r.expNhan ? `EXP gốc ${fmt(r.expNhan)}` : "",
        r.evDiemNhan ? `+${r.evDiemNhan} điểm` : "",
        r.gold ? `-${Math.round(r.gold / 10000)} Vạn` : "",
      ].filter(Boolean).join(" · ");
      const ingHtml = (r.inputs || []).map((x) => `
        <span class="sk12-ing ${x.du ? "bright" : "dim"}" title="${esc(x.ten)} (đang có ${x.co}/${x.can})">
          ${x.ic ? `<img src="${esc(iconUrl(x.ic))}" alt="">` : ""}
          <b>${x.co}/${x.can}</b>
        </span>`).join("");
      const canCraft = ev.isActive && r.canLan > 0;
      const mainIc = out && out.ic ? out.ic : (r.inputs && r.inputs[0] ? r.inputs[0].ic : "");
      const useMax = out ? Math.min(200, Math.max(1, out.co | 0)) : 1;
      return `<div class="sk12-card${canCraft ? " ready" : ""}">
        <div class="sk12-card-ic">
          ${mainIc ? `<img src="${esc(iconUrl(mainIc))}" alt="">` : `<span class="sk12-ph">★</span>`}
          ${out ? `<em>×${out.co}</em>` : ""}
        </div>
        <div class="sk12-card-mid">
          <div class="sk12-card-name"><i class="sk12-tier t${tier}">B${tier}</i>${esc(out ? out.ten : r.ten)}</div>
          <div class="sk12-card-rew">${esc(rewTxt ? `${rewTxt} · ${TIER_META[tier]}` : TIER_META[tier])}</div>
          <div class="sk12-ings">${ingHtml || `<span class="sk12-ing ${ev.diemEv >= r.evDiemCan ? "bright" : "dim"}">${r.evDiemCan ? `Điểm ${ev.diemEv}/${r.evDiemCan}` : "Nhận 1 lần/ngày"}</span>`}</div>
        </div>
        <div class="sk12-card-acts">
          <div class="sk12-btn-row">
            <button type="button" class="sk12-btn" data-act="ghep1" data-rid="${esc(r.id)}"${canCraft ? "" : " disabled"}>Ghép x1</button>
            <button type="button" class="sk12-btn gold" data-act="ghepmax" data-rid="${esc(r.id)}" data-max="${r.canLan}"${canCraft ? "" : " disabled"}>Ghép (${r.canLan})</button>
          </div>
          ${out && out.usable ? `<div class="sk12-btn-row">
            <button type="button" class="sk12-btn use" data-act="dung" data-k="${esc(out.k)}" data-n="1"${out.canUse ? "" : " disabled"}>Dùng x1</button>
            <button type="button" class="sk12-btn use" data-act="dung" data-k="${esc(out.k)}" data-n="${useMax > 10 ? useMax : 10}"${out.canUse ? "" : " disabled"}>${useMax > 10 ? `Dùng (${useMax})` : "Dùng x10"}</button>
          </div>` : ""}
        </div>
      </div>`;
    }).join("");

    const shownDung = new Set((ev.recipes || []).map((r) => r.output && r.output.k).filter(Boolean));
    const extraDung = (ev.dungItems || []).filter((x) => !shownDung.has(x.k)).map((x) => {
      const tier = x.tier || 1;
      const useMax = Math.min(200, Math.max(1, x.co | 0));
      return `<div class="sk12-card${ev.isActive && x.co > 0 ? " ready" : ""}">
        <div class="sk12-card-ic">${x.ic ? `<img src="${esc(iconUrl(x.ic))}" alt="">` : ""}<em>×${x.co}</em></div>
        <div class="sk12-card-mid">
          <div class="sk12-card-name"><i class="sk12-tier t${tier}">B${tier}</i>${esc(x.ten)}</div>
          <div class="sk12-card-rew">${x.x2Min ? `x2 EXP ${x.x2Min}p · ` : ""}${esc(TIER_META[tier])}</div>
        </div>
        <div class="sk12-card-acts">
          <div class="sk12-btn-row">
            <button type="button" class="sk12-btn use" data-act="dung" data-k="${esc(x.k)}" data-n="1"${ev.isActive && x.co > 0 ? "" : " disabled"}>Dùng x1</button>
            <button type="button" class="sk12-btn use" data-act="dung" data-k="${esc(x.k)}" data-n="${useMax > 10 ? useMax : 10}"${ev.isActive && x.co > 0 ? "" : " disabled"}>${useMax > 10 ? `Dùng (${useMax})` : "Dùng x10"}</button>
          </div>
        </div>
      </div>`;
    }).join("");
    this.win.querySelector(".sk12-recipes").innerHTML = recipeCards + extraDung;

    // 5. Cột phải: Thưởng đạt mốc 500 / 1000 / 2000
    const M = d.moc || { diem: 0, chuKy: 1, milestones: [] };
    const pct = Math.max(0, Math.min(100, (M.diem / 2000) * 100));
    this.win.querySelector(".sk12-moc-pt").textContent = `${fmt(M.diem)} / 2.000`;
    this.win.querySelector(".sk12-pfill").style.width = `${pct}%`;
    this.win.querySelector(".sk12-mocs").innerHTML = (M.milestones || []).map((m) => {
      const btnCls = m.nhan ? "sk12-btn done" : (m.du ? "sk12-btn gold" : "sk12-btn");
      const btnTxt = m.nhan ? "Đã nhận" : (m.du ? "Nhận" : "Chưa đủ");
      const ptsTxt = [
        `+${Math.round(m.kn / 1000000)}Tr EXP (${Math.round((m.knPct || 0) * 100)}%)`,
        `+${m.cn} CN`,
        `+${m.hmd} HMĐ`,
        m.pd ? `+${m.pd} PD` : "",
        m.vd ? `+${m.vd} VD` : "",
        m.dv ? `+${m.dv} DV` : "",
        `+${Math.round(m.bac / 10000)} Vạn`,
        m.xu ? `+${m.xu} Xu` : "",
      ].filter(Boolean).join(" · ");
      return `<div class="sk12-mcard${m.du && !m.nhan ? " ready" : ""}${m.nhan ? " claimed" : ""}">
        <div class="sk12-mcard-top"><b>Mốc ${m.diem}</b><span>${fmt(Math.min(M.diem, m.diem))}/${m.diem}</span></div>
        <div class="sk12-mcard-body">
          ${m.ic ? `<img src="${esc(iconUrl(m.ic))}" alt="">` : ""}
          <div class="sk12-mcard-info">
            <div class="sk12-mcard-lbl">${esc(m.label)}</div>
            <div class="sk12-mcard-sub">${esc(ptsTxt)}</div>
          </div>
          <button type="button" class="${btnCls}" data-act="nhanmoc" data-idx="${m.idx}"${m.du && !m.nhan ? "" : " disabled"}>${btnTxt}</button>
        </div>
      </div>`;
    }).join("");
    const doneAll = (M.milestones || []).length > 0 && M.milestones.every((m) => m.nhan);
    this.win.querySelector(".sk12-moc-foot").innerHTML = `
      <button type="button" class="sk12-btn gold sk12-rst-btn" data-act="lammoi"${doneAll ? "" : " disabled"}>Làm Mới Chu Kỳ Mốc #${M.chuKy || 1}</button>`;

    // 6. Foot
    const h = d.hero || {};
    this.win.querySelector(".sk12-foot").innerHTML = `
      <span>Mở khóa toàn bộ ${d.totalEvents || 61} sự kiện · Không giới hạn lượt ghép &amp; dùng · <b>Ctrl + E</b></span>
      <span>Bạc: <b>${fmt(h.gold)}</b> · Xu: <b>${fmt(h.xu)}</b> · Cấp ${h.lvl | 0}</span>`;
  },
};
