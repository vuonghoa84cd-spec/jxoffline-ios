// Khung Danh Hiệp theo giao diện XOYO (名侠系统 — anh Khoai 14/12: "làm khung giao diện như xoyo ... ưu tiên tài nguyên 100% giống xoyo").
// Bố cục lấy nguyên tọa độ các tệp XOYO Ui/ui3_1024/servant/*.ini + servantpage_{manage,draw,qingyuan,allservant}.ini; hình là SPR gốc XOYO
// (spr/Ui4/主界面/名侠/..., spr/npcres/... dáng đứng, spr/item/script/mingxia/...) đổi sang PNG ở assets/web/ui/danh-hiep (index.json: đường
// dẫn SPR -> [tệp, rộng, cao, số khung, tâm x, tâm y, ms/khung]); sv.json: hình tên / chân dung / dáng đứng của 20 Danh Hiệp (settings/servant/servant.txt).
// Chữ Trung trên hình tên Danh Hiệp / tên Tình Duyên thay bằng chữ Việt vẽ cùng vị trí. Máy chủ: may-chu/danh-hiep.js { hd:"dh", ui:1 } trả { dh }.
import { Net } from "./net.js";
import { ItemDB } from "./itemdb.js";
import { XoyoUi } from "./xoyoui.js";

const GOC = "assets/web/ui/danh-hiep/";
const so = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const HE5 = ["金", "木", "水", "火", "土"]; // hệ 1..5 -> hình XOYO
const MX = "\\spr\\ui4\\主界面\\名侠\\";
const CSS = `
#dh-modal{position:fixed;inset:0;z-index:953;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.45);font:12px/14px var(--jx),Tahoma,sans-serif;color:#f3ead7;user-select:none}
#dh-modal.on{display:flex}
#dh-modal .dhw{position:relative;width:643px;height:475px;transform-origin:center center}
#dh-modal .a{position:absolute;background-repeat:no-repeat}
#dh-modal .t{position:absolute;white-space:nowrap;overflow:hidden;text-shadow:1px 1px 0 #000}
#dh-modal .t.w{white-space:normal}
#dh-modal .c{text-align:center}#dh-modal .r{text-align:right}
#dh-modal .b{position:absolute;cursor:pointer;display:flex;align-items:center;justify-content:center;color:rgb(243,194,90);text-shadow:1px 1px 0 #000}
#dh-modal .b:hover{color:rgb(124,255,125)}#dh-modal .b.off{color:rgb(77,77,77);cursor:default}
#dh-modal .sc{position:absolute;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:#8a6a35 transparent}
#dh-modal .v{position:absolute;writing-mode:vertical-rl;text-orientation:upright;font-size:15px;line-height:17px;color:#ffe38a;letter-spacing:-1px;text-shadow:1px 1px 0 #000,0 0 3px #3a1d00}
#dh-modal .g{filter:grayscale(1) brightness(.55)}
#dh-modal .pk{cursor:pointer}
#dh-modal .ani{image-rendering:auto}
`;

