// Trang Bị Dung Luyện (Nung luyện Văn Cương / Văn Tinh) — khung XOYO smelt_2026 (anh Khoai 14/12)
// Nguồn bố cục: Ui/ui3_1024/smelt_2026/base_manage.ini (580×460), smelt_on.ini, smelt_off.ini.
// Máy chủ: may-chu/nung-luyen.js { hd: "nl", ui: 1 }.
import { Net } from "./net.js";
import { ItemDB } from "./itemdb.js";
import { XoyoUi as X, esc } from "./xoyoui.js";

const so = (n) => Math.round(+n || 0).toLocaleString("vi-VN");

const NEN = "\\spr\\ui4\\主界面\\新熔炼界面\\熔炼底版.spr";
const DONG = "\\spr\\ui4\\common\\关闭.spr";
const TAB = "\\spr\\ui4\\common\\分页.spr";
const NUT2 = "\\spr\\ui4\\common\\大按钮二字.spr";
const NUT4_NHO = "\\spr\\ui4\\common\\小按钮四字.spr";
const NEN_TB = "\\spr\\ui4\\主界面\\新熔炼界面\\熔炼底框.spr";
const NEN_TB_GO = "\\spr\\ui4\\主界面\\新熔炼界面\\提炼底框.spr";
const TDE_TB = "\\spr\\ui4\\主界面\\新熔炼界面\\放入装备文字底.spr";
const KHUNG_DA = "\\spr\\ui4\\主界面\\新熔炼界面\\已熔炼列表底框.spr";
const DONG_DA = "\\spr\\ui4\\主界面\\新熔炼界面\\已熔炼纹钢底.spr";
const KHUNG_VC = "\\spr\\ui4\\主界面\\新熔炼界面\\纹钢列表框.spr";
const DONG_VC = "\\spr\\ui4\\主界面\\新熔炼界面\\可用纹钢底.spr";
const KHUNG_NL = "\\spr\\ui4\\主界面\\新熔炼界面\\熔炼材料底.spr";
const KHUNG_NL_GO = "\\spr\\ui4\\主界面\\新熔炼界面\\提炼材料底.spr";
const O_NL = "\\spr\\ui4\\主界面\\秘籍战技\\道具框.spr";
const BAC_ICO = "\\spr\\item\\questkey\\obj_item_cards.spr";
const CHON_O = "\\spr\\ui4\\主界面\\坐骑界面\\勾选框_0.spr";
const HOI_ICO = "\\spr\\ui4\\主界面\\侠峰论剑\\活动介绍按钮.spr";

