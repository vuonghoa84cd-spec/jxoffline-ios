// Ngũ Hành Trận — khung XOYO (anh Khoai 14/12)
// Tài nguyên gốc XOYO: 竞技场底图.spr (397×403), spr/ui3/五行阵/参加副本按钮.spr (56×50), spr/ui3/zhenfa/btn.spr (64×20).
// Máy chủ: may-chu/ngu-hanh-tran.js { hd: "nht", ui: 1 }.
import { Net } from "./net.js";
import { XoyoUi as X, esc } from "./xoyoui.js";

const NEN = "\\spr\\ui4\\主界面\\竞技场\\竞技场底图.spr";
const DONG = "\\spr\\ui4\\common\\关闭.spr";
const TAB = "\\spr\\ui4\\common\\分页.spr";
const NUT_VAO = "\\spr\\ui3\\五行阵\\参加副本按钮.spr";
const NUT4 = "\\spr\\ui4\\common\\大按钮四字.spr";

export const NguHanhTran = {
  A: null, el: null, w: null, d: null, the: 0,
  _dom() {
    if (this.el) return;
    this.el = X.khung("nht-modal", 397, 403, 952);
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
      if (a === "lamMoi") return this.goi({ viec: "mo" });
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
      const j = await Net.viemDe(h.slot | 0, { hd: "nht", ui: 1, ...b });
      A.applyServer(j);
      for (const t of j.tin || []) A.P.hud.msg(String(t));
      if (j.msg) A.P.hud.msg(String(j.msg));
      if (j.nht) this.d = j.nht;
      if (j.di) { this.dong(); if (A.diPld) A.diPld(j.di); return; }
      this.ve();
    } catch (e) {
      if (e.ma !== "het-phien") A.P.hud.msg(e.message);
    }
  },
  ve() {
    const d = this.d;
    if (!d || !this.w) return;
    const THE = ["Báo danh", "Luật trận"];
    let h = X.im(NEN, 0, 0)
      + X.t(90, 7, 217, 17, "Ngũ Hành Trận", { cls: "c", c: "rgb(255,217,78)", f: 14, lh: 17 })
      + X.btn(DONG, 370, 3, "", "close");
    THE.forEach((t, i) => {
      h += X.btn(TAB, 10 + 68 * i, 29, t, "the", i, {
        sel: this.the === i, f: 10.5, st: this.the === i ? "color:#fff3b0" : "",
      });
    });
    h += `<div class="a" style="left:8px;top:52px;width:381px;height:343px;background:rgba(14,10,6,.76);border:1px solid #594424">`
      + (this.the === 0 ? this.pVao(d) : this.pLuat(d)) + `</div>`;
    this.w.innerHTML = h;
  },
  pVao(d) {
    const doi = d.doi || { tv: [], loiDs: [] };
    const duoc = !(doi.loiDs || []).length && !d.dang;
    let h = X.t(12, 10, 357, 18, `Lượt hôm nay: <b style="color:${d.luot < d.luotNgay ? "#7ee07e" : "#ff6b6b"}">${d.luot}/${d.luotNgay}</b> · Yêu cầu cấp ${d.capVao} · Đội ${d.doiMin}–${d.doiMax} người`, { c: "#f3ead7", f: 11.5 })
      + X.t(12, 30, 357, 32, `Giờ mở: <span style="color:${d.dangMo ? "#7ee07e" : "#ff8a6b"}">${d.moMoiLuc ? "Cả ngày (đang mở thử)" : esc(d.lich)}</span>`, { cls: "w", c: "#c9b98f", f: 11, lh: 15 });

    // 5 hệ Ngũ Hành
    const HE = [["Kim", "#ffe082"], ["Mộc", "#7ee07e"], ["Thủy", "#7ecbff"], ["Hỏa", "#ff8a6b"], ["Thổ", "#d7b47c"]];
    HE.forEach(([ten, col], i) => {
      h += `<div class="a" style="left:${14 + i * 71}px;top:66px;width:65px;height:26px;border:1px solid #594424;background:#20180e;display:flex;align-items:center;justify-content:center;color:${col};font-size:11.5px;font-weight:bold">${ten}</div>`;
    });

    // danh sách tổ đội
    h += `<div class="a" style="left:12px;top:100px;width:357px;height:142px;border:1px solid #4a3a22;background:rgba(0,0,0,.35)">`
      + X.t(8, 5, 250, 16, `Thành viên tổ đội (${(doi.tv || []).length} người · Quái ×${doi.hs})`, { c: "#ffd54a", f: 11.5 })
      + X.btn(TAB, 286, 3, "Làm mới", "lamMoi", "", { f: 10 })
      + `<div class="sc" style="left:4px;top:24px;width:349px;height:114px">`;
    (doi.tv || []).forEach((x, i) => {
      const y = i * 22;
      h += `<div class="a" style="left:0;top:${y}px;width:335px;height:21px;border-bottom:1px solid #352817">`
        + X.t(4, 3, 130, 15, esc(x.ten), { c: x.loi ? "#ff8a6b" : "#f3ead7", f: 11 })
        + X.t(136, 3, 55, 15, `Cấp ${x.lvl}`, { c: "#c9b98f", f: 11 })
        + X.t(194, 3, 45, 15, esc(x.he || "—"), { c: "#ffd54a", f: 11 })
        + X.t(242, 3, 90, 15, x.loi ? "Chưa đủ ĐK" : "Sẵn sàng", { cls: "r", c: x.loi ? "#ff6b6b" : "#7ee07e", f: 10.5 }) + `</div>`;
    });
    h += `</div></div>`;

    if (d.dang) {
      h += X.t(12, 250, 357, 22, `Đang trong trận ${d.dang.ai}/5 (Thiên mệnh: <b style="color:#ffd54a">${esc(d.dang.tm)}</b>).`, { cls: "c", c: "#7ee07e", f: 12 })
        + X.btn(NUT4, 144, 286, "Trở lại trận", "veBt", "", { f: 12 });
    } else {
      const lyDo = (doi.loiDs || [])[0] || `Sẵn sàng vào trận (${d.chuanBi}s chuẩn bị).`;
      h += X.t(12, 248, 357, 30, esc(lyDo), { cls: "w c", c: duoc ? "#7ee07e" : "#ff8a6b", f: 11, lh: 14 })
        + X.btn(NUT_VAO, 114, 282, "", "vao", "", { off: !duoc, tip: "Báo danh vào Ngũ Hành Trận" })
        + X.btn(NUT4, 178, 294, "Vào trận", "vao", "", { off: !duoc, f: 12 });
    }
    return h;
  },
  pLuat(d) {
    const lines = [
      `• Cấp <b>${d.capVao}</b> trở lên, tổ đội <b>${d.doiMin}–${d.doiMax}</b> người, tối đa <b>${d.luotNgay}</b> lượt/ngày.`,
      `• Phó bản gồm 5 trận ngũ hành (Kim, Mộc, Thủy, Hỏa, Thổ).`,
      `• Mỗi trận: hạ hết <b>${d.soQuan} quân trận</b> rồi tới <b>Trận nhãn</b> cùng hệ.`,
      `• Phá quân trận trong <b>${d.phaPhut} phút</b> khiến Trận nhãn giảm <b>${d.phaGiam}%</b> sinh lực.`,
      `• Mỗi lần vào bốc 1 <b>Thiên mệnh ngũ hành</b>: người hệ đó sát thương ×<b>${d.tmSt}</b>, quái bị hệ đó khắc máu ×<b>${d.tmMau}</b>.`,
      `• Qua mỗi trận mở rương thưởng; qua trận 4 nhận Võ Mục Lệnh (<b>${d.vuMucXu} Xu</b>); phá cả 5 trận thưởng lớn.`,
      `• Thời gian tối đa <b>${d.hanPhut} phút</b>. Tử trận hồi sinh ngay ở cửa trận.`,
    ];
    return X.t(14, 14, 353, 315, lines.join("<br><br>"), { cls: "w", c: "#e8d9b0", f: 11.5, lh: 16 });
  },
};
