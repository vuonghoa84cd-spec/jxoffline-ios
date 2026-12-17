// Môn Khách — khung XOYO (14/12/2026)
// Tài nguyên: 玄金装备底版.spr (595×443), common/{关闭,分页,大按钮四字}.spr. Máy chủ: may-chu/mon-khach.js { hd: "mk", ui: 1 }.
import { Net } from "./net.js";
import { XoyoUi as X, esc } from "./xoyoui.js";

const so = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
const tg = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const NEN = "\\spr\\ui4\\主界面\\玄金装备\\玄金装备底版.spr";
const DONG = "\\spr\\ui4\\common\\关闭.spr";
const TAB = "\\spr\\ui4\\common\\分页.spr";
const NUT4 = "\\spr\\ui4\\common\\大按钮四字.spr";

export const MonKhach = {
  A: null, el: null, w: null, d: null, the: 0, lech: 0, _tm: 0,
  _dom() {
    if (this.el) return;
    this.el = X.khung("mk-modal", 595, 443, 952);
    this.w = this.el.firstChild;
    this.el.addEventListener("click", (e) => {
      if (e.target === this.el) return this.dong();
      const b = e.target.closest("[data-act]");
      if (!b || !b.dataset.act) return;
      const a = b.dataset.act, n = b.dataset.n;
      if (a === "close") return this.dong();
      if (a === "the") { this.the = +n; return this.ve(); }
      if (a === "thue") return this.goi({ viec: "thue" });
      if (a === "tam") return this.goi({ viec: "tam" });
      if (a === "dungHet") return this.goi({ viec: "dungHet" });
      if (a === "phai") return this.goi({ viec: "phai", n });
      if (a === "nhanh") return this.goi({ viec: "nhanh", n });
      if (a === "nhan") return this.goi({ viec: "nhan", n });
      if (a === "lamMoi") return this.goi({ viec: "mo" });
    });
  },
  dong() {
    clearInterval(this._tm);
    this._tm = 0;
    if (this.el) this.el.classList.remove("on");
  },
  async mo(A, d) {
    this.A = A;
    await X.tai().catch(() => null);
    this._dom();
    if (d) {
      this.d = d;
      this.lech = (d.now || Date.now()) - Date.now();
    }
    this.el.classList.add("on");
    this.el._co();
    this.ve();
    clearInterval(this._tm);
    this._tm = setInterval(() => {
      if (!this.el || !this.el.classList.contains("on")) return;
      if (this.d && (this.d.viec || []).some((v) => v.dang)) this.ve();
    }, 1000);
  },
  async goi(b) {
    const A = this.A, h = A && A.hero();
    if (!h) return;
    try {
      const j = await Net.viemDe(h.slot | 0, { hd: "mk", ui: 1, ...b });
      A.applyServer(j);
      for (const t of j.tin || []) A.P.hud.msg(String(t));
      if (j.msg) A.P.hud.msg(String(j.msg));
      if (j.mk) {
        this.d = j.mk;
        this.lech = (j.mk.now || Date.now()) - Date.now();
      }
      this.ve();
    } catch (e) {
      if (e.ma !== "het-phien") A.P.hud.msg(e.message);
    }
  },
  ve() {
    const d = this.d;
    if (!d || !this.w) return;
    const THE = ["Môn Khách", "Giới thiệu"];
    let h = X.im(NEN, 0, 0)
      + X.t(170, 7, 255, 18, "Môn Khách", { cls: "c", c: "rgb(255,217,78)", f: 14, lh: 18 })
      + X.btn(DONG, 567, 4, "", "close");
    THE.forEach((t, i) => {
      h += X.btn(TAB, 10 + 68 * i, 29, t, "the", i, {
        sel: this.the === i, f: 10, st: `white-space:nowrap;${this.the === i ? "color:#fff3b0" : ""}`,
      });
    });
    h += X.t(155, 32, 428, 16,
      `Uy Vọng: <b style="color:#ffd54a">${so(d.uv)}</b> · Đang rảnh: <b style="color:#7ee07e">${Math.max(0, d.soMk - d.dangDi)}/${d.soMk}</b> · Xu: <b style="color:#ffd54a">${so(d.xu)}</b>`,
      { cls: "r", c: "#c9b98f", f: 11 });
    h += `<div class="a" style="left:10px;top:53px;width:575px;height:380px;background:rgba(14,10,6,.84);border:1px solid #594424">`
      + (this.the === 0 ? this.pChinh(d) : this.pGt(d))
      + `</div>`;
    this.w.innerHTML = h;
  },
  pChinh(d) {
    const now = Date.now() + this.lech;
    const canTam = d.duCap && (d.thuTam > 0 || d.xu >= d.giaTam);
    const canVv = d.duCap && !d.vv && d.gold >= d.giaVv;
    const coUv = d.uv100 + d.uv500 > 0;
    let h = `<div class="a" style="left:10px;top:10px;width:555px;height:106px;border:1px solid #4a3a22;background:#19120b;box-sizing:border-box">`
      + X.t(12, 8, 531, 16,
        d.duCap
          ? `Vĩnh viễn: <b style="color:${d.vv ? "#7ee07e" : "#a89878"}">${d.vv ? "Đã có" : "Chưa có"}</b> · Tạm thời: <b style="color:${d.tamCon > 0 ? "#7ee07e" : "#a89878"}">${d.tamCon > 0 ? `tới ${esc(d.tamDen)}` : "Chưa thuê"}</b>`
          : `<span style="color:#ff8a6b">Cần cấp ${d.capMo} trở lên (hoặc đã Trùng Sinh) để thu nhận Môn Khách</span>`,
        { f: 11.5 })
      + X.t(12, 28, 531, 16,
        `Bạc: <b style="color:#ffd54a">${so(d.gold)}</b> · Uy Danh (100): <b>${d.uv100}</b> · Uy Chấn (500): <b>${d.uv500}</b> · Thư chiêu mộ: <b>${d.thuTam}</b>`,
        { c: "#c9b98f", f: 10.5 })
      + X.t(12, 47, 531, 16,
        `Giá thuê: Vĩnh viễn <b style="color:#ffd54a">${so(d.giaVv / 10000)} vạn lượng</b> · Tạm ${d.ngayTam} ngày: <b style="color:${d.thuTam > 0 ? "#7ee07e" : "#ffd54a"}">${d.thuTam > 0 ? "1 Thư chiêu mộ" : `${d.giaTam} Xu`}</b>`,
        { c: "#b8a684", f: 10.5 })
      + X.btn(NUT4, 12, 70, d.vv ? "Đã vĩnh viễn" : "Thuê vĩnh viễn", "thue", "", { off: !canVv, f: 10, st: "white-space:nowrap" })
      + X.btn(NUT4, 114, 70, d.tamCon > 0 ? `Gia hạn ${d.ngayTam}n` : `Thuê tạm ${d.ngayTam}n`, "tam", "", { off: !canTam, f: 10, st: "white-space:nowrap" })
      + X.btn(NUT4, 216, 70, "Dùng Uy Danh", "dungHet", "", { off: !coUv, f: 10, st: "white-space:nowrap", tip: "Dùng toàn bộ Uy Danh Viễn Bá / Uy Chấn Bát Phương trong túi" })
      + X.btn(NUT4, 450, 70, "Làm mới", "lamMoi", "", { f: 10.5, st: "white-space:nowrap" })
      + `</div>`;

    (d.viec || []).forEach((v, idx) => {
      const y = 124 + idx * 124;
      h += `<div class="a" style="left:10px;top:${y}px;width:555px;height:116px;border:1px solid #4a3a22;background:#19120b;box-sizing:border-box">`
        + X.t(12, 8, 280, 18, `<b style="color:#ffd54a">${esc(v.ten)}</b>`, { f: 12.5 })
        + X.t(295, 9, 248, 16, `Tốn <b>${v.uv} UV</b>/lần (${Math.round(v.giay / 60)}p) · Còn <b style="color:${v.con > 0 ? "#7ee07e" : "#ff8a6b"}">${v.con}</b> lượt`, { cls: "r", c: "#c9b98f", f: 11 });

      if (!v.dang) {
        const san = d.duCap && d.soMk > 0 && d.dangDi < d.soMk && v.con > 0;
        const stTxt = !d.duCap ? "Chưa đủ cấp/Trùng Sinh"
          : d.soMk <= 0 ? "Chưa có Môn Khách — hãy thuê vĩnh viễn hoặc tạm thời ở trên"
          : d.dangDi >= d.soMk ? "Tất cả Môn Khách đều đang làm nhiệm vụ"
          : v.con <= 0 ? "Hôm nay đã hết lượt"
          : "Chọn số lần để phái Môn Khách đi làm thay:";
        h += X.t(12, 32, 531, 16, stTxt, { c: san ? "#7ee07e" : "#ff8a6b", f: 11 });
        const moc = [...new Set([1, 5, 10, 20, Math.max(1, v.con)].filter((x) => x <= Math.max(1, v.con)))];
        moc.forEach((soLan, j) => {
          const can = san && d.uv >= soLan * v.uv;
          h += X.btn(NUT4, 12 + j * 102, 56, `${soLan} lần (${soLan * v.uv})`, "phai", `${v.k}:${soLan}`, {
            off: !can, f: 9.5, st: "white-space:nowrap", tip: `Phái ${soLan} lần tốn ${soLan * v.uv} Uy Vọng`,
          });
        });
        h += X.t(12, 90, 531, 16, `Dùng chung lượt ngày với tự làm · Trả thêm ${Math.round(d.xongNgay * 100)}% Uy Vọng để xong ngay.`, { c: "#9c8c6c", f: 10.5 });
      } else {
        const rem = Math.max(0, v.dang.xong - now);
        const xong = rem <= 0;
        const tongMs = Math.max(1000, v.dang.xong - v.dang.luc);
        const pct = xong ? 100 : Math.max(0, Math.min(100, Math.round(((tongMs - rem) / tongMs) * 100)));
        h += X.t(12, 32, 531, 16,
          xong
            ? `<b style="color:#7ee07e">Đã hoàn thành ${v.dang.n} lần (${v.dang.uv} UV) — bấm Nhận thưởng!</b>`
            : `Đang làm <b style="color:#ffd54a">${v.dang.n} lần</b> (${v.dang.uv} UV) · Còn <b style="color:#7ecbff">${tg(rem)}</b>`,
          { f: 11.5 })
          + `<div class="a" style="left:12px;top:52px;width:531px;height:10px;background:#0e0a06;border:1px solid #4a3a22"><div style="width:${pct}%;height:100%;background:${xong ? "#58b858" : "#c79a38"}"></div></div>`;
        if (xong) {
          h += X.btn(NUT4, 12, 74, "Nhận thưởng", "nhan", v.k, { f: 10.5, st: "white-space:nowrap;color:#7ee07e" })
            + X.t(116, 79, 420, 16, "Cần ít nhất 5 ô trống hành trang trước khi nhận thưởng.", { c: "#c9b98f", f: 10.5 });
        } else {
          h += X.btn(NUT4, 12, 74, `Xong ngay (${v.dang.nhanhUv})`, "nhanh", v.k, {
            off: d.uv < v.dang.nhanhUv, f: 9.5, st: "white-space:nowrap", tip: `Trả thêm ${v.dang.nhanhUv} Uy Vọng để hoàn thành ngay`,
          })
            + X.t(116, 79, 420, 16, "Có thể đóng khung — Môn Khách vẫn tiếp tục làm việc.", { c: "#9c8c6c", f: 10.5 });
        }
      }
      h += `</div>`;
    });
    return h;
  },
  pGt(d) {
    const lines = (d.gt || []).map((s) => `• ${esc(s)}`).join("<br><br>");
    return X.t(14, 14, 547, 350, lines, { cls: "w", c: "#e8d9b0", f: 12, lh: 18 });
  },
};
