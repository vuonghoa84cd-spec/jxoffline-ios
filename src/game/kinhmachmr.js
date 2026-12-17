// Kinh mạch mở rộng — khung theo giao diện gốc XOYO (anh Khoai 14/12): khung 角色信息底板 302×449 + trang 经脉 (Ui/ui3_1024/玩家装备与人物状态_经脉.ini,
// nền 经脉底.spr 294×394 ở (4,49)), 12 mạch xếp dọc cột trái (MeridianConfig 小按钮四字), huyệt đạo 经脉点.spr theo tọa độ Ui/ui3_1024/Meridian/*.ini,
// 气盈丹田 (Khí Doanh Đan Điền: 8 điểm imgBreathPoint, nút 1/7/30 ngày), hộp 冲穴确认框 (经脉描述.spr 302×268) khi xung huyệt.
// Máy chủ: may-chu/kinh-mach-mr.js — /api/viem-de { hd: "kmr", ui: 1, viec } trả { kmr: uiData }.
// 8 mạch gốc chỉ xem (xung ở F3 > Kinh mạch như cũ); 4 mạch mới Thủ Tam Âm / Thủ Tam Dương / Túc Tam Âm / Túc Tam Dương xung tại đây.
import { Net } from "./net.js";
import { ItemDB } from "./itemdb.js";
import { XoyoUi, esc } from "./xoyoui.js";

const so = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
// [x, y, bên chữ 0 trái / 1 phải] — 16 huyệt mỗi mạch, thứ tự 督 任 冲 带 阴维 阳维 阴跷 阳跷 手三阴 手三阳 足三阴 足三阳
const DIEM = [[[175,18,0],[181,38,1],[180,58,1],[198,80,1],[191,98,1],[177,116,1],[161,138,0],[166,158,0],[171,178,0],[180,198,0],[190,218,1],[185,238,1],[175,258,1],[161,278,0],[156,298,0],[161,320,1]],[[161,18,1],[161,38,0],[161,58,1],[161,78,0],[161,98,1],[161,118,0],[161,138,1],[161,158,0],[161,178,1],[161,198,0],[161,218,1],[161,238,0],[161,258,1],[161,278,0],[161,298,1],[161,320,0]],[[176,20,1],[170,40,0],[160,60,0],[155,78,1],[152,96,0],[147,113,1],[142,132,0],[137,150,1],[140,168,0],[142,188,1],[145,203,0],[148,219,1],[151,238,0],[154,257,1],[151,276,0],[148,295,1]],[[218,120,1],[214,95,1],[204,75,1],[186,63,1],[166,63,0],[149,75,0],[153,105,0],[135,122,0],[132,145,0],[135,168,0],[139,191,0],[147,210,0],[165,228,1],[182,213,1],[185,193,1],[182,173,1]],[[176,20,1],[178,40,0],[176,60,0],[170,78,1],[160,96,0],[155,113,1],[147,132,0],[142,150,1],[155,168,0],[167,188,1],[175,203,0],[170,219,1],[165,238,0],[160,257,1],[160,276,0],[160,295,1]],[[163,45,0],[176,55,1],[168,70,0],[160,85,1],[150,100,0],[147,122,1],[143,138,0],[142,160,1],[149,178,0],[156,196,1],[163,216,0],[170,236,1],[165,256,0],[160,276,1],[155,296,0],[155,315,1]],[[180,28,1],[189,51,1],[180,69,1],[164,58,0],[158,78,0],[153,103,0],[139,123,0],[159,130,1],[159,153,0],[155,177,1],[153,198,0],[150,216,1],[144,238,0],[140,256,1],[142,279,0],[150,300,1]],[[191,38,1],[176,18,1],[156,25,0],[161,48,0],[178,68,1],[168,78,0],[188,98,0],[175,120,1],[158,142,0],[168,172,1],[173,200,0],[170,230,1],[161,258,0],[161,278,1],[155,298,0],[161,320,1]],[[125,36,0],[122,70,0],[152,59,1],[155,85,0],[167,108,0],[185,72,1],[212,89,1],[220,107,1],[195,122,1],[174,138,1],[148,146,0],[170,162,1],[144,238,0],[140,256,1],[142,279,0],[150,300,1]],[[125,36,0],[118,83,0],[152,59,0],[175,38,1],[192,52,1],[205,68,1],[213,89,1],[220,110,1],[190,120,0],[170,137,1],[173,158,0],[168,181,1],[165,238,0],[160,257,1],[160,276,0],[160,295,1]],[[193,86,1],[178,72,1],[166,88,0],[169,105,0],[170,123,1],[157,136,0],[140,149,0],[140,169,1],[149,186,0],[155,206,1],[152,230,0],[139,251,1],[161,258,0],[161,278,1],[155,298,0],[161,320,1]],[[172,44,0],[184,62,1],[180,82,0],[167,96,1],[156,116,0],[161,137,1],[174,154,0],[182,175,1],[185,197,0],[188,220,1],[184,245,0],[175,268,1],[165,256,0],[160,276,1],[155,296,0],[155,315,1]]];
const TEN = ["Đốc Mạch", "Nhâm Mạch", "Xung Mạch", "Đới Mạch", "Âm Duy", "Dương Duy", "Âm Khiêu", "Dương Khiêu", "Thủ Tam Âm", "Thủ Tam Dương", "Túc Tam Âm", "Túc Tam Dương"];
const THO = [[149, 76], [189, 76], [217, 104], [217, 144], [189, 172], [149, 172], [121, 144], [121, 104]]; // imgBreathPoint_0..7
const DOT = "\\spr\\ui4\\主界面\\经脉系统\\经脉点.spr", NUT = "\\spr\\ui4\\common\\小按钮四字.spr", TAB = "\\spr\\ui4\\common\\分页.spr", DONG = "\\spr\\ui4\\common\\关闭.spr";
const CSS = `@keyframes kmrNhay{0%,100%{filter:drop-shadow(0 0 1px #6f6) brightness(1)}50%{filter:drop-shadow(0 0 5px #6f6) brightness(1.6)}}
#kmr-modal .nx{animation:kmrNhay 1.1s infinite}#kmr-modal .ht{font-size:11px;line-height:12px;color:rgb(218,255,165)}#kmr-modal .ht.toi{color:#8d8a78}`;