export const NungLuyen = {
  A: null, el: null, w: null, d: null, the: 0, chonU: "", chonVc: 0, chonGoU: "", pickTb: false, hoi: null, nhHe: 0, nhCh: 0,
  _dom() {
    if (this.el) return;
    this.el = X.khung("nl-modal", 580, 460, 952);
    this.w = this.el.firstChild;
    this.el.addEventListener("change", (e) => {
      if (e.target.classList.contains("nl-nh-he")) this.nhHe = e.target.value | 0;
      else if (e.target.classList.contains("nl-nh-ch")) this.nhCh = e.target.value | 0;
    });
    this.el.addEventListener("click", (e) => {
      if (e.target === this.el) return this.dong();
      const b = e.target.closest("[data-act]");
      if (!b || !b.dataset.act) return;
      const a = b.dataset.act, n = b.dataset.n;
      if (a === "close") return this.hoi ? (this.hoi = null, this.ve()) : this.dong();
      if (a === "the") { this.the = +n; this.pickTb = false; this.hoi = null; return this.ve(); }
      if (a === "toggleTb") { this.pickTb = !this.pickTb; return this.ve(); }
      if (a === "chonTb") {
        if (this.the === 1) this.chonGoU = n; else { this.chonU = n; this.chonVc = 0; }
        this.pickTb = false; return this.ve();
      }
      if (a === "chonVc") { this.chonVc = this.chonVc === +n ? 0 : +n; return this.ve(); }
      if (a === "huy") { this.hoi = null; return this.ve(); }
      if (a === "ok") { const q = this.hoi; this.hoi = null; if (q) return this.goi(q.b); return; }
      if (a === "dung") return this.goi({ viec: "dung", n: `${this.chonU}:${this.chonVc}` });
      if (a === "go") return this.hoiGo();
      if (a === "nangVc") return this.goi({ viec: "nangVc", n: +n });
      if (a === "vtLen") return this.goi({ viec: "vtLen", n });
      if (a === "vtHa") return this.goi({ viec: "vtHa", n: `${n}:1` });
      if (a === "moQuang") return this.goi({ viec: "moQuang" });
      if (a === "doiVtNh") return this.goi({ viec: "doiVtNh", n: `${this.nhHe | 0}:${this.nhCh | 0}` });
      if (a === "nop") return this.goi({ viec: "nop" });
      if (a === "mua") return this.goi({ viec: "mua", n: `${n}:1` });
      if (a === "muaVc") return this.goi({ viec: "muaVc", n: `${n}:1` });
      if (a === "gt") {
        this.hoi = {
          tde: "Giới thiệu Dung Luyện",
          b: null,
          txt: "Dung luyện: gắn Văn Cương lên Hoàng Kim môn phái, Bạch Kim, Phong Vân, Tinh Thần, Ngũ Hành ấn (100 vạn/lần, tối đa theo sức chứa và phẩm chất món, không trùng thuộc tính).<br><br>Thí luyện: tốn 1 Huyền Hỏa Than + 100 vạn, gỡ và thu hồi toàn bộ Văn Cương.",
        };
        return this.ve();
      }
    });
  },
  dong() { this.hoi = null; this.pickTb = false; if (this.el) this.el.classList.remove("on"); },
  async mo(A, d) {
    this.A = A;
    await X.tai().catch(() => null);
    this._dom();
    if (d) this.d = d;
    this.hoi = null;
    this.pickTb = false;
    this.el.classList.add("on");
    this.el._co();
    this.ve();
  },
  async goi(b) {
    const A = this.A, h = A && A.hero();
    if (!h) return;
    try {
      const j = await Net.viemDe(h.slot | 0, { hd: "nl", ui: 1, ...b });
      A.applyServer(j);
      for (const t of j.tin || []) A.P.hud.msg(String(t));
      if (j.msg) A.P.hud.msg(String(j.msg));
      if (j.nl) this.d = j.nl;
      this.ve();
    } catch (e) {
      if (e.ma !== "het-phien") A.P.hud.msg(e.message);
    }
  },
  hoiGo() {
    const it = (this.d.tb || []).find((x) => x.u === this.chonGoU && x.ds.length);
    if (!it) return;
    this.hoi = {
      tde: "Xác nhận Thí Luyện",
      b: { viec: "go", n: it.u },
      txt: `Gỡ toàn bộ <b style="color:#ffd54a">${it.ds.length} Văn Cương</b> khỏi ${esc(it.ten)}?<br><br>Tiêu hao: 1 Huyền Hỏa Than + ${so(this.d.tienGo)} lượng.<br>Văn Cương thu hồi vào túi.`,
    };
    this.ve();
  },
  loiVc(it, v) {
    if (!it || !v) return "Chưa chọn trang bị";
    if (!v.loai.includes(it.loai)) return "Khác loại trang bị";
    if (it.ds.length >= it.maxVc) return `Đã đủ ${it.maxVc} Văn Cương`;
    if (v.lv > it.maxCap) return `Vượt phẩm chất ≤ ${it.maxCap}`;
    if (it.ds.some((q) => q.attrK === v.attrK)) return "Đã có thuộc tính cùng loại";
    return null;
  },
  ve() {
    const d = this.d;
    if (!d || !this.w) return;
    const THE = ["Dung luyện", "Thí luyện", "Nâng · Mở", "Cửa hàng"];
    let h = X.im(NEN, 0, 0)
      + X.t(150, 7, 280, 18, "Trang Bị Dung Luyện", { cls: "c", c: "#fff", f: 14, lh: 18 })
      + X.btn(DONG, 553, 3, "", "close");
    THE.forEach((t, i) => {
      h += X.btn(TAB, 12 + 68 * i, 28, t, "the", i, {
        sel: this.the === i, f: 10, st: `white-space:nowrap;${this.the === i ? "color:#fff3b0" : "color:#c9b98f"}`,
      });
    });
    h += X.t(295, 31, 250, 16, `Bạc: <span style="color:#ffd54a">${so(d.gold)}</span> · Xu: <span style="color:#7ee07e">${so(d.xu)}</span>`, { cls: "r", f: 11 });
    h += `<div class="a" style="left:5px;top:48px;width:570px;height:407px">` + [this.pDung, this.pGo, this.pNang, this.pShop][this.the].call(this, d) + `</div>`;
    if (this.hoi) {
      const q = this.hoi;
      h += `<div class="a" style="left:0;top:0;width:580px;height:460px;background:rgba(0,0,0,.52)"></div>`
        + `<div class="a" style="left:140px;top:115px;width:300px;height:215px;background:#1b140c;border:1px solid #9d7a3c;box-shadow:0 8px 24px #000">`
        + X.t(12, 10, 276, 20, esc(q.tde), { cls: "c", c: "#ffd54a", f: 13.5, lh: 20 })
        + X.t(16, 40, 268, 125, q.txt, { cls: "w c", c: "#f3ead7", f: 12, lh: 17 })
        + (q.b ? X.btn(NUT2, 56, 174, "Xác nhận", "ok", "", { f: 12 }) + X.btn(NUT2, 170, 174, "Hủy", "huy", "", { f: 12 })
          : X.btn(NUT2, 113, 174, "Đóng", "huy", "", { f: 12 }))
        + `</div>`;
    }
    this.w.innerHTML = h;
  },
  veTbChon(ds, curU, topY, height) {
    let h = `<div class="a" style="left:4px;top:${topY}px;width:268px;height:${height}px;background:#17110a;border:1px solid #8a6a35;z-index:5">`
      + `<div class="sc" style="left:2px;top:2px;width:264px;height:${height - 4}px">`;
    ds.forEach((x, i) => {
      const on = x.u === curU, y = i * 32;
      h += `<div class="a pk" data-act="chonTb" data-n="${esc(x.u)}" style="left:0;top:${y}px;width:248px;height:30px;background:${on ? "rgba(255,213,74,.2)" : "#21190f"};border-bottom:1px solid #3a2e1c">`
        + X.icon(x.k, 3, 3, 24, ItemDB)
        + X.t(30, 2, 165, 14, `${x.mac ? "[Mặc] " : ""}${esc(x.ten)}`, { c: on ? "#ffd54a" : "#f3ead7", f: 11 })
        + X.t(30, 16, 165, 12, `${x.ds.length}/${x.maxVc} · Cấp ≤${x.maxCap}`, { c: "#a99a7c", f: 10 })
        + `</div>`;
    });
    if (!ds.length) h += X.t(6, 12, 240, 20, "Không có trang bị phù hợp.", { cls: "c", c: "#9a9a9a" });
    h += `<div style="height:${ds.length * 32}px"></div></div></div>`;
    return h;
  },
  // Tab 0: smelt_on.ini
  pDung(d) {
    const dsTb = d.tb || [];
    if (!dsTb.some((x) => x.u === this.chonU)) this.chonU = dsTb[0] ? dsTb[0].u : "";
    const it = dsTb.find((x) => x.u === this.chonU) || null;
    let h = X.im(NEN_TB, 0, 2) + X.im(TDE_TB, 2, 4)
      + X.t(2, 6, 272, 17, "Trang bị dung luyện", { cls: "c", c: "#fff", f: 12.5 });
    if (it) {
      h += X.icon(it.k, 112, 38, 0, ItemDB, { w: 52, h: 106 })
        + X.t(4, 147, 268, 16, `${it.mac ? "[Mặc] " : ""}${esc(it.ten)}`, { cls: "c", c: "#ffd54a", f: 11, st: "background:rgba(12,8,5,.75);border-radius:3px;text-overflow:ellipsis" })
        + X.t(4, 163, 268, 14, `Dung lượng: ${it.ds.length}/${it.maxVc} Văn Cương · Phẩm chất ≤ ${it.maxCap}`, { cls: "c", c: "#daffa5", f: 10.5 })
        + X.btn(NUT4_NHO, 104, 177, this.pickTb ? "Đóng DS" : `Đổi (${dsTb.length})`, "toggleTb", "", { f: 10.5, st: "white-space:nowrap" });
    } else {
      h += X.t(10, 60, 256, 50, "Chưa có trang bị dung luyện được<br>(Hoàng Kim môn phái, Bạch Kim, Phong Vân, Tinh Thần, Ngũ Hành ấn).", { cls: "w c", c: "#ff8a6b", f: 11.5, lh: 16 });
    }
    h += X.im(KHUNG_DA, 2, 198) + X.t(2, 204, 270, 18, "Văn Cương đã dung luyện", { cls: "c", c: "rgb(243,194,90)", f: 12.5 })
      + `<div class="sc" style="left:5px;top:224px;width:266px;height:172px">`;
    if (!it || !it.ds.length) {
      h += X.im(DONG_DA, 4, 2) + X.t(4, 14, 253, 16, "Chưa dung luyện", { cls: "c", c: "rgb(169,211,190)", f: 11.5 });
    } else {
      it.ds.forEach((v, i) => {
        const y = i * 44;
        h += `<div class="a" style="left:3px;top:${y}px;width:253px;height:42px">` + X.im(DONG_DA, 0, 0)
          + X.icon(v.k, 6, 9, 24, ItemDB)
          + X.t(34, 4, 214, 16, esc(v.ten), { c: "rgb(169,211,190)", f: 11 })
          + X.t(34, 22, 214, 16, esc(v.attr), { c: "#daffa5", f: 10.5 }) + `</div>`;
      });
    }
    h += `</div>`;
    if (this.pickTb) h += this.veTbChon(dsTb, this.chonU, 197, 196);

    // phải trên: Văn Cương hợp lệ
    const vcOk = (d.vc || []).filter((v) => !it || !this.loiVc(it, v));
    if (this.chonVc && !vcOk.some((v) => v.p === this.chonVc)) this.chonVc = 0;
    h += X.im(KHUNG_VC, 276, 1) + X.btn(HOI_ICO, 550, 3, "", "gt")
      + X.t(280, 9, 268, 18, `Văn Cương hợp lệ trong túi (${vcOk.length})`, { cls: "c", c: "rgb(243,194,90)", f: 12 })
      + `<div class="sc" style="left:278px;top:28px;width:288px;height:245px">`;
    if (!vcOk.length) {
      h += X.t(12, 30, 260, 40, "Không có Văn Cương hợp lệ trong túi.", { cls: "w c", c: "#a99a7c", f: 11.5, lh: 16 });
    } else {
      vcOk.forEach((v, i) => {
        const y = i * 44, on = this.chonVc === v.p;
        h += `<div class="a pk" data-act="chonVc" data-n="${v.p}" style="left:2px;top:${y}px;width:273px;height:42px">`
          + X.im(DONG_VC, 0, 0) + X.icon(v.k, 6, 9, 24, ItemDB)
          + X.t(34, 4, 212, 16, `${esc(v.ten)} ×${v.n}`, { c: on ? "#ffd54a" : "rgb(255,255,197)", f: 11 })
          + X.t(34, 22, 212, 16, esc(v.attr), { c: "#daffa5", f: 10.5 })
          + X.im(CHON_O, 250, 12, on ? 1 : 0) + `</div>`;
      });
    }
    h += `<div style="height:${vcOk.length * 44}px"></div></div>`;

    // phải dưới: bạc + nút dung luyện
    const duTien = d.gold >= d.tienDung, coChon = !!it && this.chonVc > 0;
    h += X.im(KHUNG_NL, 276, 279) + X.t(278, 286, 288, 18, "Tiêu hao", { cls: "c", c: "rgb(243,194,90)", f: 12.5 })
      + X.im(O_NL, 405, 306) + X.im(BAC_ICO, 410, 311)
      + X.t(286, 344, 272, 16, `<span style="color:${duTien ? "#7ee07e" : "#ff6b6b"}">${so(d.gold)}</span> / ${so(d.tienDung)} lượng`, { cls: "c", f: 11.5 })
      + X.btn(NUT2, 385, 370, "Dung luyện", "dung", "", { off: !duTien || !coChon, f: 11 });
    return h;
  },
  // Tab 1: smelt_off.ini
  pGo(d) {
    const dsGo = (d.tb || []).filter((x) => x.ds.length > 0);
    if (!dsGo.some((x) => x.u === this.chonGoU)) this.chonGoU = dsGo[0] ? dsGo[0].u : "";
    const it = dsGo.find((x) => x.u === this.chonGoU) || null;
    let h = X.im(NEN_TB_GO, 0, 2) + X.im(TDE_TB, 2, 4)
      + X.t(2, 6, 272, 17, "Trang bị cần thí luyện", { cls: "c", c: "#fff", f: 12.5 });
    if (it) {
      h += X.icon(it.k, 112, 38, 0, ItemDB, { w: 52, h: 106 })
        + X.t(4, 150, 268, 16, `${it.mac ? "[Mặc] " : ""}${esc(it.ten)}`, { cls: "c", c: "#ffd54a", f: 11, st: "background:rgba(12,8,5,.75);border-radius:3px;text-overflow:ellipsis" })
        + X.t(4, 167, 268, 16, `Đang có ${it.ds.length} Văn Cương`, { cls: "c", c: "#daffa5", f: 10.5 })
        + X.btn(NUT4_NHO, 104, 185, this.pickTb ? "Đóng DS" : `Đổi (${dsGo.length})`, "toggleTb", "", { f: 10.5, st: "white-space:nowrap" })
        + X.t(14, 210, 248, 54, "Thí luyện gỡ toàn bộ Văn Cương trên trang bị và trả lại vào túi.", { cls: "w c", c: "#ffaaaa", f: 11.5, lh: 16 });
    } else {
      h += X.t(12, 95, 252, 40, "Không có trang bị nào đã dung luyện.", { cls: "w c", c: "#a99a7c", f: 12, lh: 18 });
    }
    if (this.pickTb) h += this.veTbChon(dsGo, this.chonGoU, 206, 170);

    h += X.im(KHUNG_VC, 276, 1) + X.t(280, 9, 284, 18, "Văn Cương thu hồi", { cls: "c", c: "rgb(243,194,90)", f: 12.5 })
      + `<div class="sc" style="left:278px;top:28px;width:288px;height:245px">`;
    if (it && it.ds.length) {
      it.ds.forEach((v, i) => {
        h += `<div class="a" style="left:2px;top:${i * 44}px;width:273px;height:42px">`
          + X.im(DONG_VC, 0, 0) + X.icon(v.k, 6, 9, 24, ItemDB)
          + X.t(34, 4, 232, 16, esc(v.ten), { c: "rgb(255,255,197)", f: 11 })
          + X.t(34, 22, 232, 16, esc(v.attr), { c: "#daffa5", f: 10.5 }) + `</div>`;
      });
    } else {
      h += X.im(DONG_VC, 2, 2) + X.t(2, 14, 273, 16, "Chưa chọn trang bị", { cls: "c", c: "rgb(169,211,190)", f: 11.5 });
    }
    h += `</div>`;

    const thanCo = d.quang ? d.quang.than : 0, duGo = !!it && thanCo >= 1 && d.gold >= d.tienGo;
    h += X.im(KHUNG_NL_GO, 0, 279) + X.t(0, 286, 570, 18, "Tiêu hao", { cls: "c", c: "rgb(243,194,90)", f: 12.5 })
      + X.im(O_NL, 160, 306) + X.icon("ace:ms:3507", 165, 311, 24, ItemDB)
      + X.t(90, 344, 174, 16, `Huyền Hỏa Than: <span style="color:${thanCo >= 1 ? "#7ee07e" : "#ff6b6b"}">${thanCo}/1</span>`, { cls: "c", f: 11 })
      + X.im(O_NL, 376, 306) + X.im(BAC_ICO, 381, 311)
      + X.t(300, 344, 186, 16, `Bạc: <span style="color:${d.gold >= d.tienGo ? "#7ee07e" : "#ff6b6b"}">${so(d.gold)}</span>/${so(d.tienGo)}`, { cls: "c", f: 11 })
      + X.btn(NUT2, 248, 370, "Thí luyện", "go", "", { off: !duGo, f: 11 });
    return h;
  },
  // Tab 2: Nâng Văn Cương / Văn Tinh + Mở Khoáng + Nộp trang bị
  pNang(d) {
    let h = `<div class="a" style="left:2px;top:2px;width:280px;height:274px;background:rgba(16,12,8,.78);border:1px solid #594424">`
      + X.t(8, 6, 264, 18, "Nâng cấp Văn Cương (+ Văn Tinh)", { cls: "c", c: "#ffd54a", f: 12 })
      + `<div class="sc" style="left:4px;top:28px;width:272px;height:240px">`;
    const vcLen = (d.vc || []).filter((v) => v.canLen);
    vcLen.forEach((v, i) => {
      const y = i * 44;
      h += `<div class="a" style="left:0;top:${y}px;width:256px;height:40px;background:#20180e;border:1px solid #4a3a22">`
        + X.icon(v.k, 4, 8, 24, ItemDB)
        + X.t(32, 3, 152, 15, `${esc(v.ten)} ×${v.n}`, { c: "#ffd54a", f: 10.5 })
        + X.t(32, 19, 152, 15, `Văn Tinh: <span style="color:${v.vtCo >= 1 ? "#7ee07e" : "#ff6b6b"}">${v.vtCo}/1</span> → ${esc(v.nextTen)}`, { c: "#c9b98f", f: 10 })
        + X.btn(NUT4_NHO, 186, 10, "Nâng", "nangVc", v.p, { off: v.vtCo < 1, f: 11 }) + `</div>`;
    });
    if (!vcLen.length) h += X.t(8, 20, 250, 36, "Chưa có Văn Cương dưới cấp 10.", { cls: "w c", c: "#9a9a9a", f: 11.5 });
    h += `<div style="height:${vcLen.length * 44}px"></div></div></div>`;

    h += `<div class="a" style="left:288px;top:2px;width:280px;height:274px;background:rgba(16,12,8,.78);border:1px solid #594424">`
      + X.t(8, 6, 264, 18, `Văn Tinh (${so(d.tienVt)}đ/lần)`, { cls: "c", c: "#ffd54a", f: 12 })
      + `<div class="sc" style="left:4px;top:28px;width:272px;height:240px">`;
    (d.vt || []).forEach((v, i) => {
      const y = i * 44;
      h += `<div class="a" style="left:0;top:${y}px;width:256px;height:40px;background:#20180e;border:1px solid #4a3a22">`
        + X.icon(v.k, 4, 8, 24, ItemDB)
        + X.t(32, 3, 118, 15, `${esc(v.ten)} ×${v.n}`, { c: "#f3ead7", f: 10.5 })
        + X.t(32, 19, 118, 15, `Cấp ${v.lv}`, { c: "#a99a7c", f: 10 })
        + (v.lenP ? X.btn(NUT4_NHO, 150, 2, "Nâng 2→1", "vtLen", v.p, { off: v.n < 2 || d.gold < d.tienVt, f: 9.5 }) : "")
        + (v.haP ? X.btn(NUT4_NHO, 150, 20, "Tách 1→2", "vtHa", v.p, { off: v.n < 1 || d.gold < d.tienVt, f: 9.5 }) : "")
        + `</div>`;
    });
    if (!(d.vt || []).length) h += X.t(8, 20, 250, 36, "Chưa có Văn Tinh.", { cls: "w c", c: "#9a9a9a", f: 11.5 });
    h += `<div style="height:${(d.vt || []).length * 44}px"></div></div></div>`;

    const q = d.quang || {}, coMo = (q.tt + Math.min(q.tinh, q.than) + Math.floor(q.manhTt / 10) + Math.floor(q.manhTinh / 10) + q.kncTt + q.kncTinh) > 0;
    const coNh = q.tinh >= 1 && q.than >= 1, HE = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"];
    const coTb = (d.tb || []).some((x) => x.ds.length > 0);
    h += `<div class="a" style="left:2px;top:280px;width:566px;height:34px;background:rgba(16,12,8,.82);border:1px solid #594424;display:flex;align-items:center;gap:6px;padding:0 8px;box-sizing:border-box">`
      + `<span style="color:#ffd54a;font-size:11px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Đổi VT Ngũ Hành (1 Tinh Khoáng + 1 Huyền Than → cấp 1–4):</span>`
      + `<select class="nl-nh-ch" style="background:#1c160e;color:#f3ead7;border:1px solid #594424;font-size:11px;height:22px"><option value="0"${this.nhCh === 0 ? " selected" : ""}>Ngũ Hành</option><option value="1"${this.nhCh === 1 ? " selected" : ""}>Nghịch NH</option></select>`
      + `<select class="nl-nh-he" style="background:#1c160e;color:#f3ead7;border:1px solid #594424;font-size:11px;height:22px">${HE.map((n, i) => `<option value="${i}"${this.nhHe === i ? " selected" : ""}>${n}</option>`).join("")}</select>`
      + `</div>`
      + X.btn(NUT4_NHO, 496, 286, "Đổi VT", "doiVtNh", "", { off: !coNh, f: 10.5 });
    h += `<div class="a" style="left:2px;top:318px;width:566px;height:84px;background:rgba(16,12,8,.82);border:1px solid #594424">`
      + X.t(10, 8, 360, 34, `Tinh Thiết Khoáng: <b style="color:#ffd54a">${q.tt}</b> · Tinh Tinh Khoáng: <b style="color:#ffd54a">${q.tinh}</b> · Huyền Hỏa Than: <b style="color:#7ee07e">${q.than}</b><br>Mảnh: ${q.manhTt}/${q.manhTinh} · Khoáng chưa thuần: ${q.kncTt}/${q.kncTinh}`, { cls: "w", c: "#e8d9b0", f: 11, lh: 16 })
      + X.btn(NUT2, 480, 10, "Mở Khoáng", "moQuang", "", { off: !coMo, f: 11 })
      + X.t(10, 50, 360, 20, d.daNop ? '<span style="color:#7ee07e">Đã nhận thưởng nộp trang bị dung luyện lần đầu.</span>' : `Nộp trang bị đã dung luyện (lần đầu): +${so(d.knNop)} kinh nghiệm`, { c: "#c9b98f", f: 11.5 })
      + X.btn(NUT2, 480, 48, d.daNop ? "Đã nộp" : "Nộp đồ", "nop", "", { off: d.daNop || !coTb, f: 11 })
      + `</div>`;
    return h;
  },
  // Tab 3: Cửa hàng nguyên liệu
  pShop(d) {
    let h = `<div class="a" style="left:2px;top:2px;width:240px;height:400px;background:rgba(16,12,8,.78);border:1px solid #594424">`
      + X.t(8, 6, 224, 18, "Khoáng & Than", { cls: "c", c: "#ffd54a", f: 12 })
      + `<div class="sc" style="left:4px;top:28px;width:232px;height:366px">`;
    (d.shopHang || []).forEach((s, i) => {
      h += `<div class="a" style="left:0;top:${i * 38}px;width:216px;height:34px;background:#20180e;border:1px solid #4a3a22">`
        + X.icon(s.k, 4, 5, 24, ItemDB)
        + X.t(32, 3, 114, 15, esc(s.ten), { c: "#f3ead7", f: 10.5 })
        + X.t(32, 18, 114, 14, `${s.xu} Xu`, { c: "#7ee07e", f: 10.5 })
        + X.btn(NUT4_NHO, 146, 7, "Mua", "mua", s.i, { off: d.xu < s.xu, f: 11 }) + `</div>`;
    });
    h += `</div></div>`;

    h += `<div class="a" style="left:248px;top:2px;width:320px;height:400px;background:rgba(16,12,8,.78);border:1px solid #594424">`
      + X.t(8, 6, 304, 18, "Văn Cương cấp 1 (Mặc Thạch Lão Nhân)", { cls: "c", c: "#ffd54a", f: 12 })
      + `<div class="sc" style="left:4px;top:28px;width:312px;height:366px">`;
    (d.shopVc1 || []).forEach((s, i) => {
      const y = i * 40;
      h += `<div class="a" style="left:0;top:${y}px;width:296px;height:36px;background:#20180e;border:1px solid #4a3a22">`
        + X.icon(s.k, 4, 6, 24, ItemDB)
        + X.t(32, 3, 190, 15, `${esc(s.ten)} (${s.xu} Xu)`, { c: "#ffd54a", f: 10.5 })
        + X.t(32, 19, 190, 14, esc(s.attr), { c: "#daffa5", f: 10 })
        + X.btn(NUT4_NHO, 224, 8, "Mua", "muaVc", s.p, { off: d.xu < s.xu, f: 11 }) + `</div>`;
    });
    h += `<div style="height:${(d.shopVc1 || []).length * 40}px"></div></div></div>`;
    return h;
  },
};
