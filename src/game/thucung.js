// Bạn Đồng Hành — khung XOYO (14/12/2026)
// Tài nguyên: guide.spr (656×455), common/{关闭,分页,大按钮四字,小按钮四字}.spr. Máy chủ: may-chu/thu-cung.js { hd: "tc", ui: 1 }.
import { Net } from "./net.js";
import { ItemDB } from "./itemdb.js";
import { XoyoUi as X, esc } from "./xoyoui.js";

const so = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
const NEN = "\\spr\\ui4\\主界面\\活动引导\\guide.spr";
const DONG = "\\spr\\ui4\\common\\关闭.spr";
const TAB = "\\spr\\ui4\\common\\分页.spr";
const NUT4 = "\\spr\\ui4\\common\\大按钮四字.spr";
const NUT4_NHO = "\\spr\\ui4\\common\\小按钮四字.spr";

export const ThuCungUi = {
  A: null, el: null, w: null, d: null, the: 0, xnXoa: false, doiTenMode: false, doiKnMode: false,
  _dom() {
    if (this.el) return;
    this.el = X.khung("tc-modal", 656, 455, 952);
    this.w = this.el.firstChild;
    this.el.addEventListener("click", (e) => {
      if (e.target === this.el) return this.dong();
      const b = e.target.closest("[data-act]");
      if (!b || !b.dataset.act) return;
      const a = b.dataset.act, n = b.dataset.n;
      if (a === "close") return this.dong();
      if (a === "the") { this.the = +n; this.xnXoa = false; this.doiTenMode = false; this.doiKnMode = false; return this.ve(); }
      if (a === "tao") return this.goi({ viec: "tao" });
      if (a === "goi") {
        const w = this.A && this.A.world && this.A.world(), h = this.A && this.A.hero && this.A.hero();
        const z = (w && w.zone ? w.zone.id : h && h.z) | 0;
        return this.goi({ viec: "goi", z });
      }
      if (a === "len") return this.goi({ viec: "len" });
      if (a === "an") return this.goi({ viec: "an", k: n });
      if (a === "truyen") return this.goi({ viec: "truyen" });
      if (a === "hinh") return this.goi({ viec: "hinh", n: +n });
      if (a === "mua") return this.goi({ viec: "mua", n: +n });
      if (a === "doiTenMo") { this.doiTenMode = !this.doiTenMode; this.doiKnMode = false; this.xnXoa = false; return this.ve(); }
      if (a === "doiKnMo") { this.doiKnMode = !this.doiKnMode; this.doiTenMode = false; this.xnXoa = false; return this.ve(); }
      if (a === "doiKn") { this.doiKnMode = false; return this.goi({ viec: "doiKn", n: +n }); }
      if (a === "doiTenOk") {
        const inp = this.w.querySelector("#tc-ten-in");
        const t = inp ? inp.value.trim() : "";
        if (t.length < 2 || t.length > 16) { if (this.A) this.A.P.hud.msg("Tên dài 2–16 ký tự"); return; }
        this.doiTenMode = false;
        return this.goi({ viec: "ten", t });
      }
      if (a === "xoa") {
        if (!this.xnXoa) { this.xnXoa = true; return this.ve(); }
        this.xnXoa = false;
        return this.goi({ viec: "xoa" });
      }
      if (a === "huyXoa") { this.xnXoa = false; return this.ve(); }
    });
  },
  dong() { this.xnXoa = false; this.doiTenMode = false; this.doiKnMode = false; if (this.el) this.el.classList.remove("on"); },
  async mo(A, d) {
    this.A = A;
    await X.tai().catch(() => null);
    this._dom();
    if (d) this.d = d;
    this.xnXoa = false;
    this.doiTenMode = false;
    this.doiKnMode = false;
    this.el.classList.add("on");
    this.el._co();
    this.ve();
  },
  async goi(b) {
    const A = this.A, h = A && A.hero();
    if (!h) return;
    try {
      const j = await Net.viemDe(h.slot | 0, { hd: "tc", ui: 1, ...b });
      A.applyServer(j);
      for (const t of j.tin || []) A.P.hud.msg(String(t));
      if (j.msg) A.P.hud.msg(String(j.msg));
      if (j.tcUi) this.d = j.tcUi;
      this.ve();
    } catch (e) {
      if (e.ma !== "het-phien") A.P.hud.msg(e.message);
    }
  },
  ve() {
    const d = this.d;
    if (!d || !this.w) return;
    const THE = ["Đồng hành", "Nuôi · Cấp", "Ngoại hình", "Hoạt động"];
    let h = X.im(NEN, 0, 0)
      + X.t(200, 7, 256, 18, "Bạn Đồng Hành", { cls: "c", c: "rgb(255,217,78)", f: 14, lh: 18 })
      + X.btn(DONG, 626, 4, "", "close");
    THE.forEach((t, i) => {
      h += X.btn(TAB, 12 + 68 * i, 29, t, "the", i, {
        sel: this.the === i, f: 10, st: `white-space:nowrap;${this.the === i ? "color:#fff3b0" : ""}`,
      });
    });
    h += X.t(290, 32, 354, 16,
      `Xu: <b style="color:#ffd54a">${so(d.xu)}</b> · Thuốc TT: <b style="color:#7ee07e">${d.thuoc}</b> · Thiệp: <b style="color:#7ee07e">${d.thiep}</b>`,
      { cls: "r", c: "#c9b98f", f: 11 });
    h += `<div class="a" style="left:12px;top:53px;width:632px;height:390px;background:rgba(14,10,6,.82);border:1px solid #594424">`
      + (this.the === 0 ? this.pChinh(d) : this.the === 1 ? this.pNuoi(d) : this.the === 2 ? this.pHinh(d) : this.pHd(d))
      + `</div>`;
    this.w.innerHTML = h;
  },
  pChinh(d) {
    const dm = d.diem || {};
    if (!d.co || !d.pet) {
      const duDk = d.ts > d.minTs || (d.ts === d.minTs && d.lvl >= d.minCap);
      const dkTxt = d.minTs > 0 ? `Trùng Sinh ${d.minTs} cấp ${d.minCap} trở lên` : `Cấp ${d.minCap} trở lên`;
      return `<div class="a" style="left:24px;top:24px;width:584px;height:210px;border:1px solid #4a3a22;background:#19120b;box-sizing:border-box">`
        + X.t(16, 16, 552, 20, "Chưa có Bạn Đồng Hành", { cls: "c", c: "#ffd54a", f: 14, st: "font-weight:bold" })
        + X.t(16, 48, 552, 40,
          `Điều kiện tạo: <b style="color:${duDk ? "#7ee07e" : "#ff8a6b"}">${dkTxt}</b> (hiện tại: TS ${d.ts} cấp ${d.lvl}).<br>Cần 1 <b>Thiệp đồng hành</b> (đang có: <b style="color:${d.thiep > 0 ? "#7ee07e" : "#ff8a6b"}">${d.thiep}</b>).`,
          { cls: "w c", f: 12, lh: 18 })
        + X.t(16, 98, 552, 20,
          `Điểm bảo lưu — Thăng cấp: <b style="color:#ffd54a">${dm.tc | 0}</b> · Tăng trưởng: <b style="color:#ffd54a">${dm.tt | 0}</b> · Tu luyện: <b style="color:#ffd54a">${dm.tl | 0}</b>`,
          { cls: "c", c: "#c9b98f", f: 11.5 })
        + X.btn(NUT4, 190, 140, "Tạo đồng hành", "tao", "", { off: !(duDk && d.thiep > 0), f: 11, st: "white-space:nowrap" })
        + X.btn(NUT4, 300, 140, "Mua Thiệp Xu", "the", 3, { f: 11, st: "white-space:nowrap" })
        + `</div>`;
    }

    const p = d.pet;
    let h = `<div class="a" style="left:12px;top:10px;width:608px;height:66px;border:1px solid #4a3a22;background:#19120b;box-sizing:border-box">`
      + X.icon("ace:ms:3453", 12, 14, 38, ItemDB)
      + X.t(60, 10, 340, 20, `<b style="color:#ffe9a6">${esc(p.ten)}</b> <span style="color:#7ee07e">· Cấp ${p.cap}/${p.capToiDa}</span>`, { f: 13.5 })
      + X.t(60, 33, 340, 18, `Ngoại hình: <b style="color:#ffd54a">${esc(p.hinhTen)}</b> (${esc(p.res)})`, { c: "#c9b98f", f: 11.5 })
      + X.t(382, 22, 214, 20,
        p.goi ? `<b style="color:#7ee07e">● Đang đi theo</b>` : `<span style="color:#a89878">○ Đang thu hồi</span>`,
        { cls: "r", f: 11 })
      + `</div>`;

    const knTxt = p.kn
      ? `<b style="color:#ffd54a">${esc(p.kn.ten)}</b> ${p.kn.v ? `<b style="color:#7ee07e">+${p.kn.v}${p.kn.dv}</b>` : `<span style="color:#a89878">(chưa kích hoạt ở cấp ${p.cap})</span>`}`
      : "—";
    h += `<div class="a" style="left:12px;top:84px;width:608px;height:42px;border:1px solid #4a3a22;background:#19120b;box-sizing:border-box">`
      + X.t(12, 12, 480, 18, `Kỹ năng đồng hành: ${knTxt}`, { f: 12 })
      + X.btn(NUT4_NHO, 514, 10, `Đổi (${d.doiKn || 20}Xu)`, "doiKnMo", "", { off: d.xu < (d.doiKn || 20), f: 9.5, st: "white-space:nowrap" })
      + `</div>`;

    h += `<div class="a" style="left:12px;top:134px;width:608px;height:132px;border:1px solid #4a3a22;background:#19120b;box-sizing:border-box">`
      + X.t(12, 8, 584, 18, "Thuộc tính cộng cho chủ nhân:", { c: "#ffd54a", f: 12, st: "font-weight:bold" });
    (p.at || []).forEach((a, i) => {
      const x = 14 + (i % 2) * 296, y = 32 + Math.floor(i / 2) * 28;
      h += `<div class="a" style="left:${x}px;top:${y}px;width:284px;height:23px;border-bottom:1px solid #352817">`
        + X.t(4, 3, 180, 16, esc(a.ten), { c: "#e8d9b0", f: 11.5 })
        + X.t(188, 3, 90, 16, `+${so(a.v)}`, { cls: "r", c: "#7ee07e", f: 12 })
        + `</div>`;
    });
    h += `</div>`;

    h += `<div class="a" style="left:12px;top:274px;width:608px;height:52px;border:1px solid #4a3a22;background:#19120b;box-sizing:border-box">`
      + X.t(12, 7, 584, 16,
        `Điểm hiện có — Thăng cấp: <b style="color:#ffd54a">${dm.tc | 0}</b> · Tăng trưởng: <b style="color:#ffd54a">${dm.tt | 0}</b> · Tu luyện: <b style="color:#ffd54a">${dm.tl | 0}</b>`,
        { f: 11.5 })
      + X.t(12, 28, 584, 16,
        d.next
          ? `Lên cấp ${p.cap + 1}: cần ${d.next.tc} / ${d.next.tt} / ${d.next.tl} điểm · ${d.next.thuoc} Thuốc TT · Tỉ lệ <b>${d.next.rate}%</b>`
          : `<span style="color:#7ee07e">Bạn đồng hành đã đạt cấp tối đa (${p.capToiDa}).</span>`,
        { c: "#c9b98f", f: 11 })
      + `</div>`;

    if (this.doiKnMode) {
      const dsKhac = (d.knDs || []).filter((x) => x.id !== d.knId);
      h += `<div class="a" style="left:12px;top:336px;width:608px;height:44px;border:1px solid #594424;background:#1d150c;box-sizing:border-box">`
        + X.t(8, 13, 100, 18, `Đổi (${d.doiKn || 20} Xu):`, { c: "#ffd54a", f: 11 })
        + dsKhac.map((k, idx) => X.btn(NUT4, 102 + idx * 144, 9, `${k.ten.replace(/^Tăng /, "")} (+${k.v}${k.dv})`, "doiKn", k.id, { off: d.xu < (d.doiKn || 20), f: 9.5, st: "white-space:nowrap;width:138px" })).join("")
        + X.btn(NUT4_NHO, 536, 11, "Hủy", "doiKnMo", "", { f: 10, st: "white-space:nowrap" })
        + `</div>`;
    } else if (this.doiTenMode) {
      h += `<div class="a" style="left:12px;top:336px;width:608px;height:40px;border:1px solid #594424;background:#1d150c;box-sizing:border-box">`
        + X.t(10, 11, 145, 18, `Tên mới (${d.doiTen} Xu):`, { c: "#ffd54a", f: 11.5 })
        + `<input id="tc-ten-in" class="a" type="text" maxlength="16" value="${esc(p.ten)}" style="left:156px;top:8px;width:230px;height:22px;background:#0e0a06;color:#ffe9a6;border:1px solid #6b5229;padding:0 6px;font:12px Tahoma,sans-serif">`
        + X.btn(NUT4, 398, 7, "Lưu tên", "doiTenOk", "", { f: 10.5, st: "white-space:nowrap;color:#7ee07e" })
        + X.btn(NUT4, 498, 7, "Hủy bỏ", "doiTenMo", "", { f: 10.5, st: "white-space:nowrap" })
        + `</div>`;
    } else if (this.xnXoa) {
      h += `<div class="a" style="left:12px;top:336px;width:608px;height:40px;border:1px solid #8a3322;background:#26120e;box-sizing:border-box">`
        + X.t(10, 11, 390, 18, "Thả sẽ mất bạn đồng hành (điểm vẫn giữ lại). Xác nhận?", { c: "#ff9b85", f: 11.5 })
        + X.btn(NUT4, 404, 7, "Xác nhận thả", "xoa", "", { f: 10, st: "white-space:nowrap;color:#ff8a6b" })
        + X.btn(NUT4, 504, 7, "Hủy bỏ", "huyXoa", "", { f: 10.5, st: "white-space:nowrap" })
        + `</div>`;
    } else {
      h += X.btn(NUT4, 12, 342, p.goi ? "Thu hồi" : "Gọi theo", "goi", "", { f: 11, st: "white-space:nowrap" })
        + X.btn(NUT4, 114, 342, `Đổi tên (${d.doiTen}Xu)`, "doiTenMo", "", { off: d.xu < d.doiTen, f: 10, st: "white-space:nowrap" })
        + X.btn(NUT4, 216, 342, "Nuôi · Cấp", "the", 1, { f: 10.5, st: "white-space:nowrap" })
        + X.btn(NUT4, 524, 342, "Thả", "xoa", "", { f: 11, st: "white-space:nowrap;color:#ff9b85" });
    }
    return h;
  },
  pNuoi(d) {
    const dm = d.diem || {}, nx = d.next, co = d.co && d.pet;
    const duDiem = !!(co && nx && dm.tc >= nx.tc && dm.tt >= nx.tt && dm.tl >= nx.tl && d.thuoc >= nx.thuoc);
    let h = `<div class="a" style="left:12px;top:10px;width:608px;height:96px;border:1px solid #4a3a22;background:#19120b;box-sizing:border-box">`
      + X.t(12, 8, 450, 18, co ? `Thăng cấp: <b style="color:#ffd54a">${esc(d.pet.ten)}</b> (Cấp ${d.pet.cap}/${d.pet.capToiDa})` : "Chưa có bạn đồng hành", { f: 12 });
    if (co && nx) {
      h += X.t(12, 30, 470, 18,
        `Thăng cấp: <b style="color:${dm.tc >= nx.tc ? "#7ee07e" : "#ff8a6b"}">${dm.tc}/${nx.tc}</b> · Tăng trưởng: <b style="color:${dm.tt >= nx.tt ? "#7ee07e" : "#ff8a6b"}">${dm.tt}/${nx.tt}</b> · Tu luyện: <b style="color:${dm.tl >= nx.tl ? "#7ee07e" : "#ff8a6b"}">${dm.tl}/${nx.tl}</b>`,
        { f: 11 })
        + X.t(12, 52, 470, 18,
          `Thuốc tăng trưởng: <b style="color:${d.thuoc >= nx.thuoc ? "#7ee07e" : "#ff8a6b"}">${d.thuoc}/${nx.thuoc}</b> · Tỉ lệ thành công: <b style="color:#ffd54a">${nx.rate}%</b>`,
          { c: "#c9b98f", f: 11 })
        + X.btn(NUT4, 498, 34, "Thăng cấp", "len", "", { off: !duDiem, f: 11, st: "white-space:nowrap" });
    } else {
      h += X.t(12, 36, 584, 20, co ? "Đã đạt cấp tối đa." : "Tạo bạn đồng hành trước khi nâng cấp.", { c: "#a89878", f: 11.5 });
    }
    h += `</div>`;

    // 4 loại trái cây
    h += `<div class="a" style="left:12px;top:114px;width:608px;height:164px;border:1px solid #4a3a22;background:#19120b;box-sizing:border-box">`
      + X.t(12, 8, 584, 18, "Cho ăn trái cây (+2 điểm tăng trưởng & +1.000.000 kinh nghiệm):", { c: "#ffd54a", f: 11.5 });
    (d.trai || []).forEach((tr, i) => {
      const x = 12 + (i % 2) * 296, y = 32 + Math.floor(i / 2) * 62;
      const can = !!(co && tr.co > 0 && tr.daAn < tr.maxAn);
      h += `<div class="a" style="left:${x}px;top:${y}px;width:288px;height:54px;border:1px solid #3a2e1c;background:#140e09;box-sizing:border-box">`
        + X.icon(tr.k, 8, 10, 32, ItemDB)
        + X.t(46, 8, 154, 16, `<b>${esc(tr.ten)}</b>`, { c: "#f3ead7", f: 11.5 })
        + X.t(46, 28, 154, 16, `Có: <b>${tr.co}</b> · Hôm nay: ${tr.daAn}/${tr.maxAn}`, { c: tr.daAn >= tr.maxAn ? "#ff8a6b" : "#c9b98f", f: 10.5 })
        + X.btn(NUT4_NHO, 210, 17, "Cho ăn", "an", tr.k, { off: !can, f: 10.5, st: "white-space:nowrap" })
        + `</div>`;
    });
    h += `</div>`;

    // truyền kinh nghiệm
    const tv = d.truyen || {}, canTv = !!(co && d.exp >= tv.can && tv.da < tv.max);
    h += `<div class="a" style="left:12px;top:286px;width:608px;height:94px;border:1px solid #4a3a22;background:#19120b;box-sizing:border-box">`
      + X.t(12, 8, 470, 18, "Truyền kinh nghiệm (+1 điểm tu luyện):", { c: "#ffd54a", f: 12 })
      + X.t(12, 30, 470, 18, `Mỗi lần tiêu <b>${so(tv.tru)}</b> KN (yêu cầu hiện có ≥ ${so(tv.can)} KN) · Hôm nay: <b>${tv.da}/${tv.max}</b>`, { c: "#c9b98f", f: 11 })
      + X.t(12, 52, 470, 18, `Kinh nghiệm hiện có: <b style="color:${d.exp >= tv.can ? "#7ee07e" : "#ff8a6b"}">${so(d.exp)}</b>`, { f: 11 })
      + X.btn(NUT4, 498, 34, "Truyền KN", "truyen", "", { off: !canTv, f: 11, st: "white-space:nowrap" })
      + `</div>`;
    return h;
  },
  pHinh(d) {
    const curId = d.pet ? d.pet.hinh : 0, co = !!(d.co && d.pet);
    let h = X.t(14, 10, 604, 18, `Đổi ngoại hình tốn <b style="color:#ffd54a">${d.doiHinh} Xu</b> · Nhóm ngoại hình mở dần theo mỗi ${d.buocHinh || 5} cấp.`, { c: "#c9b98f", f: 11.5 })
      + `<div class="sc" style="left:12px;top:32px;width:608px;height:348px">`;
    (d.hinhDs || []).forEach((x, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const lx = col * 298, ty = row * 48, isCur = curId === x.id;
      const can = co && x.mo && !isCur && d.xu >= d.doiHinh;
      h += `<div class="a" style="left:${lx}px;top:${ty}px;width:292px;height:43px;border:1px solid ${isCur ? "#ffd54a" : "#3a2e1c"};background:${isCur ? "rgba(92,66,24,.45)" : "#19120b"};box-sizing:border-box">`
        + X.t(8, 5, 200, 16, `<b style="color:${x.mo ? "#ffe9a6" : "#8a7a62"}">${esc(x.ten)}</b>`, { f: 11.5 })
        + X.t(8, 22, 200, 15, `Cấp ${x.capTu}–${x.capDen} · ${esc(x.res)}`, { c: x.mo ? "#b8a684" : "#786c58", f: 10 })
        + (isCur
          ? X.t(214, 13, 70, 16, "Đang dùng", { cls: "r", c: "#7ee07e", f: 10.5 })
          : !x.mo
            ? X.t(214, 13, 70, 16, `Cấp ${x.capTu}+`, { cls: "r", c: "#ff8a6b", f: 10.5 })
            : X.btn(NUT4_NHO, 216, 12, "Đổi hình", "hinh", x.id, { off: !can, f: 10, st: "white-space:nowrap" }))
        + `</div>`;
    });
    h += `</div>`;
    return h;
  },
  pHd(d) {
    let h = `<div class="a" style="left:12px;top:10px;width:608px;height:218px;border:1px solid #4a3a22;background:#19120b;box-sizing:border-box">`
      + X.t(12, 8, 584, 18, "8 Hoạt động nhận điểm thăng cấp mỗi ngày (+1 điểm / hoạt động):", { c: "#ffd54a", f: 11.5 });
    (d.hd || []).forEach((x, i) => {
      const lx = 12 + (i % 2) * 296, ty = 32 + Math.floor(i / 2) * 38;
      h += `<div class="a" style="left:${lx}px;top:${ty}px;width:288px;height:33px;border:1px solid #352817;background:#140e09;box-sizing:border-box">`
        + X.t(8, 4, 272, 26, `<b style="color:${x.xong ? "#7ee07e" : "#8a7a62"}">${x.xong ? "✔" : "○"}</b> ${esc(x.ten)}`, { cls: "w", c: x.xong ? "#e8ffd9" : "#d4c4a1", f: 10.5, lh: 13 })
        + `</div>`;
    });
    h += X.t(12, 192, 584, 18, `Dã Tẩu hôm nay: <b style="color:#ffd54a">${d.dt}/10</b> · Trái cây rơi hôm nay: <b style="color:#ffd54a">${d.traiRoi}/${d.traiRoiMax}</b>`, { c: "#c9b98f", f: 11 })
      + `</div>`;

    h += `<div class="a" style="left:12px;top:236px;width:608px;height:142px;border:1px solid #4a3a22;background:#19120b;box-sizing:border-box">`
      + X.t(12, 8, 584, 18, `Cửa hàng Xu (đang có ${so(d.xu)} Xu):`, { c: "#ffd54a", f: 11.5 });
    (d.shop || []).forEach((s, i) => {
      const ty = 32 + i * 50, can = d.xu >= s.gia;
      h += `<div class="a" style="left:12px;top:${ty}px;width:584px;height:42px;border:1px solid #3a2e1c;background:#140e09;box-sizing:border-box">`
        + X.icon(s.k, 8, 5, 32, ItemDB)
        + X.t(48, 13, 220, 16, `<b>${esc(s.ten)}</b>`, { c: "#f3ead7", f: 12 })
        + X.t(274, 13, 100, 16, `Đang có: <b>${s.co}</b>`, { c: "#c9b98f", f: 11 })
        + X.t(380, 13, 110, 16, `<b style="color:#ffd54a">${so(s.gia)} Xu</b>`, { f: 11.5 })
        + X.btn(NUT4_NHO, 504, 11, "Đổi 1", "mua", s.i, { off: !can, f: 10.5, st: "white-space:nowrap" })
        + `</div>`;
    });
    h += `</div>`;
    return h;
  },
};