export const DanhHiep = {
  A: null, el: null, IX: null, SV: null, d: null, trang: "my", con: "info", chon: 0, ho: 1, qy: 1, pAll: 0, phuChon: 0, _anim: [], _tai: null,
  tai() {
    if (this._tai) return this._tai;
    this._tai = Promise.all([fetch(GOC + "index.json?v=1214c").then((r) => r.json()), fetch(GOC + "sv.json?v=1214").then((r) => r.json())])
      .then(([ix, sv]) => { this.IX = ix; this.SV = sv; })
      .catch((e) => { this._tai = null; throw e; });
    return this._tai;
  },
  // ---------- dựng hình ----------
  ix(p) { return this.IX && this.IX[String(p).toLowerCase()]; },
  // ảnh SPR (khung f) đặt ở (x, y); p là đường dẫn đầy đủ hoặc rút gọn sau "名侠\"
  im(p, x, y, f = 0, o = {}) {
    const k = p.startsWith("\\") ? p : MX + p, I = this.ix(k); if (!I) return "";
    const [nm, w, h, n] = I, fr = Math.min(f, n - 1);
    const W = o.w != null ? o.w : w;
    return `<div class="a ${o.cls || ""}" ${o.at || ""} style="left:${x}px;top:${y}px;width:${W}px;height:${h}px;background-image:url(${GOC}${nm}.png);background-position:${-fr * w}px 0;${o.st || ""}"></div>`;
  },
  // dáng đứng / hiệu ứng nhiều khung: neo (tâm SPR) tại (x, y)
  ani(p, x, y, o = {}) {
    const I = this.ix(p) || (o.thay && this.ix(o.thay)); if (!I) return "";
    const [nm, w, h, n, rawCx, rawCy, iv] = I, id = "a" + Math.random().toString(36).slice(2, 8);
    const cx = rawCx >= 0 && rawCx <= w ? rawCx : Math.round(w * 0.4);
    const cy = rawCy >= 0 && rawCy <= h ? rawCy : Math.round(h * 0.88);
    this._anim.push({ id, w, n, iv: Math.max(40, (iv | 0) > 1 ? iv : 90) });
    const sc = o.sc || 1;
    return `<div id="${id}" class="a ani ${o.cls || ""}" style="left:${x - cx * sc}px;top:${y - cy * sc}px;width:${w}px;height:${h}px;background-image:url(${GOC}${nm}.png);transform:scale(${sc});transform-origin:0 0;${o.st || ""}"></div>`;
  },
  t(x, y, w, h, s, o = {}) {
    const col = o.c || "#f3ead7";
    return `<div class="t ${o.cls || ""}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;color:${col};font-size:${o.f || 12}px;line-height:${o.lh || (o.f || 12) + 2}px;${o.st || ""}">${s}</div>`;
  },
  // nút sprite XOYO (khung 0 thường / 1 rê chuột / 2 nhấn / 3 tắt)
  btn(p, x, y, lab, act, n, o = {}) {
    const k = p.startsWith("\\") ? p : MX + p, I = this.ix(k); if (!I) return "";
    const [nm, w, h, fr] = I, off = o.off ? " off" : "";
    const f0 = o.sel ? Math.min(1, fr - 1) : o.off && fr > 3 ? 3 : 0;
    return `<div class="b${off}" data-act="${o.off ? "" : act}" data-n="${n == null ? "" : n}" data-f="${fr}" data-w="${w}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:url(${GOC}${nm}.png) ${-f0 * w}px 0 no-repeat;font-size:${o.f || 12}px;padding-top:${o.py || 0}px;${o.st || ""}">${lab || ""}</div>`;
  },
  vten(x, y, ten, o = {}) { const w = o.w || 64; return `<div class="a" style="left:${x - w / 2}px;top:${y}px;width:${w}px;display:flex;flex-direction:column;align-items:center;font-size:${o.f || 15}px;line-height:${(o.f || 15) + 3}px;color:${o.c || "#ffe38a"};text-shadow:1px 1px 0 #000,0 0 3px #3a1d00">${String(ten).split(/\s+/).map((w2) => `<span>${esc(w2)}</span>`).join("")}</div>`; },
  tieuDe(x, y, w, h, s, f) { return `<div class="t c" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;font:bold ${f || 20}px/${h}px 'Times New Roman',serif;color:#ffe9a6;text-shadow:0 0 4px #7a3d00,1px 1px 0 #000;letter-spacing:1px">${s}</div>`; },
  ic(k) { const x = ItemDB.item && ItemDB.item(k); return x && x.ic ? "assets/web/icon/" + x.ic : ""; },
  icon(k, x, y, s = 24) { const u = this.ic(k); return u ? `<img class="a" src="${u}" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px" draggable="false">` : ""; },
  sv(id) { return (this.SV && this.SV.sv[id]) || {}; },
  avatar(x, y, id) { const s = this.sv(id); return this.ix(s.av) ? this.im(s.av, x, y) : this.ani(s.rut || s.dung, x + 25, y + 46, { sc: 0.42, st: "clip-path:inset(0 0 0 0)" }); },
  vat(k) { const v = this.d && this.d.vat[k]; return v ? v[0] | 0 : 0; },
  tenVat(k) { const v = this.d && this.d.vat[k]; return v ? v[1] : ""; },
  khoaVat(k) { const v = this.d && this.d.vat[k]; return v ? v[2] : "p5:dh:" + k; },

  // ---------- khung ----------
  _dom() {
    if (this.el) return;
    if (!document.getElementById("dh-css")) { const s = document.createElement("style"); s.id = "dh-css"; s.textContent = CSS; document.head.appendChild(s); }
    const el = document.createElement("div"); el.id = "dh-modal";
    const w = document.createElement("div"); w.className = "dhw";
    document.body.appendChild(el); this.el = el; this.w = w;
    XoyoUi.ganDoc(el, w, 643, 475, { title: "Giang Hồ Danh Hiệp", onClose: () => this.dong() });
    el.addEventListener("pointerover", (e) => { const b = e.target.closest(".b"); if (b && !b.classList.contains("off") && +b.dataset.f > 1 && !b.dataset.sel) b.style.backgroundPositionX = -b.dataset.w + "px"; });
    el.addEventListener("pointerout", (e) => { const b = e.target.closest(".b"); if (b && !b.classList.contains("off") && !b.dataset.sel) b.style.backgroundPositionX = "0px"; });
    el.addEventListener("click", (e) => {
      if (e.target === el) return this.dong();
      const b = e.target.closest("[data-act]"); if (!b || !b.dataset.act) return;
      this.bam(b.dataset.act, b.dataset.n);
    });
  },
  co() { if (this.el && this.el._co) this.el._co(); },
  chay() {
    if (!this.el || !this.el.classList.contains("on")) return;
    const now = performance.now();
    for (const a of this._anim) { const e = document.getElementById(a.id); if (!e) continue; const f = Math.floor(now / a.iv) % a.n; e.style.backgroundPositionX = -f * a.w + "px"; }
  },
  dong() {
    if (this.el) this.el.classList.remove("on");
    if (this._t) { clearInterval(this._t); this._t = 0; }
  },
  async mo(A, d) {
    this.A = A; this._dom();
    await this.tai().catch(() => null);
    if (!this.IX) return A.P.hud.msg("Không tải được hình giao diện Danh Hiệp");
    if (d) this.d = d;
    if (!this.chon) { const c = (this.d.ds || []).find((x) => x.s); this.chon = c ? c.id : 0; }
    this.el.classList.add("on"); this.co(); this.ve();
    if (!this._t) this._t = setInterval(() => this.chay(), 45);
  },
  async goi(b, im) {
    const A = this.A, h = A && A.hero(); if (!h) return null;
    try {
      const j = await Net.viemDe(h.slot | 0, { hd: "dh", ui: 1, ...b });
      A.applyServer(j);
      if (!im) { for (const t of j.tin || []) A.P.hud.msg(String(t)); if (j.msg) A.P.hud.msg(String(j.msg)); }
      if (j.dh) { this.d = j.dh; }
      return j;
    } catch (e) { if (!im && e.ma !== "het-phien") A.P.hud.msg(e.message); return null; }
  },
  async lam(b) { const j = await this.goi(b); if (j) this.ve(); return j; },
  async bam(a, n) {
    const X = this.d;
    switch (a) {
      case "dong": case "close": return this.dong();
      case "trang": this.trang = n; return this.ve();
      case "con": this.con = n; this.phuChon = 0; return this.ve();
      case "chon": this.chon = +n; return this.ve();
      case "ra": return this.lam({ viec: "ra", n });
      case "len": return this.lam({ viec: "len", n: String(this.chon) });
      case "giai": return this.lam({ viec: "giai", n: String(this.chon) });
      case "tay": { const s = this.cur(); if (!s || !s.s || !s.s.tay) return; const k = s.s.tay.k.find((k) => this.vat(k) >= s.s.tay.n) || s.s.tay.k[0];
        let lan = +n || 1, tong = 0, j = null;
        for (let i = 0; i < lan; i++) { j = await this.goi({ viec: "tay", n: `${this.chon}:${k}` }, true); if (!j) { if (!i) await this.goi({ viec: "tay", n: `${this.chon}:${k}` }); break; } const m = /\+(\d+)/.exec(j.msg || ""); tong += m ? +m[1] : 0; const c = this.cur(); if (!c.s.tay || this.vat(k) < c.s.tay.n) break; }
        if (tong) this.A.P.hud.msg(`Tẩy tủy: tư chất +${tong}`); return this.ve(); }
      case "phu": this.phuChon = +n; return this.ve();
      case "kham": if (!this.phuChon) return this.A.P.hud.msg("Chọn Ngũ Hành Phù ở cột trái trước"); { const j = await this.lam({ viec: "khamVao", n: `${this.chon}:${this.phuChon}` }); if (j) this.phuChon = 0; return; }
      case "doiPhu": if (!this.phuChon) return this.A.P.hud.msg("Chọn Ngũ Hành Phù muốn đổi"); return this.lam({ viec: "doiPhu", n: `${this.phuChon}:1` });
      case "moHop": return this.lam({ viec: "moHop", n });
      case "ho": this.ho = +n; return this.ve();
      case "thu": { const j = await this.goi({ viec: "thu", n: `${this.ho}:${n}` }, true); if (!j) { await this.goi({ viec: "thu", n: `${this.ho}:${n}` }); return; } this.hieuUng(); this.ve(); setTimeout(() => { this._hu = 0; this.ketQua(j.nhan || []); this.ve(); }, 900); return; }
      case "kq": this.kqDs = null; return this.ve();
      case "qy": this.qy = +n; return this.ve();
      case "tdLen": return this.lam({ viec: "tdLen", n: `${this.qy}:${n}` });
      case "pAll": this.pAll = Math.max(0, Math.min(1, this.pAll + +n)); return this.ve();
      case "xemAll": this.xemId = +n; return this.ve();
      case "dongAll": this.xemId = 0; return this.ve();
      case "moi": { const j = await this.lam({ viec: "moi", n }); if (j && j.dh) { this.chon = +n; } return; }
      case "doiTin": return this.lam({ viec: "doiTin", n });
      case "gt": for (const t of (X && X.gt) || []) this.A.P.hud.msg(t); return;
      case "shop": { this.dong(); const m = await import("./viemde.js"); return m.ViemDe.goi({ hd: "dh", viec: "shop" }); }
    }
  },
  cur() { return (this.d.ds || []).find((x) => x.id === this.chon) || null; },
  hieuUng() { this._hu = performance.now(); },
  ketQua(ds) { this.kqDs = ds; },

  ve() {
    if (!this.d || !this.w) return;
    this._anim = [];
    const T = [["my", "Danh Hiệp của ta", 10], ["thu", "Chiêu mộ", 110], ["qy", "Tình Duyên", 210], ["all", "Danh Hiệp Lục", 310]];
    let h = this.im("名侠系统底版.spr", 0, 0);
    h += this.t(223, 7, 200, 16, "Giang Hồ Danh Hiệp", { cls: "c", c: "#ffe9a6", f: 14 });
    h += this.btn("\\spr\\ui4\\common\\关闭.spr", 616, 3, "", "close"); // "close": phím Esc (windows.js) bấm nút này
    // PageSet (6, 29): nút trang 分区按钮 + nội dung trang
    for (const [k, ten, x] of T) h += this.btn("\\spr\\ui4\\主界面\\新商店\\分区按钮.spr", 6 + x, 29, ten, "trang", k, { sel: this.trang === k, f: 13, st: this.trang === k ? "color:#fff3b0" : "" });
    if (this.trang === "my") h += `<div class="a" style="left:3px;top:72px;width:629px;height:400px">${this.pMy()}</div>`;
    if (this.trang === "thu") h += `<div class="a" style="left:8px;top:72px;width:633px;height:398px">${this.pThu()}</div>`;
    if (this.trang === "qy") h += `<div class="a" style="left:8px;top:72px;width:629px;height:392px">${this.pQy()}</div>`;
    if (this.trang === "all") h += `<div class="a" style="left:11px;top:72px;width:629px;height:400px">${this.pAll2()}</div>`;
    if (this.kqDs) h += this.pKq();
    this.w.innerHTML = h;
    // vị trí cuộn danh sách
    const sc = this.w.querySelector(".sc[data-k]"); if (sc && this._sc != null) sc.scrollTop = this._sc;
    if (sc) sc.addEventListener("scroll", () => { this._sc = sc.scrollTop; });
  },

  // ===== Trang "Danh Hiệp của ta" (servantpage_manage.ini) =====
  pMy() {
    const X = this.d, mine = X.ds.filter((x) => x.s), soRa = mine.filter((x) => x.s.on).length;
    let h = this.im("名侠列表底.spr", 8, 5) + this.t(8, 9, 189, 14, "Danh sách Danh Hiệp", { cls: "c", c: "rgb(18,120,193)", f: 13 });
    let li = "";
    mine.forEach((x, i) => {
      const s = x.s, y = 1 + i * 79, hx = HE5[(x.he || 1) - 1];
      li += `<div class="a pk" data-act="chon" data-n="${x.id}" style="left:3px;top:${y}px;width:168px;height:78px">`
        + this.im("名侠底.spr", 0, 0)
        + this.im(`头像框-${hx}.spr`, 3, 3) + `<div class="a" style="left:5px;top:5px;width:50px;height:50px;overflow:hidden">${this.avatar(0, 0, x.id)}</div>`
        + this.t(35, 43, 20, 14, s.lv, { cls: "r", c: "rgb(255,253,122)", f: 13 })
        + this.t(64, 14, 74, 14, esc(x.ten), { c: "#ffe9a6", f: 11.5 })
        + this.t(70, 35, 98, 14, `Chiến lực ${so(s.pw)}`, { c: "#c9b98f", f: 11 })
        + this.im(s.r > 0 ? `图标\\亮${Math.min(5, s.r)}星.spr` : "图标\\灰5星.spr", 4, 58)
        + `<div data-act="ra" data-n="${x.id}" title="Ra trận">${this.im("勾选框.spr", 139, 5, s.on ? 1 : 0)}</div>`
        + (x.id === this.chon ? this.im("名侠选框.spr", 0, 0) : "") + `</div>`;
    });
    h += `<div class="sc" data-k="my" style="left:8px;top:25px;width:189px;height:280px">${li}<div style="height:${mine.length * 79 + 4}px"></div></div>`;
    const c = this.cur();
    if (!mine.length || !c || !c.s) {
      h += this.t(300, 120, 260, 150, mine.length ? "Chọn một Danh Hiệp ở danh sách bên trái." : "Đại hiệp chưa có Danh Hiệp nào.<br><br>Vào trang <b style='color:#ffd54a'>Chiêu mộ</b> dùng Danh Hiệp Giản Lục để nhận Tín vật, hoặc trang <b style='color:#ffd54a'>Danh Hiệp Lục</b> để chiêu mộ khi đủ Tín vật.", { cls: "w", c: "#e8d9b0", f: 13, lh: 18 });
    } else {
      const CON = [["info", "Chi tiết", 220], ["equip", "Khảm phù", 300], ["upgrade", "Thăng cấp", 380], ["wash", "Tẩy tủy", 460], ["addstar", "Thăng giai", 540]];
      for (const [k, ten, x] of CON) h += this.btn("\\spr\\ui4\\common\\大按钮二字.spr", x, 8, ten, "con", k, { sel: this.con === k, st: this.con === k ? "color:#7cff7d" : "" });
      h += `<div class="a" style="left:200px;top:36px;width:433px;height:280px">${this["c_" + this.con](c)}</div>`;
    }
    // đội ra trận (上阵底版)
    h += `<div class="a" style="left:6px;top:308px;width:631px;height:90px">` + this.im("上阵底版.spr", 0, 0) + this.im("上阵标题框.spr", 3, 3)
      + this.vten(13, 16, "Ra trận", { f: 12, w: 20, c: "#ffe9a6" })
      + this.im("名侠情缘\\编队底.spr", 25, 19) + this.t(24, 36, 20, 14, `${soRa}/${X.ra}`, { cls: "c", c: "#c9b98f", f: 10 });
    const ra = mine.filter((x) => x.s.on);
    for (let i = 0; i < 4; i++) {
      const x = ra[i], L = 42 + i * 147;
      h += `<div class="a" style="left:${L}px;top:5px;width:147px;height:80px">` + this.im("上阵名侠底.spr", 0, 0);
      if (x) h += this.im(`头像框-${HE5[x.he - 1]}.spr`, 4, 3) + `<div class="a pk" data-act="chon" data-n="${x.id}" style="left:6px;top:5px;width:50px;height:50px;overflow:hidden">${this.avatar(0, 0, x.id)}</div>`
        + this.t(36, 43, 20, 14, x.s.lv, { cls: "r", c: "rgb(255,253,122)", f: 13 })
        + this.t(3, 60, 56, 14, esc(x.ten), { cls: "c", c: "#ffe9a6", f: 11 })
        + this.im("绝技框.spr", 79, 10) + `<div class="a" style="left:83px;top:14px;width:36px;height:36px;overflow:hidden;border-radius:3px">${this.avatar(-7, -7, x.id)}</div>`
        + this.t(102, 40, 20, 14, x.s.kyLv, { cls: "r", c: "rgb(255,253,122)", f: 12 })
        + this.t(58, 60, 87, 12, esc(x.kyTen), { cls: "c", c: "#9fd8ff", f: 9.5 });
      else h += this.t(0, 34, 147, 14, "— trống —", { cls: "c", c: "#6d6047" });
      h += `</div>`;
    }
    return h + `</div>`;
  },
  // Chi tiết (servant_info.ini)
  c_info(x) {
    const s = x.s, hx = HE5[x.he - 1], sv = this.sv(x.id);
    let h = this.im("名侠详情底.spr", 0, 0) + this.im("名侠底座.spr", 40, 192);
    h += this.ani(sv.dung, 175, 232, { thay: sv.rut });
    h += this.vten(250, 34, x.ten) + this.im(`五行标识-${hx}.spr`, 243, 12);
    h += this.t(70, 250, 72, 14, `Hệ ${this.d.he[x.he]}`, { c: "#c9b98f" }) + this.t(130, 256, 60, 14, "Chiến lực", { c: "#c9b98f" }) + this.t(185, 255, 90, 14, so(s.pw), { c: "#ffd54a", f: 13 });
    h += this.im("符文底.spr", 5, 25) + this.t(5, 30, 67, 14, "Phù", { cls: "c", c: "#ffe9a6" });
    for (let i = 0; i < 5; i++) {
      h += this.im(`符文框-${HE5[i]}.spr`, 21, 60 + 41 * i);
      const id = s.st[i]; if (id) h += this.icon("p5:dh:" + (5574 + id), 27, 66 + 41 * i);
    }
    h += `<div class="a" style="left:265px;top:0;width:168px;height:278px">` + this.im("绝技信息底.spr", 0, 0) + this.im("绝技框.spr", 30, 10)
      + `<div class="a" style="left:34px;top:14px;width:36px;height:36px;overflow:hidden;border-radius:3px">${this.avatar(-7, -7, x.id)}</div>`
      + this.t(53, 40, 20, 14, s.kyLv, { cls: "r", c: "rgb(255,253,122)", f: 13 })
      + this.t(80, 12, 86, 46, `<span style="color:#ffd54a">●Tuyệt kỹ●</span><br>${esc(x.kyTen)}`, { cls: "w", f: 11, lh: 13 });
    s.tt.slice(0, 5).forEach((t, i) => { h += this.t(15, 65 + 30 * i, 148, 30, esc(t), { cls: "w", c: "#9fe39f", f: 11.5 }); });
    if (s.kyLv < 60) h += this.t(10, 205, 150, 14, "【Cấp sau】", { cls: "c", c: "#ffe9a6" }) + this.t(10, 220, 150, 28, s.ttSau.map(esc).join("; "), { cls: "w c", c: "#8a8a8a", f: 10.5, lh: 12 })
      + this.t(10, 248, 150, 14, "Cần chiến lực Danh Hiệp đạt", { cls: "c", c: "#c9b98f", f: 11 }) + this.t(10, 261, 150, 14, so(s.pwSau), { cls: "c", c: "#ffd54a" });
    else h += this.t(10, 240, 150, 14, "Tuyệt kỹ đã đạt cấp tối đa", { cls: "c", c: "#7ee07e" });
    h += `</div>`;
    h += `<div data-act="gt" title="Giới thiệu">${this.btn("\\spr\\ui4\\主界面\\侠峰论剑\\活动介绍按钮.spr", 4, 4, "", "gt")}</div>`;
    h += this.btn("\\spr\\ui4\\common\\大按钮二字.spr", 80, 4, s.on ? "Nghỉ" : "Ra trận", "ra", x.id);
    return h;
  },
  // Khảm phù (servant_equip.ini)
  c_equip(x) {
    const s = x.s, X = this.d;
    let h = this.im("装备符文底.spr", 0, 0) + this.im("符文底1.spr", 0, 0) + this.t(0, 7, 117, 14, "Ngũ Hành Phù", { cls: "c", c: "#ffe9a6" });
    let li = "";
    X.phu.forEach((p, i) => {
      const cu = s.st[p.he - 1], dung = !cu || p.lv > this.lvPhu(cu);
      li += `<div class="a pk ${dung ? "" : "g"}" data-act="phu" data-n="${p.id}" style="left:0;top:${i * 48}px;width:117px;height:48px">`
        + this.im(`符文框-${HE5[p.he - 1]}.spr`, 8, 5) + this.icon(p.k, 14, 11)
        + this.t(45, 6, 70, 14, esc(p.ten), { c: ["", "#e8e8e8", "#7ee07e", "#6cb8ff", "#d07cff", "#ffb347"][p.lv], f: 11 })
        + this.t(45, 21, 70, 14, `+${p.pw} · ×${p.n}`, { c: "#c9b98f", f: 11 })
        + (this.phuChon === p.id ? this.im("符文选框.spr", 0, 0) : "") + `</div>`;
    });
    if (!X.phu.length) li = this.t(4, 10, 109, 60, "Chưa có phù.<br>Mở Phù Bảo Hạp để nhận.", { cls: "w c", c: "#a99a7c", lh: 16 });
    h += `<div class="sc" style="left:0;top:28px;width:117px;height:205px">${li}</div>`;
    // hộp Phù Bảo Hạp
    [5600, 5601, 5602, 5603].forEach((k, i) => { const n = this.vat(k); h += `<div class="a pk ${n ? "" : "g"}" data-act="${n ? "moHop" : ""}" data-n="${k}" title="Mở ${esc(this.tenVat(k))} (${n})">` + this.im("\\spr\\ui4\\主界面\\秘籍战技\\道具框.spr", 4 + i * 28, 238, 0, { w: 34 }) + this.icon(this.khoaVat(k), 9 + i * 28, 243) + this.t(4 + i * 28, 262, 26, 12, n, { cls: "r", c: "#fff", f: 10 }) + `</div>`; });
    const p = X.phu.find((q) => q.id === this.phuChon);
    h += this.t(130, 15, 290, 14, `Khảm Ngũ Hành Phù cho <span style="color:#ffd54a">${esc(x.ten)}</span>`, { cls: "c", c: "#e8d9b0" });
    for (let i = 0; i < 5; i++) {
      const id = s.st[i]; h += this.im(`符文框-${HE5[i]}.spr`, 140 + i * 56, 40) + (id ? this.icon("p5:dh:" + (5574 + id), 146 + i * 56, 46) : "")
        + this.t(132 + i * 56, 78, 52, 12, id ? this.d.pham[this.lvPhu(id)].replace(" phẩm", "") : this.d.he[i + 1], { cls: "c", c: id ? "#ffd54a" : "#7d6f55", f: 10.5 });
    }
    h += this.t(200, 100, 160, 14, p ? esc(p.ten) : "Chọn phù ở cột trái", { cls: "c", c: p ? "#ffd54a" : "#a99a7c" });
    h += this.im("道具亮框.spr", 262, 118) + (p ? this.icon(p.k, 268, 124) : "");
    if (p) { const cu = s.st[p.he - 1]; h += this.t(180, 162, 200, 14, `Chiến lực +${p.pw}`, { cls: "c", c: "#7ee07e" }) + this.t(150, 180, 260, 30, cu && this.lvPhu(cu) >= p.lv ? "Ô này đã có phù phẩm bằng hoặc cao hơn" : (cu ? "Thay phù cũ (phù cũ mất)" : "Phù khảm vào không tháo ra được"), { cls: "w c", c: "#c9b98f", f: 11 }) + (p.ra > 0 ? this.t(150, 208, 260, 14, `Hoặc đổi ra ${p.ra} Tẩy Tủy Phạt Mạch Đan`, { cls: "c", c: "#8a8a8a", f: 11 }) : ""); }
    h += this.btn("抽一次按钮.spr", 160, 233, "Khảm", "kham", "", { off: !p, f: 13 }) + this.btn("抽一次按钮.spr", 315, 233, "Đổi đan", "doiPhu", "", { off: !p || !(p.ra > 0), f: 13 });
    return h;
  },
  lvPhu(id) { return ((+id - 1) % 5) + 1; }, // mã phù 1–25: hệ = ceil(id/5), phẩm = (id-1)%5+1 (danh-hiep.json da)
  // dòng "hiện tại -> sau" (thanh tiến độ ngắn)
  dong3(y, ten, a, b, A, B, fg) {
    const bar = (x, v, m) => this.im("进度条底-短.spr", x, 0) + this.im(fg, x + 4, 4, 0, { w: Math.round(129 * Math.max(0, Math.min(1, m ? v / m : 1))) }) + this.t(x + 4, 3, 129, 12, `${so(v)}/${so(m)}`, { cls: "c", c: "#fff", f: 11 });
    return `<div class="a" style="left:0;top:${y}px;width:433px;height:35px">` + this.t(8, 3, 70, 14, ten, { c: "#ffe9a6" }) + bar(67, a, A) + this.im("箭头.spr", 215, 4) + bar(290, b, B) + `</div>`;
  },
  dongCl(y, a, b) {
    return `<div class="a" style="left:0;top:${y}px;width:433px;height:35px">` + this.t(8, 0, 70, 14, "Chiến lực", { c: "#ffe9a6" }) + this.t(67, 0, 137, 20, so(a), { cls: "c", c: "#fff", f: 13 })
      + this.im("箭头.spr", 215, 4) + this.t(290, 0, 70, 20, so(b), { cls: "c", c: "#fff", f: 13 }) + this.t(360, 0, 70, 20, b > a ? `↑${so(b - a)}` : "", { c: "#7ee07e", f: 13 }) + `</div>`;
  },
  vatO(x, y, k, can) {
    const co = this.vat(k);
    return `<div class="a" style="left:${x}px;top:${y}px;width:34px;height:34px">` + this.im("\\spr\\ui4\\主界面\\秘籍战技\\道具框.spr", 0, 0) + this.icon(this.khoaVat(k), 5, 5)
      + this.t(-34, 35, 102, 14, esc(this.tenVat(k)), { cls: "c", c: "#e8d9b0", f: 11 }) + this.t(-34, 50, 102, 14, `${so(co)}/${so(can)}`, { cls: "c", c: co >= can ? "#7ee07e" : "#ff6b6b", f: 11 }) + `</div>`;
  },
  // Thăng cấp (servant_upgrade.ini)
  c_upgrade(x) {
    const s = x.s, L = s.len;
    let h = this.im("名将升阶底.spr", 0, 0);
    h += this.dong3(36, "Cấp", s.lv, L ? s.lv + 1 : s.lv, s.lvMax, s.lvMax, "进度条-短1.spr");
    h += this.dong3(77, "Tư chất", s.q, s.q, s.gh, L ? L.sau.gh : s.gh, "进度条-短2.spr");
    h += this.dongCl(118, s.pw, L ? L.sau.pw : s.pw);
    h += this.im("分割线.spr", 0, 150) + this.t(0, 147, 429, 14, "Tiêu hao", { cls: "c", c: "#ffe9a6" });
    if (L) { const ds = [[L.k, L.n]]; if (L.pha) ds.push([L.pha.k, L.pha.n]); ds.forEach(([k, n], i) => { h += this.vatO(ds.length === 1 ? 194 : 150 + i * 90, 170, k, n); }); }
    else h += this.t(0, 190, 433, 14, "Đã đạt cấp tối đa", { cls: "c", c: "#7ee07e" });
    h += this.btn("抽一次按钮.spr", 160, 240, L && L.pha ? "Đột phá" : "Thăng cấp", "len", "", { off: !L, f: 13 });
    return h + `<div data-act="gt">${this.btn("\\spr\\ui4\\主界面\\侠峰论剑\\活动介绍按钮.spr", 411, 6, "", "gt")}</div>`;
  },
  // Tẩy tủy (servant_wash.ini)
  c_wash(x) {
    const s = x.s, W = s.tay;
    let h = this.im("名将升阶底.spr", 0, 0);
    h += this.t(8, 48, 90, 14, "Tiến độ tư chất", { c: "#ffe9a6" }) + this.im("进度条底-长.spr", 100, 45) + this.im("进度条-长.spr", 104, 49, 0, { w: Math.round(227 * Math.min(1, s.q / s.gh)) })
      + this.t(104, 48, 227, 12, `${so(s.q)}/${so(s.gh)}`, { cls: "c", c: "#fff", f: 11 });
    h += this.t(8, 95, 84, 14, "Chiến lực", { c: "#ffe9a6" }) + this.t(150, 95, 100, 14, so(s.pw), { cls: "c", c: "#fff", f: 13 });
    h += this.im("分割线.spr", 0, 150) + this.t(0, 147, 429, 14, "Tiêu hao", { cls: "c", c: "#ffe9a6" });
    if (W) W.k.forEach((k, i) => { h += this.vatO(W.k.length === 1 ? 197 : 150 + i * 94, 170, k, W.n); });
    else h += this.t(0, 185, 433, 30, "Tư chất đã đạt giới hạn — hãy Thăng cấp (đột phá) hoặc Thăng giai để nâng giới hạn", { cls: "w c", c: "#7ee07e" });
    h += this.btn("抽一次按钮.spr", 52, 240, "Tẩy 1 lần", "tay", 1, { off: !W, f: 13 }) + this.btn("抽一次按钮.spr", 268, 240, "Tẩy 10 lần", "tay", 10, { off: !W, f: 13 });
    return h + `<div data-act="gt">${this.btn("\\spr\\ui4\\主界面\\侠峰论剑\\活动介绍按钮.spr", 411, 6, "", "gt")}</div>`;
  },
  // Thăng giai (servant_addstar.ini)
  c_addstar(x) {
    const s = x.s, G = s.giai, sao = (r) => (r > 0 ? `图标\\亮${Math.min(5, r)}星.spr` : "图标\\灰5星.spr");
    let h = this.im("名将升阶底.spr", 0, 0);
    h += this.t(8, 40, 70, 14, "Giai", { c: "#ffe9a6" }) + this.im(sao(s.r), 93, 37) + this.im("箭头.spr", 215, 40) + this.im(sao(G ? s.r + 1 : s.r), 310, 37);
    h += this.dong3(77, "Tư chất", s.q, s.q, s.gh, G ? G.sau.gh : s.gh, "进度条-短2.spr");
    h += this.dongCl(118, s.pw, G ? G.sau.pw : s.pw);
    h += this.im("分割线.spr", 0, 150) + this.t(0, 147, 429, 14, "Tiêu hao", { cls: "c", c: "#ffe9a6" });
    if (G) h += this.vatO(194, 170, x.tin, G.n); else h += this.t(0, 190, 433, 14, "Đã đạt giai tối đa", { cls: "c", c: "#7ee07e" });
    h += this.btn("抽一次按钮.spr", 160, 240, "Thăng giai", "giai", "", { off: !G, f: 13 });
    return h + `<div data-act="gt">${this.btn("\\spr\\ui4\\主界面\\侠峰论剑\\活动介绍按钮.spr", 411, 6, "", "gt")}</div>`;
  },

  // ===== Trang "Chiêu mộ" (servantpage_draw.ini) =====
  pThu() {
    const X = this.d, ho = this.ho, ve = ho === 2 ? 6872 : 5562, co = this.vat(ve), bao = X.bao[ho] | 0;
    let h = this.im("名侠情缘\\招募底图.spr", 0, 0);
    // dáng 5 Danh Hiệp của nhóm (ImgDCBGRole1..5)
    const nhom = X.ds.filter((x) => (ho === 2 ? x.id > 10 : x.id <= 10)), dau = nhom.slice(0, 5);
    const VT = [[225, 277], [369, 234], [511, 276], [261, 191], [473, 190]]; // tâm 5 đế tròn (front-left, center, front-right, back-left, back-right)
    for (const i of [3, 4, 1, 0, 2]) { const x = dau[i]; if (!x) continue; const s = this.sv(x.id); h += this.ani(s.rut || s.dung, VT[i][0], VT[i][1], { sc: i >= 3 ? 0.84 : i === 1 ? 0.88 : 0.9 }); }
    h += this.tieuDe(193, 8, 316, 29, "— Chiêu Mộ Danh Hiệp —", 19); // 招募标题 (chữ Trung) -> chữ Việt
    h += this.btn("名侠情缘\\招募选项.spr", 5, 10, "Giang Hồ Hào Kiệt", "ho", 1, { sel: ho === 1, f: 11.5, st: ho === 1 ? "color:#fff3b0" : "" });
    h += this.btn("名侠情缘\\招募选项.spr", 5, 50, "Võ Lâm Danh Sĩ", "ho", 2, { sel: ho === 2, f: 11.5, st: ho === 2 ? "color:#fff3b0" : "" });
    h += `<div class="a" style="left:120px;top:5px;width:115px;height:112px">` + this.im("名侠情缘\\招募说明底.spr", 0, 0) + this.im("名侠情缘\\名将标识.spr", 40, 5)
      + this.t(0, 45, 114, 14, `${bao}/${X.baoMax}`, { cls: "c", c: "#ffd54a" })
      + this.t(-3, 62, 121, 45, `Còn ${X.baoMax - bao} lần chắc chắn nhận gói Danh Hiệp (${ho === 2 ? "Danh Hiệp 11–20" : "Danh Hiệp 1–10"})`, { cls: "w c", c: "#e8d9b0", f: 11, lh: 13 }) + `</div>`;
    h += this.t(505, 20, 40, 14, "Có", { cls: "r", c: "#e8d9b0" }) + this.icon(this.khoaVat(ve), 545, 13, 24) + this.im("招募次数框.spr", 570, 13) + this.t(570, 17, 55, 14, so(co), { cls: "c", c: "#fff" });
    const lkd = ho === 2 ? 6873 : 5563, ttd = ho === 2 ? 6874 : 5564;
    h += this.t(460, 55, 130, 14, `${esc(this.tenVat(lkd))}: ${so(this.vat(lkd))}`, { cls: "r", c: "#c9b98f", f: 11 }) + this.icon(this.khoaVat(lkd), 595, 50, 22);
    h += this.t(440, 80, 150, 14, `${esc(this.tenVat(ttd))}: ${so(this.vat(ttd))}`, { cls: "r", c: "#c9b98f", f: 11 }) + this.icon(this.khoaVat(ttd), 595, 75, 22);
    h += this.icon(this.khoaVat(ve), 160, 325, 24) + this.t(185, 330, 60, 16, `${so(co)}/1`, { c: co >= 1 ? "#7ee07e" : "#ff6b6b" });
    h += this.icon(this.khoaVat(ve), 425, 325, 24) + this.t(450, 330, 60, 16, `${so(co)}/10`, { c: co >= 10 ? "#7ee07e" : "#ff6b6b" });
    h += this.btn("抽一次按钮.spr", 150, 350, "Chiêu mộ 1 lần", "thu", 1, { off: co < 1, f: 12.5 }) + this.btn("抽十次按钮.spr", 415, 350, "Chiêu mộ 10 lần", "thu", 10, { off: co < 10, f: 12.5 });
    h += this.btn("\\spr\\ui4\\common\\大按钮二字.spr", 12, 355, "Cửa hàng", "shop");
    if (this._hu) h += this.ani(MX + "召唤特效.spr", 316, 190);
    return h;
  },
  pKq() {
    const ds = this.kqDs || [];
    let h = `<div class="a" style="left:0;top:0;width:643px;height:475px;background:rgba(0,0,0,.6)"></div><div class="a" style="left:106px;top:140px;width:431px;height:215px">` + this.im("招募获得底版.spr", 0, 0) + this.tieuDe(115, -15, 200, 51, "Nhận Thưởng", 24); // 获得奖励标题 -> chữ Việt
    ds.slice(0, 10).forEach(([k, n, ten], i) => {
      const x = 15 + (i % 5) * 80, y = 35 + Math.floor(i / 5) * 62;
      h += `<div class="a" style="left:${x}px;top:${y}px;width:80px;height:54px">` + this.im("\\spr\\ui4\\主界面\\秘籍战技\\道具框.spr", 24, 4) + this.icon(k, 29, 9)
        + this.t(0, 40, 80, 14, esc(ten), { cls: "c", c: "#e8d9b0", f: 10.5 }) + this.t(36, 26, 34, 12, n, { cls: "r", c: "#fff", f: 11 }) + `</div>`;
    });
    return h + this.btn("\\spr\\ui4\\common\\大按钮二字.spr", 178, 167, "Xác nhận", "kq") + `</div>`;
  },

  // ===== Trang "Tình Duyên" (servantpage_qingyuan.ini) =====
  pQy() {
    const X = this.d, q = X.qy.find((y) => y.id === this.qy) || X.qy[0];
    let h = this.im("名侠情缘\\情缘名录底框.spr", 0, 1) + this.t(0, 5, 110, 14, "Tình Duyên", { cls: "c", c: "rgb(18,120,193)", f: 13 });
    let li = "";
    X.qy.forEach((y, i) => {
      li += `<div class="a pk" data-act="qy" data-n="${y.id}" style="left:2px;top:${i * 46}px;width:91px;height:46px">` + this.im("名侠情缘\\情缘项底.spr", 0, 0)
        + this.t(3, 4, 85, 26, esc(y.ten), { cls: "c w", c: y.du ? "#ffd54a" : "#a99a7c", f: 10.5, lh: 12 })
        + this.t(0, 30, 89, 14, `Cấp: ${y.lv}`, { cls: "c", c: "#e8d9b0", f: 10.5 }) + (y.id === q.id ? this.im("名侠情缘\\选项高亮框.spr", 1, 1) : "") + `</div>`;
    });
    h += `<div class="sc" data-k="qy" style="left:0;top:23px;width:110px;height:366px">${li}<div style="height:${X.qy.length * 46}px"></div></div>`;
    h += `<div class="a" style="left:113px;top:1px;width:513px;height:392px">` + this.im("名侠情缘\\情缘名录展示底.spr", 0, 0);
    const POS = [[105, 171], [0, 123], [0, 218], [210, 123], [210, 218]];
    q.ds.forEach((id, i) => {
      const x = X.ds.find((y) => y.id === id), [bx, by] = POS[i], sv = this.sv(id);
      h += this.im("名侠情缘\\展示底座.spr", bx, by) + this.ani(sv.dung, bx + 85, by + 34, { sc: 0.5, thay: sv.rut, cls: x && x.s ? "" : "g" })
        + this.t(bx + 10, by + 40, 150, 14, esc(x ? x.ten : ""), { cls: "c", c: x && x.s ? "#ffe38a" : "#8a8a8a", f: 12 })
        + this.t(bx + 35, by + 54, 110, 14, x && x.s ? `Chiến lực ${so(x.s.pw)}` : "Chưa có", { cls: "c", c: x && x.s ? "#ffd54a" : "#8a8a8a", f: 11 });
    });
    // thuộc tính (情缘属性底)
    h += `<div class="a" style="left:359px;top:0;width:152px;height:388px">` + this.im("名侠情缘\\情缘属性底.spr", 0, 0)
      + this.t(16, 4, 120, 16, "Thuộc tính Tình Duyên", { cls: "c", c: "#ffe9a6" }) + this.im("名侠情缘\\情缘名底.spr", 11, 20) + this.t(11, 25, 129, 16, esc(q.ten), { cls: "c", c: "#ffd54a", f: 12 })
      + this.t(26, 47, 100, 16, `Cấp: ${q.lv}/70`, { cls: "c", c: "#e8d9b0" });
    h += q.lv > 0 ? this.t(18, 67, 121, 140, q.nay.map(esc).join("<br>"), { cls: "w", c: "#9fe39f", f: 11.5, lh: 15 }) : this.t(18, 110, 121, 20, "Chưa kích hoạt", { cls: "c", c: "#8a8a8a" });
    h += this.im("名侠情缘\\分割线-短.spr", 13, 215);
    if (q.xpMax) h += this.t(26, 220, 100, 16, "【Cấp sau】", { cls: "c", c: "#ffe9a6" }) + this.t(18, 242, 121, 120, q.sau.map(esc).join("<br>"), { cls: "w", c: "#8a8a8a", f: 11.5, lh: 15 });
    else h += this.t(18, 283, 121, 20, "Đã đạt cấp tối đa", { cls: "c", c: "#7ee07e" });
    h += `</div>`;
    // nâng cấp (ImgUpgradeBg 0,290)
    h += `<div class="a" style="left:0;top:290px;width:380px;height:100px">`;
    if (!q.du) h += this.t(6, 10, 350, 20, "Chưa có đủ Danh Hiệp trong tổ hợp, không thể nâng Tình Duyên", { cls: "c", c: "#ff8a6b" });
    else if (q.xpMax) {
      h += this.im("名侠情缘\\分割线-长.spr", 6, -6) + this.im("名侠情缘\\情缘提升进度条底.spr", 49, 10) + this.im("名侠情缘\\情缘提升进度条.spr", 51, 12, 0, { w: Math.round(275 * Math.min(1, q.xp / q.xpMax)) })
        + this.t(140, 8, 110, 15, `${q.xp}/${q.xpMax}`, { cls: "c", c: "#fff", f: 11 })
        + this.t(0, 26, 132, 14, `Tổng chiến lực ${so(q.pw)}/${so(q.can)}`, { cls: "r", c: q.pw >= q.can ? "#7ee07e" : "#ff6b6b", f: 10.5 })
        + `<div class="a" style="left:138px;top:28px;width:100px;height:65px">` + this.im("\\spr\\ui4\\主界面\\秘籍战技\\道具框.spr", 34, 0) + this.icon(this.khoaVat(q.k), 39, 5)
        + this.t(-20, 34, 140, 14, esc(this.tenVat(q.k)), { cls: "c", c: "#e8d9b0", f: 10.5 }) + this.t(0, 47, 100, 14, `${so(this.vat(q.k))}/${q.n}`, { cls: "c", c: this.vat(q.k) >= q.n ? "#7ee07e" : "#ff6b6b", f: 11 }) + `</div>`
        + this.btn("抽一次按钮.spr", 32, 55, "Nâng 1 lần", "tdLen", 1, { f: 12.5 }) + this.btn("抽一次按钮.spr", 237, 55, "Nâng 10 lần", "tdLen", 10, { f: 12.5 });
    }
    return h + `</div></div>`;
  },

  // ===== Trang "Danh Hiệp Lục" (servantpage_allservant.ini) =====
  pAll2() {
    const X = this.d, trang = this.pAll, ds = X.ds.slice(trang * 10, trang * 10 + 10);
    let h = this.im("名侠录底图.spr", 0, 10) + this.tieuDe(220, 20, 197, 30, "Danh Hiệp Lục", 22); // 名侠录标题 -> chữ Việt
    ds.forEach((x, i) => {
      const L = 45 + (i % 5) * 110, T = 95 + Math.floor(i / 5) * 125, hx = HE5[x.he - 1], co = !!x.s;
      h += `<div class="a pk" data-act="xemAll" data-n="${x.id}" style="left:${L}px;top:${T}px;width:102px;height:104px">` + this.im(`名侠卡背景-${hx}.spr`, 0, 0)
        + this.t(4, 11, 76, 14, esc(x.ten), { cls: "c", c: "#ffe9a6", f: 10.5, st: "text-overflow:ellipsis" })
        + `<div class="a ${co ? "" : "g"}" style="left:26px;top:31px;width:52px;height:52px;overflow:hidden">${this.avatar(1, 1, x.id)}</div>` + this.im(`五行标识-${hx}.spr`, 78, 9)
        + this.t(0, 86, 102, 14, co ? "Đã chiêu mộ" : `Tín vật ${this.vat(x.tin)}/${x.mo}`, { cls: "c", c: co ? "#7ee07e" : this.vat(x.tin) >= x.mo ? "#ffd54a" : "#a99a7c", f: 10.5 })
        + `</div>`;
    });
    h += this.t(270, 370, 102, 14, `${trang + 1}/2`, { cls: "c", c: "#fff" });
    h += this.btn("\\spr\\ui4\\common\\大按钮二字.spr", 170, 363, "Trang trước", "pAll", -1, { off: trang === 0, f: 11 }) + this.btn("\\spr\\ui4\\common\\大按钮二字.spr", 400, 363, "Trang sau", "pAll", 1, { off: trang === 1, f: 11 });
    if (this.xemId) h += this.pXem(X.ds.find((y) => y.id === this.xemId));
    return h;
  },
  // all_servant_show.ini
  pXem(x) {
    if (!x) return "";
    const hx = HE5[x.he - 1], sv = this.sv(x.id), co = this.vat(x.tin);
    let h = `<div class="a" style="left:-11px;top:-72px;width:643px;height:475px;background:rgba(0,0,0,.55)" data-act="dongAll"></div><div class="a" style="left:95px;top:50px;width:438px;height:297px">` + this.im("名侠信息底版.spr", 0, 0) + this.btn("\\spr\\ui4\\common\\关闭.spr", 405, 10, "", "dongAll");
    h += this.ani(sv.dung, 110, 250, { thay: sv.rut }) + this.vten(196, 75, x.ten) + this.im(`五行标识-${hx}.spr`, 188, 50);
    h += this.t(150, 12, 140, 16, x.s ? "Đã sở hữu" : "Chưa sở hữu", { cls: "c", c: x.s ? "#7ee07e" : "#a99a7c", f: 13 });
    h += this.im("绝技框.spr", 270, 50) + `<div class="a" style="left:274px;top:54px;width:36px;height:36px;overflow:hidden;border-radius:3px">${this.avatar(-7, -7, x.id)}</div>`
      + this.t(270, 80, 40, 14, x.s ? `${x.s.kyLv}` : "1", { cls: "r", c: "rgb(255,253,122)" }) + this.t(325, 55, 100, 34, `<span style="color:#ffd54a">Tuyệt kỹ</span><br>${esc(x.kyTen)}`, { cls: "w", f: 11.5 });
    (x.s ? x.s.tt : x.tt1).slice(0, 4).forEach((t, i) => { h += this.t(255, 105 + 32 * i, 160, 30, esc(t), { cls: "w", c: "#9fe39f", f: 11.5 }); });
    h += this.t(20, 255, 160, 14, `${esc(this.tenVat(x.tin))}: ${co}/${x.mo}`, { c: co >= x.mo ? "#7ee07e" : "#c9b98f", f: 11 });
    if (!x.s) h += this.btn("\\spr\\ui4\\common\\大按钮二字.spr", 30, 268, "Chiêu mộ", "moi", x.id, { off: co < x.mo });
    if (x.id > 10 && this.vat(6885) > 0) h += this.btn("\\spr\\ui4\\common\\大按钮二字.spr", 110, 268, "Đổi tín vật", "doiTin", `${x.id}:1`, { f: 11 });
    return h + `</div>`;
  },
};
