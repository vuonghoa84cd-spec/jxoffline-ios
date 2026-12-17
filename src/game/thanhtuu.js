// Khung Thành Tựu (anh Khoai 11/12/2026 — phần 5 mục Thành Tựu; máy chủ may-chu/thanh-tuu.js, dữ liệu assets/data/thanh-tuu.json dựng từ JX 9.0
// settings/achievement + script/global/achievementsys, thuộc tính thành tựu theo XOYO attr.lua). Mở: bảng nhiệm vụ "vd:tt" (hdxoyo.js link) hoặc
// /api/viem-de { hd: "tt", viec: "mo" } trả { moUi: "tt", tt } (viemde.js xuLy -> HdXoyo.moUi).
// Thẻ: các nhóm (tiến độ từng thành tựu, lĩnh thưởng) + "Thuộc tính" (kích hoạt / nâng thuộc tính bằng điểm thành tựu, tối đa 3 nhánh) + "Danh hiệu".
import { Net } from "./net.js";
import { ItemDB } from "./itemdb.js";
import { XoyoUi as X } from "./xoyoui.js"; // 14/12: khung theo giao diện gốc XOYO (Ui/ui3_1024/achievementpanel/*.ini)

const so = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const NHANH_THU = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4 };

export const ThanhTuu = {
  A: null, el: null, D: null, s: null, nhom: null, _tai: null,
  // dữ liệu tĩnh (assets/data/thanh-tuu.json) — tải 1 lần; thêm 5 danh hiệu thành tựu JX9 (playertitle 324–327, 414 — chỉ tên) vào bảng danh hiệu
  tai() {
    if (this._tai) return this._tai;
    this._tai = fetch("assets/data/thanh-tuu.json?v=1212").then((r) => r.json()).then((D) => { this.D = D; this.themDanhHieu(); return D; });
    return this._tai;
  },
  themDanhHieu() {
    const T = ItemDB.titles, D = this.D; if (!T || !D || !Array.isArray(T.titles)) return;
    for (const [id, ten] of Object.entries(D.danhHieu || {})) if (!T.titles.some((x) => x.id === +id)) T.titles.push({ id: +id, name: ten, attrs: {} });
  },
  // ---------- khung XOYO achievementpanel.ini (600×400) + achievementattr_main.ini (397×403) ----------
  _dom() {
    if (this.el) return;
    this.el = X.khung("tt-modal", 600, 400, 952); this.w = this.el.firstChild;
    this.el.addEventListener("click", (e) => {
      if (e.target === this.el) return this.dong();
      const b = e.target.closest("[data-act]"); if (!b || !b.dataset.act) return;
      const a = b.dataset.act, n = b.dataset.n;
      if (a === "close") return this.dong();
      if (a === "nhom") { this.nhom = n; this.mo1 = 0; this._sc = 0; return this.ve(); }
      if (a === "mo1") { this.mo1 = this.mo1 === +n ? 0 : +n; return this.ve(); }
      if (a === "ttMo") { this.ttWin = this.ttWin ? 0 : 1; return this.ve(); }
      if (a === "ttTrang") { this.ttTrang = +n; return this.ve(); }
      if (a === "nhan") return this.goi({ viec: "nhan", n: n === "het" ? "het" : +n });
      if (a === "tt") return this.goi({ viec: "tt", n: +n });
      if (a === "dh") return this.goi({ viec: "dh", n: +n });
    });
  },
  dong() { if (this.el) this.el.classList.remove("on"); },
  async mo(A, s) {
    this.A = A; if (s) this.s = s;
    await Promise.all([this.tai().catch(() => null), X.tai().catch(() => null)]);
    if (!this.D) return A.P.hud.msg("Không tải được dữ liệu Thành Tựu");
    this._dom();
    if (!this.nhom) this.nhom = Object.keys(this.D.nhom)[0];
    this.el.classList.add("on"); this.el._co(); this.ve();
  },
  async goi(b) {
    const A = this.A, h = A && A.hero(); if (!h) return;
    try {
      const j = await Net.viemDe(h.slot | 0, { hd: "tt", ...b });
      A.applyServer(j); for (const t of j.tin || []) A.P.hud.msg(String(t));
      if (j.tt) { this.s = j.tt; if (h.ace && b.viec === "dh") { h.ace.titleId = b.n | 0; } this.ve(); }
      return j;
    } catch (e) { if (e.ma !== "het-phien") A.P.hud.msg(e.message); }
  },
  // tiến độ 1 thành tựu: [đã, cần] | null
  tienDo(a) {
    const s = this.s, k = a.dk; if (!s) return null;
    if (s.xong[a.id]) return null;
    if (k.tat) return [k.tat.filter((i) => s.xong[i]).length, k.tat.length];
    if (k.khac) return [s.khac[a.id] | 0, k.n];
    if (k.chuoi) return [Math.min(k.chuoi, s.chuoi | 0), k.chuoi];
    if (k.ngay) return [Math.min(k.ngay, s.ahtSo | 0), k.ngay];
    if (k.bo) return [s.bo[k.bo] | 0, 10];
    if (k.ban) return [Math.min(k.ban, s.ban | 0), k.ban];
    if (k.e && (k.n | 0) > 1) return [Math.min(k.n, s.dem[a.id] | 0), k.n];
    return null;
  },
  thuongChu(r) {
    if (!r) return "";
    if (r.dh) return `Danh hiệu ${r.ten}`;
    if (r.cn) return `${r.cn} Chân Nguyên`;
    const m = ItemDB.item(r.k);
    return `${r.n} ${(m && m.n) || r.k}`;
  },
  ve() {
    const D = this.D, s = this.s; if (!D || !s || !this.w) return;
    const con = s.diem - s.dung, chuaLanh = D.ds.filter((a) => s.xong[a.id] && !s.nhan[a.id] && a.thuong).length;
    const sc0 = this.w.querySelector(".sc[data-k=ds]"); if (sc0) this._sc = sc0.scrollTop;
    let h = X.im("\\spr\\ui4\\achievement\\background.spr", 0, 0)
      + X.btn("\\spr\\ui3\\arena\\close.spr", 570, 6, "", "close", "", { ov: 2 })
      + X.t(150, 5, 300, 20, "Hệ thống Thành Tựu", { cls: "c", c: "rgb(255,217,78)", f: 16, lh: 20 })
      + X.t(15, 36, 130, 20, "Điểm thành tựu hiện tại:", { c: "#f3ead7", f: 12, lh: 20 }) + X.t(150, 36, 80, 20, `${so(s.diem)}`, { c: "rgb(255,217,78)", f: 13, lh: 20 })
      + X.t(232, 36, 180, 20, `Đã đạt ${Object.keys(s.xong).length}/${D.ds.length}`, { c: "#c9b98f", f: 12, lh: 20 })
      + X.btn("\\spr\\ui4\\common\\小按钮四字.spr", 446, 34, `Lĩnh hết${chuaLanh ? ` (${chuaLanh})` : ""}`, "nhan", "het", { off: !chuaLanh, py: 0, f: 11.5, st: chuaLanh ? "color:rgb(30,255,30)" : "" })
      + X.btn("\\spr\\ui4\\common\\小按钮四字.spr", 520, 34, "Thuộc tính", "ttMo", "", { f: 11.5, sel: !!this.ttWin });
    // cây phân loại (ClassifyTree 15,60 210×320)
    const nh = Object.entries(D.nhom).map(([n, ten]) => {
      const L = D.ds.filter((a) => String(a.nhom) === n), x = L.filter((a) => s.xong[a.id]).length, l = L.some((a) => s.xong[a.id] && !s.nhan[a.id] && a.thuong);
      return [n, ten, `${x}/${L.length}`, l];
    });
    nh.push(["dh", "Danh hiệu thành tựu", `${(s.dh || []).length}/${Object.keys(D.danhHieu).length}`, false]);
    let cay = "";
    nh.forEach(([n, ten, dem, l], i) => {
      const on = this.nhom === n;
      cay += `<div class="a pk" data-act="nhom" data-n="${n}" style="left:0;top:${i * 22}px;width:190px;height:21px;${on ? "background:linear-gradient(90deg,rgba(255,200,80,.28),rgba(255,200,80,.05));" : ""}border-bottom:1px solid rgba(120,90,40,.25)">`
        + X.t(6, 3, 130, 16, `${on ? "▸ " : "• "}${esc(ten)}`, { c: on ? "rgb(255,217,78)" : "#e8d9b0", f: 12.5, lh: 16 })
        + X.t(136, 3, 50, 16, `${dem}${l ? " ★" : ""}`, { cls: "r", c: l ? "rgb(30,255,30)" : "#a99a7c", f: 11.5, lh: 16 }) + `</div>`;
    });
    h += `<div class="sc" style="left:15px;top:60px;width:210px;height:320px">${cay}<div style="height:${nh.length * 22}px"></div></div>`;
    // danh sách thành tựu (ScrollWndAchievements 240,60 353×322) — hộp tiêu đề title.spr 327×72, bấm để mở chi tiết detail.spr
    h += `<div class="sc" data-k="ds" style="left:240px;top:60px;width:353px;height:322px">${this.nhom === "dh" ? this.veDh() : this.veDs()}</div>`;
    if (this.ttWin) h += this.veTt();
    this.w.innerHTML = h;
    const sc = this.w.querySelector(".sc[data-k=ds]"); if (sc && this._sc) sc.scrollTop = this._sc;
  },
  icTt(a, x) { // biểu tượng thành tựu: hình phần thưởng (XOYO không ghi hình riêng từng thành tựu) -> hình 成就图标
    const r = a.thuong; if (r && r.k) { const ic = X.icon(r.k, 19, 17, 36, ItemDB); if (ic) return ic; }
    return X.im("\\spr\\ui4\\achievement\\成就图标.spr", 19, 17, x ? 1 : 0, { w: 36, h: 36, co: 1 });
  },
  veDs() {
    const D = this.D, s = this.s, thay = D.thay && D.thay[this.nhom];
    let y = 0, h = "";
    if (thay) { h += X.t(4, 2, 320, 30, `Nhóm gốc JX 9.0: ${esc(thay)} — bản này chưa có hoạt động đó nên đổi sang ${esc(D.nhom[this.nhom])}.`, { cls: "w", c: "#8d7f63", f: 11, lh: 13 }); y = 32; }
    for (const a of D.ds.filter((a) => String(a.nhom) === this.nhom)) {
      const x = !!s.xong[a.id], da = !!s.nhan[a.id], td = this.tienDo(a), mo = this.mo1 === a.id;
      h += `<div class="a pk" data-act="mo1" data-n="${a.id}" style="left:0;top:${y}px;width:327px;height:72px">` + X.im("\\spr\\ui4\\achievement\\title.spr", 0, 0) + this.icTt(a, x)
        + X.t(60, 0, 238, 72, `<div><div style="color:${x ? "rgb(255,217,78)" : "#f3ead7"};font-size:14px;line-height:18px">${esc(a.ten)}</div>${td ? `<div style="color:#a99a7c;font-size:11.5px">${so(td[0])}/${so(td[1])}</div>` : ""}${x && a.thuong && !da ? `<div style="color:rgb(30,255,30);font-size:11.5px">Có thưởng chưa lĩnh</div>` : ""}</div>`, { cls: "vc w" })
        + (x ? X.dau(230, 19, "Đã đạt") : "")
        + X.t(296, 0, 31, 72, a.diem, { cls: "c vc", c: "rgb(255,217,78)", f: 14, st: "justify-content:center" }) + `</div>`;
      y += 72;
      if (mo) {
        const dong = [`<div style="color:#fff;font-size:13px;line-height:17px">${esc(a.mo)}</div>`];
        if (a.goc) dong.push(`<div style="color:#8d7f63;font-size:11px">Gốc: ${esc(a.goc)}</div>`);
        if (a.thuong) dong.push(`<div style="color:rgb(250,140,70);font-size:13px;line-height:17px">Thưởng: ${esc(this.thuongChu(a.thuong))}</div>`);
        dong.push(`<div style="color:${x ? "rgb(0,255,0)" : "rgb(255,0,0)"};font-size:12px">${x ? "Đã hoàn thành" : td ? `Tiến độ: ${so(td[0])}/${so(td[1])}` : "Chưa hoàn thành"}</div>`);
        const cao = 30 + dong.length * 18;
        h += `<div class="a" style="left:0;top:${y}px;width:327px;height:${cao}px">` + X.im9("\\spr\\ui4\\achievement\\detail.spr", 0, 0, 327, cao, 15, 20)
          + `<div class="t w" style="left:30px;top:12px;width:215px;height:${cao - 18}px">${dong.join("")}</div>`
          + (a.thuong ? X.btn("\\spr\\ui4\\common\\小按钮四字.spr", 250, 12, x && !da ? "Lĩnh" : da ? "Đã lĩnh" : "Lĩnh", "nhan", a.id, { off: !(x && !da), f: 12, st: x && !da ? "color:rgb(30,255,30)" : "" }) : "") + `</div>`;
        y += cao;
      }
    }
    return h + `<div style="height:${y + 4}px"></div>`;
  },
  veDh() {
    const D = this.D, s = this.s, hr = this.A && this.A.hero(), cur = (hr && hr.ace && hr.ace.titleId) | 0;
    let y = 0, h = "";
    for (const [id, ten] of Object.entries(D.danhHieu)) {
      const co = (s.dh || []).includes(+id), a = D.ds.find((x) => x.thuong && x.thuong.dh === +id);
      h += `<div class="a" style="left:0;top:${y}px;width:327px;height:72px">` + X.im("\\spr\\ui4\\achievement\\title.spr", 0, 0)
        + X.im("\\spr\\ui4\\achievement\\成就图标.spr", 19, 17, co ? 1 : 0, { w: 36, h: 36, co: 1 })
        + X.t(60, 0, 180, 72, `<div><div style="color:${co ? "rgb(255,217,78)" : "#a99a7c"};font-size:14px;line-height:18px">${esc(ten)}</div><div style="color:#a99a7c;font-size:11.5px">${a ? `Hoàn thành: ${esc(a.ten)}` : ""}</div></div>`, { cls: "vc w" })
        + (co ? X.btn("\\spr\\ui4\\common\\小按钮四字.spr", 248, 26, cur === +id ? "Bỏ" : "Mang", "dh", cur === +id ? 0 : id, { f: 12 }) : X.t(240, 0, 80, 72, "Chưa có", { cls: "c vc", c: "#8a8a8a", st: "justify-content:center" })) + `</div>`;
      y += 72;
    }
    return h + `<div style="height:${y + 4}px"></div>`;
  },
  // Thuộc tính thành tựu — achievementattr_main.ini + achievementattr_*.ini (5 trang, mỗi dòng 25px: tên / nút + / cấp)
  veTt() {
    const D = this.D, s = this.s, T = D.thuocTinh, con = s.diem - s.dung, tr = this.ttTrang || 1;
    const moNhanh = new Set(Object.entries(s.tt).filter(([, v]) => v > 0).map(([l]) => ((T.ds.find((x) => x.loai === +l) || {}).nhanh)));
    let h = `<div class="a" style="left:101px;top:-2px;width:397px;height:403px">` + X.im("\\spr\\ui4\\主界面\\竞技场\\竞技场底图.spr", 0, 0)
      + X.t(120, 7, 160, 17, "Thuộc tính thành tựu", { cls: "c", c: "rgb(255,217,78)", f: 13, lh: 17 }) + X.btn("\\spr\\ui4\\common\\关闭.spr", 370, 3, "", "ttMo");
    Object.entries(T.nhanh).forEach(([n, ten], i) => { h += X.btn("\\spr\\ui4\\common\\分页.spr", 10 + 66 * i, 29, esc(ten.replace("Tấn công", "T.công").replace("Phòng thủ", "P.thủ")), "ttTrang", n, { sel: +n === tr, f: 10.5, st: +n === tr ? "color:#fff3b0" : "" }); });
    h += `<div class="a" style="left:4px;top:49px;width:389px;height:348px">` + X.im("\\spr\\ui4\\achievement\\成就属性内底.spr", 0, 0);
    const mo = moNhanh.has(tr);
    T.ds.filter((x) => x.nhanh === tr).forEach((x, i) => {
      const cap = s.tt[x.loai] | 0, pt = /_v$/.test(x.k) ? "" : "%", gia = T.gia[cap], y = 10 + 25 * i;
      const khoa = cap >= 5 || con < gia || (!cap && !mo && moNhanh.size >= T.toiDaNhanh);
      h += X.t(10, y, 262, 15, `${esc(x.ten)}${cap ? ` <span style="color:#7ee07e">+${x.cap[cap - 1]}${pt}</span>` : ""}${x.co ? "" : ' <span style="color:#7d6f55">(chưa có tác dụng)</span>'}`, { c: x.co ? "#f3ead7" : "#8a8a8a", f: 12, lh: 15 })
        + X.btn("\\spr\\ui3\\剑侠助手\\加button.spr", 280, y + 1, "", "tt", x.loai, { off: khoa, offF: 2, tip: cap < 5 ? `${cap ? "Nâng" : "Kích hoạt"}: ${gia} điểm → +${x.cap[cap]}${pt}` : "Cấp tối đa" })
        + X.t(297, y, 88, 15, cap ? `Cấp ${cap}/5` : "Chưa kích hoạt", { c: cap ? "rgb(255,217,78)" : "#a99a7c", f: 11.5, lh: 15 });
    });
    h += X.t(10, 285, 200, 17, `Điểm thành tựu còn: <span style="color:rgb(255,217,78)">${so(con)}</span>`, { f: 12, lh: 17 })
      + X.t(10, 305, 200, 17, `Đã dùng: <span style="color:rgb(255,217,78)">${so(s.dung)}</span>`, { f: 12, lh: 17 })
      + X.t(10, 325, 375, 17, `Giá mỗi cấp ${T.gia.join(" / ")} điểm · tối đa ${T.toiDaNhanh} trang kích hoạt cùng lúc`, { c: "#8d7f63", f: 11, lh: 17 })
      + X.t(220, 285, 160, 17, mo ? "Trang này đã kích hoạt" : `Đã kích hoạt ${moNhanh.size}/${T.toiDaNhanh} trang`, { cls: "r", c: mo ? "#7ee07e" : "#a99a7c", f: 11.5, lh: 17 });
    return h + `</div></div>`;
  },
};
