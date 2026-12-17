// Bộ lệnh bài — khung XOYO (14/12/2026)
// Tài nguyên: guide.spr (656×455), common/{关闭,分页,小按钮四字}.spr. Máy chủ: may-chu/lenh-bai.js { hd: "lb", ui: 1 }.
import { Net } from "./net.js";
import { ItemDB } from "./itemdb.js";
import { XoyoUi as X, esc } from "./xoyoui.js";

const so = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
const NEN = "\\spr\\ui4\\主界面\\活动引导\\guide.spr";
const DONG = "\\spr\\ui4\\common\\关闭.spr";
const TAB = "\\spr\\ui4\\common\\分页.spr";
const NUT4_NHO = "\\spr\\ui4\\common\\小按钮四字.spr";

export const LenhBai = {
  A: null, el: null, w: null, d: null, the: 0, heIdx: 0, xnKey: "",
  _dom() {
    if (this.el) return;
    this.el = X.khung("lb-modal", 656, 455, 952);
    this.w = this.el.firstChild;
    this.el.addEventListener("click", (e) => {
      if (e.target === this.el) return this.dong();
      const b = e.target.closest("[data-act]");
      if (!b || !b.dataset.act) return;
      const a = b.dataset.act, n = b.dataset.n;
      if (a === "close") return this.dong();
      if (a === "the") { this.the = +n; this.xnKey = ""; return this.ve(); }
      if (a === "he") { this.heIdx = +n; this.xnKey = ""; return this.ve(); }
      if (a === "bo") { this.heIdx = 0; this.xnKey = ""; return this.goi({ viec: "xemBo", bo: +n, fac: this.d ? this.d.fac : 0 }); }
      if (a === "fac") { this.heIdx = 0; this.xnKey = ""; return this.goi({ viec: "xemBo", bo: this.d ? this.d.bo : 0, fac: +n }); }
      if (a === "doi") {
        if (this.xnKey !== n) { this.xnKey = n; return this.ve(); }
        const he = (this.d && this.d.he && this.d.he[this.heIdx]) || null;
        if (!he || !this.d) return;
        this.xnKey = "";
        return this.goi({ viec: "doi", n: `${this.d.bo}::${this.d.fac}:${he.j}:${n}`, bo: this.d.bo, fac: this.d.fac });
      }
      if (a === "mua1" || a === "mua5") {
        const q = a === "mua5" ? 5 : 1;
        return this.goi({ viec: "mua", n: `${n}:${q}`, bo: this.d ? this.d.bo : 0, fac: this.d ? this.d.fac : 0 });
      }
    });
  },
  dong() { this.xnKey = ""; if (this.el) this.el.classList.remove("on"); },
  async mo(A, d) {
    this.A = A;
    await X.tai().catch(() => null);
    this._dom();
    if (d) { this.d = d; this.heIdx = 0; this.xnKey = ""; }
    this.el.classList.add("on");
    this.el._co();
    this.ve();
  },
  async goi(b) {
    const A = this.A, h = A && A.hero();
    if (!h) return;
    try {
      const j = await Net.viemDe(h.slot | 0, { hd: "lb", ui: 1, ...b });
      A.applyServer(j);
      for (const t of j.tin || []) A.P.hud.msg(String(t));
      if (j.msg) A.P.hud.msg(String(j.msg));
      if (j.lb) {
        this.d = j.lb;
        if (this.heIdx >= (this.d.he || []).length) this.heIdx = 0;
      }
      this.ve();
    } catch (e) {
      if (e.ma !== "het-phien") A.P.hud.msg(e.message);
    }
  },
  ve() {
    const d = this.d;
    if (!d || !this.w) return;
    const THE = ["Đổi đồ", "Cửa hàng", "Giới thiệu"];
    let h = X.im(NEN, 0, 0)
      + X.t(200, 7, 256, 18, "Bộ Lệnh Bài", { cls: "c", c: "rgb(255,217,78)", f: 14, lh: 18 })
      + X.btn(DONG, 626, 4, "", "close");
    THE.forEach((t, i) => {
      h += X.btn(TAB, 12 + 68 * i, 29, t, "the", i, {
        sel: this.the === i, f: 10, st: `white-space:nowrap;${this.the === i ? "color:#fff3b0" : ""}`,
      });
    });
    h += X.t(224, 32, 420, 16,
      `Hành Hiệp Lệnh: <b style="color:#ffd54a">${so(d.hhl)}</b> · Xu: <b style="color:#ffd54a">${so(d.xu)}</b> · Phái: <span style="color:#7ee07e">${esc(d.tenPhai)}</span>`,
      { cls: "r", c: "#c9b98f", f: 11 });
    h += `<div class="a" style="left:12px;top:53px;width:632px;height:390px;background:rgba(14,10,6,.82);border:1px solid #594424">`
      + (this.the === 0 ? this.pDoi(d) : this.the === 1 ? this.pShop(d) : this.pGt(d))
      + `</div>`;
    this.w.innerHTML = h;
  },
  pDoi(d) {
    const ds = d.ds || [], cur = ds[d.bo] || { i: 0, ten: "?", co: 0 };
    const phai = d.phai || [], hes = d.he || [], curHe = hes[this.heIdx] || hes[0] || { j: 0, ten: "—", mon: [] };

    // cột trái: 13 bộ lệnh bài
    let h = `<div class="a" style="left:0;top:0;width:168px;height:390px;border-right:1px solid #4a3a22">`
      + X.t(8, 6, 152, 16, "13 Bộ trang bị", { c: "#ffd54a", f: 11.5, st: "font-weight:bold" })
      + `<div class="sc" style="left:4px;top:24px;width:160px;height:362px">`;
    ds.forEach((x, i) => {
      const sel = x.i === d.bo;
      h += `<div class="a pk" data-act="bo" data-n="${x.i}" style="left:0;top:${i * 27}px;width:154px;height:25px;border:1px solid ${sel ? "#ffd54a" : "#3a2e1c"};background:${sel ? "rgba(92,66,24,.58)" : "#19120b"};box-sizing:border-box">`
        + X.icon(x.k, 3, 2, 20, ItemDB)
        + X.t(26, 5, 94, 15, esc(x.ten), { c: sel ? "#ffe9a6" : "#f3ead7", f: 11 })
        + X.t(118, 5, 32, 15, x.co > 0 ? `×${x.co}` : "0", { cls: "r", c: x.co > 0 ? "#7ee07e" : "#786c58", f: 10.5 })
        + `</div>`;
    });
    h += `</div></div>`;

    // cột phải: chọn phái + hệ + món
    h += `<div class="a" style="left:168px;top:0;width:464px;height:390px">`;
    phai.forEach((tenPhai, f) => {
      const x = 8 + (f % 5) * 90, y = 6 + Math.floor(f / 5) * 20, sel = d.fac === f;
      h += `<div class="a pk" data-act="fac" data-n="${f}" style="left:${x}px;top:${y}px;width:86px;height:18px;border:1px solid ${sel ? "#ffd54a" : "#4a3a22"};background:${sel ? "#4a3518" : "#1c150c"};color:${sel ? "#ffe9a6" : "#c9b98f"};font-size:10.5px;line-height:18px;text-align:center;box-sizing:border-box">${esc(tenPhai)}</div>`;
    });

    h += X.t(8, 49, 448, 16, `Bộ <b style="color:#ffd54a">${esc(cur.ten)}</b> (${esc(phai[d.fac] || "")}) · Lệnh bài đang có: <b style="color:${cur.co > 0 ? "#7ee07e" : "#ff8a6b"}">${cur.co}</b>`, { f: 11.5 });
    hes.forEach((he, j) => {
      const sel = j === (hes[this.heIdx] ? this.heIdx : 0);
      const w = hes.length > 3 ? 108 : 146, x = 8 + j * (w + 4);
      if (x + w <= 460) {
        h += `<div class="a pk" data-act="he" data-n="${j}" style="left:${x}px;top:69px;width:${w}px;height:20px;border:1px solid ${sel ? "#ffd54a" : "#4a3a22"};background:${sel ? "#3b2b14" : "#19120b"};color:${sel ? "#ffd54a" : "#d4c4a1"};font-size:10.5px;line-height:20px;text-align:center;padding:0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box">${esc(he.ten)}</div>`;
      }
    });

    h += `<div class="sc" style="left:8px;top:94px;width:448px;height:290px">`;
    (curHe.mon || []).forEach((m, i) => {
      const y = i * 73, isXn = this.xnKey === m.k;
      h += `<div class="a" style="left:0;top:${y}px;width:434px;height:70px;border:1px solid #4a3a22;background:#1a130b;box-sizing:border-box">`
        + `<div class="a" style="left:6px;top:9px;width:48px;height:52px;border:1px solid #594424;background:rgba(0,0,0,.42);box-sizing:border-box">`
        + X.icon(m.k, 3, 3, 0, ItemDB, { w: 40, h: 44 }) + `</div>`
        + X.t(60, 4, 298, 16, `<b style="color:#ffd54a">${esc(m.ten)}</b> <span style="color:#b8a684">(c${m.lv} · ${esc(m.vt)})</span>`, { f: 10.5, st: "text-overflow:ellipsis" })
        + X.t(60, 20, 298, 46, esc((m.magic || []).join(" · ") || "Trang bị môn phái"), { cls: "w", c: "#82d4ff", f: 9.5, lh: 11.2 })
        + X.btn(NUT4_NHO, 361, 25, isXn ? "Xác nhận" : "Đổi món", "doi", m.k, {
          off: cur.co <= 0, f: 10, st: `white-space:nowrap;${isXn ? "color:#7ee07e" : ""}`, tip: cur.co > 0 ? `Dùng 1 ${cur.ten} Lệnh đổi ${m.ten}` : `Cần 1 ${cur.ten} Lệnh`,
        })
        + `</div>`;
    });
    h += `</div></div>`;
    return h;
  },
  pShop(d) {
    let h = X.t(10, 7, 612, 16, "Linh Phán — đổi Hành Hiệp Lệnh hoặc Xu lấy Lệnh Bài:", { c: "#ffd54a", f: 11.5 })
      + `<div class="sc" style="left:8px;top:27px;width:616px;height:356px">`;
    (d.ds || []).forEach((x, i) => {
      const y = i * 36, can1 = x.hl ? d.hhl >= x.hl : d.xu >= x.xu, can5 = x.hl ? d.hhl >= x.hl * 5 : d.xu >= x.xu * 5;
      const gia = x.hl ? `${so(x.hl)} Hành Hiệp Lệnh` : `${so(x.xu)} Xu`;
      h += `<div class="a" style="left:0;top:${y}px;width:602px;height:33px;border:1px solid #4a3a22;background:#1a130b;box-sizing:border-box">`
        + X.icon(x.k, 6, 4, 24, ItemDB)
        + X.t(36, 9, 155, 16, `<b>${esc(x.ten)} Lệnh</b>`, { c: "#f3ead7", f: 11.5 })
        + X.t(196, 9, 84, 16, `Có: <b style="color:${x.co > 0 ? "#7ee07e" : "#8a7a62"}">${x.co}</b>`, { f: 11 })
        + X.t(284, 9, 160, 16, gia, { c: x.hl ? "#7ee07e" : "#ffd54a", f: 11 })
        + X.btn(NUT4_NHO, 454, 7, "Mua 1", "mua1", x.i, { off: !can1, f: 10, st: "white-space:nowrap" })
        + X.btn(NUT4_NHO, 527, 7, "Mua 5", "mua5", x.i, { off: !can5, f: 10, st: "white-space:nowrap" })
        + `</div>`;
    });
    h += `</div>`;
    return h;
  },
  pGt(d) {
    const lines = (d.gt || []).map((s) => `• ${esc(s)}`).join("<br><br>");
    return X.t(14, 14, 604, 360, lines, { cls: "w", c: "#e8d9b0", f: 12, lh: 18 });
  },
};
