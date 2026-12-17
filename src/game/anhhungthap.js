// Anh Hùng Tháp — khung XOYO herotower/listpanel.ini + listnow.ini + listlast.ini (anh Khoai 14/12)
// Kích thước: 302×449 (角色信息底板.spr + 江湖评价.spr). Máy chủ: may-chu/anh-hung-thap.js { hd: "aht", ui: 1 }.
import { Net } from "./net.js";
import { XoyoUi as X, esc } from "./xoyoui.js";

const so = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
const tgChu = (s) => `${Math.floor((s | 0) / 60)}:${String((s | 0) % 60).padStart(2, "0")}`;

const NEN = "\\spr\\ui4\\主界面\\角色信息资源\\角色信息底板.spr";
const NEN_TRONG = "\\spr\\ui4\\主界面\\角色信息资源\\江湖评价.spr";
const DONG = "\\spr\\ui4\\common\\关闭.spr";
const TAB = "\\spr\\ui4\\common\\分页.spr";
const NUT4 = "\\spr\\ui4\\common\\大按钮四字.spr";
const NUT4_NHO = "\\spr\\ui4\\common\\小按钮四字.spr";
const NUT_THUONG = "\\spr\\ui4\\主界面\\levelupaward\\nextlevelawardbtn.spr";

export const AnhHungThap = {
  A: null, el: null, w: null, d: null, the: 0,
  _dom() {
    if (this.el) return;
    this.el = X.khung("aht-modal", 302, 449, 952);
    this.w = this.el.firstChild;
    this.el.addEventListener("click", (e) => {
      if (e.target === this.el) return this.dong();
      const b = e.target.closest("[data-act]");
      if (!b || !b.dataset.act) return;
      const a = b.dataset.act, n = b.dataset.n;
      if (a === "close") return this.dong();
      if (a === "the") { this.the = +n; return this.ve(); }
      if (a === "vao") return this.goi({ viec: "vao" });
      if (a === "veBt") return this.goi({ viec: "veBt" });
      if (a === "mua") return this.goi({ viec: "mua" });
      if (a === "nhanHang") return this.goi({ viec: "nhanHang" });
    });
  },
  dong() { if (this.el) this.el.classList.remove("on"); },
  async mo(A, d) {
    this.A = A;
    await X.tai().catch(() => null);
    this._dom();
    if (d) this.d = d;
    this.el.classList.add("on");
    this.el._co();
    this.ve();
  },
  async goi(b) {
    const A = this.A, h = A && A.hero();
    if (!h) return;
    try {
      const j = await Net.viemDe(h.slot | 0, { hd: "aht", ui: 1, ...b });
      A.applyServer(j);
      for (const t of j.tin || []) A.P.hud.msg(String(t));
      if (j.msg) A.P.hud.msg(String(j.msg));
      if (j.aht) this.d = j.aht;
      if (j.di) { this.dong(); if (A.diPld) A.diPld(j.di); return; }
      this.ve();
    } catch (e) {
      if (e.ma !== "het-phien") A.P.hud.msg(e.message);
    }
  },
  ve() {
    const d = this.d;
    if (!d || !this.w) return;
    const THE = ["Vào tháp", "Tuần này", "Tuần trước"];
    let h = X.im(NEN, 0, 0) + X.t(50, 7, 200, 17, "Anh Hùng Tháp", { cls: "c", c: "#fff", f: 14, lh: 17 }) + X.btn(DONG, 274, 3, "", "close");
    THE.forEach((t, i) => {
      h += X.btn(TAB, 10 + 68 * i, 29, t, "the", i, {
        sel: this.the === i, f: 10, st: `white-space:nowrap;color:${this.the === i ? "rgb(225,213,43)" : "rgb(169,211,190)"}`,
      });
    });
    h += `<div class="a" style="left:4px;top:49px;width:294px;height:394px">` + X.im(NEN_TRONG, 0, 0)
      + [this.pVao, this.pBang, this.pBang][this.the].call(this, d, this.the === 2) + `</div>`;
    this.w.innerHTML = h;
  },
  pVao(d) {
    const next = Math.min(d.soTang, d.tang + 1), hetTang = d.tang >= d.soTang;
    const duCap = d.lvl >= d.capVao, con = d.conLuot > 0;
    let h = `<div class="a" style="left:6px;top:6px;width:282px;height:382px;background:rgba(0,0,0,.45)"></div>`;
    h += X.t(12, 16, 270, 20, `Tiến độ tuần này: <b style="color:#ffd54a">${d.tang}/${d.soTang}</b> tầng`, { cls: "c", f: 13.5 })
      + X.t(12, 38, 270, 18, `Tổng thời gian: <b style="color:#daffa5">${tgChu(d.giay)}</b>`, { cls: "c", f: 12 })
      + X.t(12, 60, 270, 18, `Lượt thất bại còn hôm nay: <b style="color:${con ? "#7ee07e" : "#ff6b6b"}">${d.conLuot}</b>`, { cls: "c", f: 12 })
      + X.t(12, 82, 270, 18, `Cấp ${d.capVao}+ (hiện ${d.lvl}) · ${d.hanPhut} phút/tầng`, { cls: "c", c: "#c9b98f", f: 11 });

    if (d.dang) {
      h += X.t(18, 120, 258, 42, `Đang có trận ở tầng <b style="color:#ffd54a">${d.dang.ai}</b>.`, { cls: "w c", c: "#7ee07e", f: 12.5, lh: 18 })
        + X.btn(NUT4, 100, 175, "Trở lại tháp", "veBt", "", { f: 12 });
    } else if (hetTang) {
      h += X.t(18, 128, 258, 44, `Đã chinh phục cả ${d.soTang} tầng tuần này!<br>0h thứ Hai đặt lại tiến độ.`, { cls: "w c", c: "#7ee07e", f: 12, lh: 18 });
    } else {
      h += X.t(18, 114, 258, 36, `Kế tiếp: <b style="color:#ffd54a">Tầng ${next}</b> (${esc(d.nextDots)})`, { cls: "w c", c: "#f3ead7", f: 12, lh: 17 })
        + X.btn(NUT4, 100, 158, `Vào tầng ${next}`, "vao", "", { off: !duCap || !con, f: 12 });
      if (!con && d.mua < d.muaToiDa) {
        h += X.t(18, 198, 258, 20, `Hết lượt — mua thêm (${d.mua}/${d.muaToiDa}): ${so(d.giaThem)} lượng`, { cls: "c", c: "#ffd54a", f: 11 })
          + X.btn(NUT4_NHO, 113, 222, "Mua thêm", "mua", "", { off: d.gold < d.giaThem, f: 11 });
      }
    }

    h += X.t(14, 256, 266, 120, `<b style="color:#ffd54a">Luật Anh Hùng Tháp</b><br>• 1 người, 50 tầng, tối đa ${d.hanPhut} phút/tầng.<br>• Tầng 5, 15, 25… có tinh anh; tầng 10, 20… có thủ lĩnh.<br>• 0h thứ Hai đặt lại; top 10 tuần trước lĩnh thưởng ở tab Tuần trước.`, { cls: "w", c: "#d9c89f", f: 11, lh: 16 });
    return h;
  },
  pBang(d, truoc) {
    const B = truoc ? d.tuanTruoc : d.tuanNay;
    let h = `<div class="a" style="left:6px;top:6px;width:282px;height:382px;background:rgba(0,0,0,.45)"></div>`;
    h += X.t(10, 10, 40, 16, "Hạng", { cls: "c", c: "rgb(225,213,43)", f: 11.5 })
      + X.t(52, 10, 124, 16, "Nhân vật", { c: "rgb(225,213,43)", f: 11.5 })
      + X.t(178, 10, 44, 16, "Tầng", { cls: "c", c: "rgb(225,213,43)", f: 11.5 })
      + X.t(224, 10, 58, 16, "Thời gian", { cls: "r", c: "rgb(225,213,43)", f: 11.5 });
    const ds = (B && B.ds) || [];
    if (!ds.length) {
      h += X.t(16, 60, 262, 24, "Chưa có ai vượt tầng nào.", { cls: "c", c: "#a99a7c", f: 12 });
    } else {
      ds.forEach((x, i) => {
        const y = 34 + i * 26, c = x.minh ? "#7ee07e" : i < 3 ? "#ffd54a" : "#f3ead7";
        h += `<div class="a" style="left:10px;top:${y}px;width:274px;height:24px;border-bottom:1px solid rgba(120,90,40,.3);${x.minh ? "background:rgba(126,224,126,.12);" : ""}">`
          + X.t(0, 4, 40, 16, String(x.hang), { cls: "c", c, f: 11.5 })
          + X.t(42, 4, 124, 16, esc(x.ten), { c, f: 11.5 })
          + X.t(168, 4, 44, 16, String(x.tang), { cls: "c", c, f: 11.5 })
          + X.t(214, 4, 58, 16, tgChu(x.giay), { cls: "r", c, f: 11.5 }) + `</div>`;
      });
    }
    if (!truoc) {
      h += X.t(12, 316, 270, 22, `Tiến độ của ta: <b style="color:#ffd54a">Tầng ${d.tang}</b> · ${tgChu(d.giay)}${B && B.hangMinh ? ` (Hạng ${B.hangMinh})` : ""}`, { cls: "c", c: "#daffa5", f: 11.5 });
    } else {
      const msg = B && B.coThuong ? `Tuần trước hạng ${B.hangMinh} — có thưởng!`
        : B && B.daNhan ? `Đã nhận thưởng hạng ${B.hangMinh}.`
        : B && B.hangMinh ? `Tuần trước hạng ${B.hangMinh} (top 10 có thưởng).` : "Tuần trước chưa vào top 10.";
      h += X.t(12, 310, 270, 20, msg, { cls: "c", c: B && B.coThuong ? "#7ee07e" : "#c9b98f", f: 11.5 });
      if (B && B.coThuong) {
        h += X.btn(NUT_THUONG, 74, 340, "", "nhanHang", "", { tip: "Lĩnh thưởng xếp hạng" })
          + X.btn(NUT4_NHO, 108, 343, "Lĩnh thưởng", "nhanHang", "", { f: 11, st: "color:rgb(30,255,30)" });
      }
    }
    return h;
  },
};