export const KinhMachMr = {
  A: null, el: null, w: null, d: null, the: 0, chon: 8, kd: false, hoi: null, xemHuyet: -1,
  _dom() {
    if (this.el) return;
    if (!document.getElementById("kmr-css")) { const s = document.createElement("style"); s.id = "kmr-css"; s.textContent = CSS; document.head.appendChild(s); }
    this.el = XoyoUi.khung("kmr-modal", 302, 449, 952); this.w = this.el.firstChild;
    this.el.addEventListener("click", (e) => {
      if (e.target === this.el) return this.dong();
      const b = e.target.closest("[data-act]"); if (!b || !b.dataset.act) return;
      const a = b.dataset.act, n = b.dataset.n;
      if (a === "close") return this.hoi ? (this.hoi = null, this.ve()) : this.dong();
      if (a === "the") { this.the = +n; this.hoi = null; return this.ve(); }
      if (a === "mach") { this.chon = +n; this.kd = false; this.xemHuyet = -1; return this.ve(); }
      if (a === "kd") { this.kd = !this.kd; return this.ve(); }
      if (a === "huyet") return this.bamHuyet(+n);
      if (a === "huy") { this.hoi = null; return this.ve(); }
      if (a === "ok") { const q = this.hoi; this.hoi = null; if (q) return this.goi(q.b); return; }
      if (a === "kdMua") return this.hoiKd(+n);
      if (a === "doiCn") return this.goi({ viec: "doiCn", n: +n });
      if (a === "doiHmd") return this.goi({ viec: "doiHmd", n: +n });
    });
  },
  dong() { this.hoi = null; this.el.classList.remove("on"); },
  async mo(A, d) { this.A = A; await XoyoUi.tai().catch(() => null); this._dom(); if (d) this.d = d; this.hoi = null; this.el.classList.add("on"); this.el._co(); this.ve(); },
  async goi(b) {
    const A = this.A, h = A && A.hero(); if (!h) return;
    try {
      const j = await Net.viemDe(h.slot | 0, { hd: "kmr", ui: 1, ...b }); A.applyServer(j);
      for (const t of j.tin || []) A.P.hud.msg(String(t)); if (j.msg) A.P.hud.msg(String(j.msg));
      if (j.kmr) this.d = j.kmr; this.ve();
    } catch (e) { if (e.ma !== "het-phien") A.P.hud.msg(e.message); }
  },
  // huyệt thứ j của mạch mở rộng (12 huyệt) đặt lên 16 điểm của đồ hình XOYO, rải đều từ đầu đến cuối đường mạch
  viTri(m, j) { return m < 8 ? j : Math.round((j * 15) / 11); },
  huyetCua(m) {
    const d = this.d;
    if (m >= 8) return ((d.mach[m - 8] || {}).huyet || []).map((x) => ({ ten: x.ten, desc: x.desc, hn: x.hn, dmd: x.dmd }));
    const g = ((ItemDB.meridian && ItemDB.meridian.meridians) || []).find((x) => x.id === m + 1);
    return ((g && g.nodes) || []).map((x) => ({ ten: x.name, desc: `${x.desc} +${x.attrs && x.attrs[0] ? x.attrs[0].v : 0}` }));
  },
  lvCua(m) { const d = this.d; return m < 8 ? d.goc[m] | 0 : d.mo ? d.lv[m - 8] | 0 : 0; },
  bamHuyet(j) {
    const d = this.d, m = this.chon, H = this.huyetCua(m), lv = this.lvCua(m), x = H[j];
    this.xemHuyet = j;
    if (m < 8) { this.ve(); return this.A.P.hud.msg(`${TEN[m]} — ${x ? x.ten : ""}: xung huyệt mạch gốc ở bảng Nhân vật (F3) > Kinh mạch.`); }
    if (!d.mo) {
      this.hoi = { tde: "Mở kinh mạch", b: { viec: "moKm" }, ok: d.gocDay,
        txt: `Mở 4 kinh mạch mới: Thủ Tam Âm, Thủ Tam Dương, Túc Tam Âm, Túc Tam Dương.<br><br>Điều kiện: cả 8 kinh mạch gốc đạt ${d.day} tầng.<br>Hiện tại: <span style="color:${d.gocDay ? "#7ee07e" : "#ff8a6b"}">${d.goc.join(" / ")}</span>` };
      return this.ve();
    }
    if (j !== lv || !x) return this.ve();
    const du = d.hn >= x.hn && d.dmd >= x.dmd;
    this.hoi = { tde: "Xung huyệt", b: { viec: "xung", n: m - 8 }, ok: du,
      txt: `<span style="color:rgb(255,217,78)">${esc(TEN[m])} — huyệt ${j + 1}: ${esc(x.ten)}</span><br>${esc(x.desc)}<br><br>Tiêu hao: <span style="color:${d.hn >= x.hn ? "#7ee07e" : "#ff8a6b"}">${so(x.hn)} Huyền Nguyên</span> + <span style="color:${d.dmd >= x.dmd ? "#7ee07e" : "#ff8a6b"}">${so(x.dmd)} Định Mạch Đan</span><br>Đang có: ${so(d.hn)} / ${so(d.dmd)}<br><br>Xung huyệt không bao giờ thất bại.` };
    this.ve();
  },
  hoiKd(i) {
    const d = this.d, g = d.kdGoi[i]; if (!g) return;
    const can = d.mo ? [[g.hn, d.hn, "Huyền Nguyên"], [g.dmd, d.dmd, "Định Mạch Đan"]] : [[g.cn, d.cn, "Chân Nguyên"], [g.hmd, d.hmd, "Hộ Mạch Đơn"]];
    const du = d.gocDay && can.every(([a, b]) => b >= a);
    this.hoi = { tde: "Khí Doanh Đan Điền", b: { viec: "kdMua", n: i }, ok: du,
      txt: `Khí Doanh Đan Điền thêm <span style="color:rgb(255,217,78)">${g.ngay} ngày</span>.<br><br>Tiêu hao: ${can.map(([a, b, t]) => `<span style="color:${b >= a ? "#7ee07e" : "#ff8a6b"}">${so(a)} ${t}</span>`).join(" + ")}<br>Đang có: ${can.map(([, b]) => so(b)).join(" / ")}${d.gocDay ? "" : `<br><br><span style="color:#ff8a6b">Cần cả 8 kinh mạch gốc đạt ${d.day} tầng.</span>`}` };
    this.ve();
  },
  ve() {
    const d = this.d, X = XoyoUi; if (!d || !this.w) return;
    let h = X.im("\\spr\\ui4\\主界面\\角色信息资源\\角色信息底板.spr", 0, 0) + X.t(91, 7, 120, 17, "Kinh Mạch", { cls: "c", c: "#fff", f: 14, lh: 17 }) + X.btn(DONG, 274, 3, "", "close");
    ["Kinh mạch", "Thuộc tính", "Hỗ đổi"].forEach((t, i) => { h += X.btn(TAB, 10 + 66 * i, 29, t, "the", i, { sel: this.the === i, f: 11, st: `color:${this.the === i ? "rgb(225,213,43)" : "rgb(169,211,190)"}` }); });
    h += `<div class="a" style="left:4px;top:49px;width:294px;height:394px">` + X.im("\\spr\\ui4\\主界面\\经脉系统\\经脉底.spr", 0, 0) + [this.pMach, this.pTt, this.pDoi][this.the].call(this, d) + `</div>`;
    if (this.hoi) {
      const q = this.hoi;
      h += `<div class="a" style="left:0;top:0;width:302px;height:449px;background:rgba(0,0,0,.35)"></div><div class="a" style="left:0;top:90px;width:302px;height:268px">`
        + X.im("\\spr\\ui4\\主界面\\经脉系统\\经脉描述.spr", 0, 0) + X.t(80, 7, 140, 18, q.tde, { cls: "c", c: "#fff", f: 15, lh: 18 }) + X.btn(DONG, 270, 4, "", "huy")
        + X.t(20, 46, 262, 175, q.txt, { cls: "w c", c: "#fff", f: 13, lh: 18 })
        + X.btn(NUT, 55, 230, "Xác nhận", "ok", "", { off: !q.ok, st: "color:rgb(218,255,165)" }) + X.btn(NUT, 180, 230, "Hủy", "huy", "", { st: "color:rgb(218,255,165)" }) + `</div>`;
    }
    this.w.innerHTML = h;
  },
  pMach(d) {
    const X = XoyoUi;
    let h = X.btn(NUT, 5, 20, "Khí doanh", "kd", "", { sel: this.kd, f: 11, st: `color:${this.kd ? "rgb(225,213,43)" : "#fff"}`, tip: "Khí Doanh Đan Điền" });
    for (let m = 0; m < 12; m++) {
      const lv = this.lvCua(m), max = m < 8 ? 16 : 12, on = !this.kd && this.chon === m;
      h += X.btn(NUT, 5, 44 + 22 * m, TEN[m], "mach", m, { sel: on, f: TEN[m].length > 11 ? 9.5 : 10.5, tip: `${TEN[m]}: ${lv}/${max}${m >= 8 && !d.mo ? " (chưa mở)" : ""}`,
        st: `color:${on ? "rgb(225,213,43)" : lv >= max ? "rgb(124,255,125)" : m >= 8 && !d.mo ? "#9a9a9a" : "#fff"}` });
    }
    if (this.kd) return h + this.pKd(d);
    const m = this.chon, H = this.huyetCua(m), lv = this.lvCua(m), P = DIEM[m], max = m < 8 ? 16 : 12;
    H.slice(0, max).forEach((x, j) => {
      const p = P[this.viTri(m, j)]; if (!p) return;
      const xong = j < lv, ke = j === lv && (m < 8 || d.mo), sel = this.xemHuyet === j;
      h += `<div class="a pk${ke ? " nx" : ""}" data-act="huyet" data-n="${j}" title="${esc(`${j + 1}. ${x.ten} — ${x.desc}${xong ? " (đã thông)" : ""}`)}" style="left:${p[0] - 1}px;top:${p[1] - 1}px;width:12px;height:12px;${sel ? "outline:1px solid #ffd54a;" : ""}">${X.im(DOT, 0, 0, xong ? 1 : 0)}</div>`;
      h += p[2] ? X.t(p[0] + 13, p[1], 75, 12, esc(x.ten), { cls: "ht" + (xong ? "" : " toi") }) : X.t(Math.max(75, p[0] - 80), p[1], Math.min(78, p[0] - 2 - Math.max(75, p[0] - 80)), 12, esc(x.ten), { cls: "ht r" + (xong ? "" : " toi") });
    });
    const x = H[this.xemHuyet >= 0 ? this.xemHuyet : Math.min(lv, H.length - 1)];
    const dong1 = `<span style="color:rgb(255,217,78)">${TEN[m]}</span> ${lv}/${max}${m >= 8 && !d.mo ? ' <span style="color:#ff8a6b">(chưa mở — bấm huyệt để mở)</span>' : lv >= max ? ' <span style="color:#7ee07e">viên mãn</span>' : ""}`;
    const dong2 = x ? `${esc(x.ten)}: ${esc(x.desc)}` : "";
    const dong3 = m < 8 ? `Chân Nguyên ${so(d.cn)} · Hộ Mạch Đơn ${so(d.hmd)}` : `Huyền Nguyên ${so(d.hn)} · Định Mạch Đan ${so(d.dmd)}`;
    return h + X.t(8, 338, 280, 17, dong1, { c: "rgb(169,211,190)", f: 12.5, lh: 17 }) + X.t(8, 355, 280, 17, dong2, { c: "rgb(218,255,165)", f: 12, lh: 17 }) + X.t(8, 372, 280, 17, dong3, { c: "rgb(169,211,190)", f: 12, lh: 17 });
  },
  // 气盈丹田: 8 điểm quanh đan điền sáng theo 8 mạch gốc đầy; BreathBuffInfo (82,250); nút 1天/7天/30天 (220,247/271/295)
  pKd(d) {
    const X = XoyoUi, con = Math.max(0, d.kd - Date.now()), den = new Date(d.kd);
    let h = "";
    THO.forEach(([x, y], i) => { const du = (d.goc[i] | 0) >= d.day; h += `<div class="a${du ? " nx" : ""}" title="${TEN[i]} ${d.goc[i] | 0}/${d.day}" style="left:${x}px;top:${y}px;width:12px;height:12px">${X.im(DOT, 0, 0, du ? 1 : 0)}</div>`; });
    h += X.t(100, 128, 140, 16, "Đan Điền", { cls: "c", c: "rgb(255,217,78)", f: 12 });
    const hieu = `Hệ ${d.he}: sát thương lên hệ ${d.heKhac} +${d.tang}%, sát thương nhận từ hệ ${d.heKhac} −${d.tang === d.giam ? d.tang : d.giam}%.`;
    const tt = con > 0 ? `<span style="color:#7ee07e">Còn đến ${den.getHours()}:${String(den.getMinutes()).padStart(2, "0")} ${den.getDate()}/${den.getMonth() + 1}</span>` : '<span style="color:#ff8a6b">Chưa có hiệu quả</span>';
    h += X.t(78, 205, 140, 110, `Ngũ hành tương khắc chi lực<br>${hieu}<br>${tt}${d.gocDay ? "" : `<br><span style="color:#ff8a6b">Cần 8 mạch gốc đạt ${d.day} tầng</span>`}`, { cls: "w", c: "#fff", f: 11.5, lh: 15 });
    d.kdGoi.forEach((g, i) => { h += X.btn(NUT, 220, 247 + 24 * i, `${g.ngay} ngày`, "kdMua", i, { off: !d.gocDay || con > d.maxNgay * 864e5, f: 11, tip: d.mo ? `${so(g.hn)} Huyền Nguyên + ${so(g.dmd)} Định Mạch Đan` : `${so(g.cn)} Chân Nguyên + ${so(g.hmd)} Hộ Mạch Đơn` }); });
    h += X.t(8, 338, 280, 17, `Tối đa cộng dồn ${d.maxNgay} ngày · ${d.mo ? "tiêu Huyền Nguyên + Định Mạch Đan" : "tiêu Chân Nguyên + Hộ Mạch Đơn"}`, { c: "rgb(169,211,190)", f: 11.5, lh: 17 })
      + X.t(8, 355, 280, 17, d.mo ? `Huyền Nguyên ${so(d.hn)} · Định Mạch Đan ${so(d.dmd)}` : `Chân Nguyên ${so(d.cn)} · Hộ Mạch Đơn ${so(d.hmd)}`, { c: "rgb(218,255,165)", f: 12, lh: 17 });
    return h;
  },
  pTt(d) {
    const X = XoyoUi, L = [];
    L.push(['<span style="color:rgb(255,217,78)">Kinh mạch mở rộng</span>' + (d.mo ? ` (${d.lv.reduce((a, b) => a + b, 0)}/48 huyệt)` : " — chưa mở")]);
    if (d.bang.length) d.bang.forEach((s) => L.push([esc(s)])); else L.push(['<span style="color:#9a9a9a">Chưa có thuộc tính.</span>']);
    L.push([""], ['<span style="color:rgb(255,217,78)">Kỹ năng tiến giai môn phái</span>' + ` cấp ${d.L}${d.fac ? "" : " (chưa vào môn phái)"}`]);
    d.tg.forEach((s) => L.push([esc(s)]));
    L.push([""], ['<span style="color:rgb(255,217,78)">Khí Doanh Đan Điền</span>'], [d.kd > Date.now() ? `Lên hệ ${d.heKhac} +${d.tang}%, nhận từ hệ ${d.heKhac} −${d.giam}%` : '<span style="color:#9a9a9a">Chưa có</span>']);
    L.push([""], ['<span style="color:rgb(255,217,78)">8 kinh mạch gốc</span>'], [d.goc.map((v, i) => `${TEN[i]} ${v}`).join(" · ")]);
    return `<div class="a" style="left:6px;top:6px;width:282px;height:382px;background:rgba(0,0,0,.55)"></div>` + `<div class="sc" style="left:12px;top:12px;width:272px;height:370px"><div style="position:relative;white-space:normal;font-size:12.5px;line-height:19px;color:rgb(218,255,165);text-shadow:1px 1px 0 #000">${L.map((r) => `<div>${r[0] || "&nbsp;"}</div>`).join("")}</div></div>`;
  },
  pDoi(d) {
    const X = XoyoUi;
    let h = `<div class="a" style="left:6px;top:6px;width:282px;height:382px;background:rgba(0,0,0,.55)"></div>`
      + X.t(14, 14, 266, 60, `Chân–Huyền hỗ đổi<br>${d.doiCn} Chân Nguyên = 1 Huyền Nguyên<br>${d.doiHmd} Hộ Mạch Đơn = 1 Định Mạch Đan`, { cls: "w c", c: "rgb(255,217,78)", f: 12.5, lh: 19 })
      + X.t(14, 78, 266, 36, `Có ${so(d.cn)} Chân Nguyên · ${so(d.hmd)} Hộ Mạch Đơn<br>Có ${so(d.hn)} Huyền Nguyên · ${so(d.dmd)} Định Mạch Đan`, { cls: "w c", c: "rgb(218,255,165)", f: 12, lh: 18 });
    if (!d.mo) return h + X.t(14, 130, 266, 40, "Mở kinh mạch mở rộng (bấm huyệt của một trong 4 mạch mới) rồi mới hỗ đổi được.", { cls: "w c", c: "#ff8a6b", f: 12, lh: 18 });
    let y = 126;
    h += X.t(14, y, 266, 16, "Chân Nguyên → Huyền Nguyên", { cls: "c", c: "#fff" }); y += 20;
    [1, 10, 100, 1000].forEach((q, i) => { h += X.btn(NUT, 10 + 70 * i, y, `${q} HN`, "doiCn", q, { off: d.cn < q * d.doiCn || (d.hnNgayMax > 0 && d.hnNgay + q > d.hnNgayMax), f: 11, tip: `${so(q * d.doiCn)} Chân Nguyên` }); });
    y += 34; h += X.t(14, y, 266, 16, "Hộ Mạch Đơn → Định Mạch Đan", { cls: "c", c: "#fff" }); y += 20;
    [1, 10, 100].forEach((q, i) => { h += X.btn(NUT, 45 + 70 * i, y, `${q} ĐMĐ`, "doiHmd", q, { off: d.hmd < q * d.doiHmd, f: 11, tip: `${so(q * d.doiHmd)} Hộ Mạch Đơn` }); });
    if (d.hnNgayMax > 0) h += X.t(14, y + 34, 266, 16, `Hôm nay đã đổi ${so(d.hnNgay)}/${so(d.hnNgayMax)} Huyền Nguyên`, { cls: "c", c: "#c9b98f" });
    return h;
  },
};
