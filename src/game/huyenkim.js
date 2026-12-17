// Huyền Kim · Bạch Kim — khung XOYO fantasygoldequip_2026 (anh Khoai 14/12)
// Nguồn bố cục: Ui/ui3_1024/fantasygoldequip_2026/{base_manage,ge_build,ge_upgrade,ge_split,ge_select_gold}.ini.
// Máy chủ: may-chu/huyen-bach-kim.js { hd: "hbk", ui: 1 }.
import { Net } from "./net.js";
import { ItemDB } from "./itemdb.js";
import { XoyoUi as X, esc } from "./xoyoui.js";

const so = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
const kHk = (c) => (+c === 1 ? "ace:ms:3151" : "p5:hk:" + c);
const kCt = (c) => (+c === 1 ? "ace:ms:3152" : "p5:ct:" + c);

const NEN = "\\spr\\ui4\\主界面\\玄金装备\\玄金装备底版.spr";
const DONG = "\\spr\\ui4\\common\\关闭.spr";
const TAB = "\\spr\\ui4\\common\\分页.spr";
const NUT2 = "\\spr\\ui4\\common\\大按钮二字.spr";
const NUT4_NHO = "\\spr\\ui4\\common\\小按钮四字.spr";
const NEN_TT = "\\spr\\ui4\\主界面\\玄金装备\\属性底版.spr";
const TDE_TT = "\\spr\\ui4\\主界面\\玄金装备\\属性标题栏.spr";
const TEN_TB = "\\spr\\ui4\\主界面\\玄金装备\\装备名称栏.spr";
const DONG_TRUOC = "\\spr\\ui4\\主界面\\玄金装备\\强化前属性栏.spr";
const DONG_SAU = "\\spr\\ui4\\主界面\\玄金装备\\强化后属性栏.spr";
const MUI_TEN = "\\spr\\ui4\\主界面\\披风\\披风聚星\\箭头.spr";
const NEN_TB_NGAN = "\\spr\\ui4\\主界面\\玄金装备\\打造区底框-短.spr";
const NEN_TB_DAI = "\\spr\\ui4\\主界面\\玄金装备\\打造区底框-长.spr";
const O_TB = "\\spr\\ui4\\主界面\\玄金装备\\打造底图-长.spr";
const NEN_NL_NGAN = "\\spr\\ui4\\主界面\\玄金装备\\消耗材料底框-短.spr";
const NEN_NL_DAI = "\\spr\\ui4\\主界面\\玄金装备\\消耗材料底框-长.spr";
const DS_HK_NEN = "\\spr\\ui4\\主界面\\玄金装备\\玄金列表底框.spr";
const DONG_HK = "\\spr\\ui4\\主界面\\玄金装备\\玄金底.spr";
const O_SLOT = "\\spr\\ui4\\主界面\\修行\\奖励格.spr";
const NUT_TRU = "\\spr\\ui4\\主界面\\新商店\\减号按钮.spr";
const NUT_CONG = "\\spr\\ui4\\主界面\\新商店\\加号按钮.spr";
const O_SO = "\\spr\\ui4\\主界面\\玄金装备\\数字框.spr";
const O_NL = "\\spr\\ui4\\主界面\\秘籍战技\\道具框.spr";
const BAC_ICO = "\\spr\\item\\questkey\\obj_item_cards.spr";

export const HuyenKim = {
  A: null, el: null, w: null, d: null, the: 0,
  uHkChe: "", uHkNang: "", uHkThao: "", uBk: "",
  chonHk: [], chonBt: [], pickMode: null, hoi: null,
  _dom() {
    if (this.el) return;
    this.el = X.khung("hbk-modal", 798, 443, 952);
    this.w = this.el.firstChild;
    this.el.addEventListener("click", (e) => {
      if (e.target === this.el) return this.dong();
      const b = e.target.closest("[data-act]");
      if (!b || !b.dataset.act) return;
      const a = b.dataset.act, n = b.dataset.n;
      if (a === "close") return this.hoi ? (this.hoi = null, this.ve()) : this.dong();
      if (a === "the") { this.the = +n; this.pickMode = null; this.hoi = null; return this.ve(); }
      if (a === "togglePick") { this.pickMode = this.pickMode === n ? null : n; return this.ve(); }
      if (a === "chonTb") {
        if (this.pickMode === "hkChe") this.uHkChe = n;
        else if (this.pickMode === "hkNang") { this.uHkNang = n; this.chonHk = []; }
        else if (this.pickMode === "hkThao") this.uHkThao = n;
        else if (this.pickMode === "bk") { this.uBk = n; this.chonBt = []; }
        this.pickMode = null; return this.ve();
      }
      if (a === "hkAdd") return this.addHk(+n);
      if (a === "hkSub") return this.subHk(+n);
      if (a === "btAdd") return this.addBt(n);
      if (a === "btSub") return this.subBt(n);
      if (a === "huy") { this.hoi = null; return this.ve(); }
      if (a === "ok") { const q = this.hoi; this.hoi = null; if (q) return this.goi(q.b); return; }
      if (a === "hkLen") return this.goi({ viec: "hkLen", n: this.uHkChe });
      if (a === "hkNang") return this.hoiHkNang();
      if (a === "hkThao") return this.hoiHkThao();
      if (a === "bkLen") return this.goi({ viec: "bkLen", n: this.uBk });
      if (a === "bkNang") return this.hoiBkNang();
      if (a === "ghep") return this.goi({ viec: "ghep", n });
      if (a === "cat") return this.goi({ viec: "cat" });
      if (a === "mua") return this.goi({ viec: "mua", n: `${n}:1` });
    });
  },
  dong() { this.hoi = null; this.pickMode = null; if (this.el) this.el.classList.remove("on"); },
  async mo(A, d) {
    this.A = A;
    await X.tai().catch(() => null);
    this._dom();
    if (d) this.d = d;
    this.hoi = null;
    this.pickMode = null;
    this.chonHk = [];
    this.chonBt = [];
    this.el.classList.add("on");
    this.el._co();
    this.ve();
  },
  async goi(b) {
    const A = this.A, h = A && A.hero();
    if (!h) return;
    try {
      const j = await Net.viemDe(h.slot | 0, { hd: "hbk", ui: 1, ...b });
      A.applyServer(j);
      for (const t of j.tin || []) A.P.hud.msg(String(t));
      if (j.msg) A.P.hud.msg(String(j.msg));
      if (j.hbk) { this.d = j.hbk; this.chonHk = []; this.chonBt = []; }
      this.ve();
    } catch (e) {
      if (e.ma !== "het-phien") A.P.hud.msg(e.message);
    }
  },
  addHk(c) {
    if (this.chonHk.length >= 6) return;
    const k = (this.d.hkKho || []).find((x) => x.c === c);
    const used = this.chonHk.filter((v) => v === c).length;
    if (!k || k.co - used <= 0) return;
    this.chonHk.push(c);
    this.ve();
  },
  subHk(c) {
    const i = this.chonHk.lastIndexOf(c);
    if (i >= 0) { this.chonHk.splice(i, 1); this.ve(); }
  },
  addBt(k) {
    const x = (this.d.btKho || []).find((v) => v.k === k);
    const used = this.chonBt.filter((v) => v === k).length;
    if (!x || x.co - used <= 0 || this.chonBt.length >= 20) return;
    this.chonBt.push(k);
    this.ve();
  },
  subBt(k) {
    const i = this.chonBt.lastIndexOf(k);
    if (i >= 0) { this.chonBt.splice(i, 1); this.ve(); }
  },
  hoiHkNang() {
    const it = (this.d.hkTb || []).find((x) => x.u === this.uHkNang);
    if (!it || !this.chonHk.length) return;
    const gt = this.chonHk.reduce((a, c) => a + 3 ** (c - 1), 0);
    const tl = Math.min(100, Math.floor(gt * 100 / it.moc));
    this.hoi = {
      tde: "Nâng cấp Huyền Kim",
      b: { viec: "hkNang", n: `${it.u}:${this.chonHk.join(",")}` },
      txt: `Nâng <b style="color:#ffd54a">${esc(it.ten)}</b> cấp ${it.lv} → ${it.lv + 1}<br>Tỉ lệ thành công: <b style="color:${tl >= 100 ? "#7ee07e" : "#ffd54a"}">${tl}%</b><br><br>Tiêu hao: ${this.chonHk.length} Huyền Kim, ${it.linhLoCan} Linh Lộ, ${so(it.moc * 1000)} lượng.<br>Thất bại mất nguyên liệu, giữ cấp trang bị.`,
    };
    this.ve();
  },
  hoiHkThao() {
    const it = (this.d.hkTb || []).find((x) => x.u === this.uHkThao);
    if (!it || !it.thaoTra.length) return;
    const list = it.thaoTra.map((x) => `${x.q} viên cấp ${x.c}`).join(", ");
    this.hoi = {
      tde: "Tháo Huyền Kim (88%)",
      b: { viec: "hkThao", n: it.u },
      txt: `Tháo Huyền Kim khỏi <b style="color:#ffd54a">${esc(it.ten)}</b> (về cấp 0)?<br><br>Nhận lại: <span style="color:#7ee07e">${list}</span>`,
    };
    this.ve();
  },
  hoiBkNang() {
    const it = (this.d.bkTb || []).find((x) => x.u === this.uBk);
    if (!it || !this.chonBt.length) return;
    const diem = this.chonBt.reduce((a, k) => a + ((this.d.btKho.find((x) => x.k === k) || {}).diem || 0), 0);
    const tl = Math.min(100, Math.floor(diem * 100 / it.bkCan));
    this.hoi = {
      tde: "Cường hóa Bạch Kim",
      b: { viec: "bkNang", n: `${it.u}:${this.chonBt.join(",")}` },
      txt: `Cường hóa <b style="color:#ffd54a">${esc(it.ten)}</b> +${it.lv} → +${it.lv + 1}<br>Tỉ lệ thành công: <b style="color:${tl >= 100 ? "#7ee07e" : "#ffd54a"}">${tl}%</b><br><br>Tiêu hao: ${this.chonBt.length} Bổ Thiên Thạch${it.sachTen ? ` + 1 ${esc(it.sachTen)}` : ""} + ${so(it.bkTien)} lượng.`,
    };
    this.ve();
  },
  ve() {
    const d = this.d;
    if (!d || !this.w) return;
    const itBk = (d.bkTb || []).find((x) => x.u === this.uBk) || d.bkTb[0] || null;
    const coDrawer = this.the === 1 || (this.the === 3 && itBk && itBk.isBk && itBk.lv < itBk.bkMax);
    const ox = coDrawer ? 0 : 101;
    const THE = ["Chế HK", "Nâng HK", "Tháo HK", "Bạch Kim", "Ghép · Xu"];
    let h = `<div class="a" style="left:${ox}px;top:0;width:595px;height:443px">`
      + X.im(NEN, 0, 0) + X.t(140, 8, 315, 20, "Huyền Kim · Bạch Kim", { cls: "c", c: "#fff", f: 14, lh: 20 })
      + X.btn(DONG, 568, 5, "", "close");
    THE.forEach((t, i) => {
      h += X.btn(TAB, 10 + 68 * i, 30, t, "the", i, {
        sel: this.the === i, f: 10, st: `white-space:nowrap;${this.the === i ? "color:#fff3b0" : "color:#c9b98f"}`,
      });
    });
    h += X.t(355, 33, 210, 16, `Bạc: <span style="color:#ffd54a">${so(d.gold)}</span> · Xu: <span style="color:#7ee07e">${so(d.xu)}</span>`, { cls: "r", f: 10.5 });
    h += `<div class="a" style="left:6px;top:51px;width:583px;height:386px">` + [this.pCheHk, this.pNangHk, this.pThaoHk, this.pBk, this.pGhep][this.the].call(this, d) + `</div>`;
    h += `</div>`;
    if (this.the === 1) h += this.veDrawerHk(d, 598, 20);
    else if (this.the === 3 && itBk && itBk.isBk && itBk.lv < itBk.bkMax) h += this.veDrawerBt(d, 598, 20);

    if (this.hoi) {
      const q = this.hoi;
      h += `<div class="a" style="left:0;top:0;width:798px;height:443px;background:rgba(0,0,0,.52)"></div>`
        + `<div class="a" style="left:${ox + 147}px;top:110px;width:300px;height:215px;background:#1b140c;border:1px solid #9d7a3c;box-shadow:0 8px 24px #000">`
        + X.t(12, 10, 276, 20, esc(q.tde), { cls: "c", c: "#ffd54a", f: 13.5, lh: 20 })
        + X.t(16, 40, 268, 125, q.txt, { cls: "w c", c: "#f3ead7", f: 11.5, lh: 16 })
        + X.btn(NUT2, 56, 174, "Xác nhận", "ok", "", { f: 12 }) + X.btn(NUT2, 170, 174, "Hủy", "huy", "", { f: 12 })
        + `</div>`;
    }
    this.w.innerHTML = h;
  },
  veBangAttr(tenTruoc, dongTruoc, tenSau, dongSau) {
    let h = X.im(NEN_TT, 2, 2) + X.im(TDE_TT, 3, 3) + X.im(MUI_TEN, 192, 128)
      + X.t(3, 5, 203, 18, "Trước thao tác", { cls: "c", c: "rgb(243,194,90)", f: 12 })
      + X.t(207, 5, 203, 18, "Sau thao tác", { cls: "c", c: "rgb(243,194,90)", f: 12 })
      + X.im(TEN_TB, 4, 24) + X.t(4, 26, 194, 16, esc(tenTruoc || "—"), { cls: "c", c: "#ffff00", f: 11 })
      + X.im(TEN_TB, 200, 24) + X.t(200, 26, 194, 16, esc(tenSau || "—"), { cls: "c", c: "#ffff00", f: 11 })
      + `<div class="sc" style="left:4px;top:46px;width:400px;height:206px">`;
    const n = Math.max((dongTruoc || []).length, (dongSau || []).length);
    for (let i = 0; i < n; i++) {
      const y = i * 36, dt = (dongTruoc || [])[i] || "", ds = (dongSau || [])[i] || "";
      h += `<div class="a" style="left:0;top:${y}px;width:392px;height:34px">`
        + X.im(DONG_TRUOC, 0, 0) + X.t(6, 3, 180, 28, esc(dt), { cls: "w vc", c: "#daffa5", f: 10.5, lh: 13 })
        + X.im(DONG_SAU, 196, 0) + X.t(202, 3, 180, 28, esc(ds), { cls: "w vc", c: "#daffa5", f: 10.5, lh: 13 })
        + `</div>`;
    }
    h += `<div style="height:${n * 36}px"></div></div>`;
    return h;
  },
  veChonTb(ds, curU, mode) {
    let h = `<div class="a" style="left:413px;top:158px;width:170px;height:220px;background:#17110a;border:1px solid #8a6a35;z-index:5">`
      + `<div class="sc" style="left:2px;top:2px;width:166px;height:216px">`;
    ds.forEach((x, i) => {
      const on = x.u === curU, y = i * 34;
      h += `<div class="a pk" data-act="chonTb" data-n="${esc(x.u)}" style="left:0;top:${y}px;width:152px;height:32px;background:${on ? "rgba(255,213,74,.2)" : "#21190f"};border-bottom:1px solid #3a2e1c">`
        + X.icon(x.k, 2, 4, 22, ItemDB)
        + X.t(26, 2, 122, 14, `${x.mac ? "[M] " : ""}${esc(x.ten)}`, { c: on ? "#ffd54a" : "#f3ead7", f: 10 })
        + X.t(26, 17, 122, 12, x.isHk ? `Huyền Kim ${x.lv}` : x.isBk ? `Bạch Kim +${x.lv}` : "Chưa chế", { c: "#a99a7c", f: 9.5 })
        + `</div>`;
    });
    if (!ds.length) h += X.t(4, 12, 155, 20, "Không có trang bị.", { cls: "c", c: "#9a9a9a" });
    h += `<div style="height:${ds.length * 34}px"></div></div></div>`;
    return h;
  },
  // Tab 0: ge_build.ini — lên Huyền Kim cấp 0
  pCheHk(d) {
    const ds = (d.hkTb || []).filter((x) => !x.isHk);
    if (!ds.some((x) => x.u === this.uHkChe)) this.uHkChe = ds[0] ? ds[0].u : "";
    const it = ds.find((x) => x.u === this.uHkChe) || null;
    let h = this.veBangAttr(it ? it.ten : "Chưa chọn", it ? it.dongTruoc : [], it ? `${it.ten} [HK 0]` : "", it ? it.dongSau : []);
    h += X.im(NEN_TB_NGAN, 413, 2) + X.im(O_TB, 414, 4) + X.t(417, 7, 162, 16, "Đặt trang bị Phong Vân / Tinh Thần", { cls: "c", c: "#fff", f: 10.5 });
    if (it) {
      h += X.icon(it.k, 475, 48, 46, ItemDB)
        + X.t(420, 164, 156, 30, `${it.mac ? "[Đang mặc] " : ""}${esc(it.ten)}`, { cls: "w c", c: "#ffffc5", f: 11 })
        + X.btn(NUT4_NHO, 464, 208, this.pickMode === "hkChe" ? "Đóng DS" : `Đổi món (${ds.length})`, "togglePick", "hkChe", { f: 10 });
    } else {
      h += X.t(422, 164, 152, 48, "Không có trang bị Phong Vân / Tinh Thần chưa lên Huyền Kim.", { cls: "w c", c: "#ff8a6b", f: 10.5, lh: 14 });
    }
    if (this.pickMode === "hkChe") h += this.veChonTb(ds, this.uHkChe, "hkChe");

    const ok = !!it && it.ctCo >= 1 && d.gold >= it.ctTien;
    h += X.im(NEN_NL_DAI, 0, 256) + X.t(0, 260, 583, 16, "Tiêu hao lên Huyền Kim cấp 0", { cls: "c", c: "rgb(243,194,90)", f: 12 })
      + X.im(O_NL, 160, 286) + (it ? X.icon(kCt(it.ctLv), 165, 291, 24, ItemDB) : "")
      + X.t(85, 323, 185, 16, it ? `Chi Tinh cấp ${it.ctLv}: <span style="color:${it.ctCo >= 1 ? "#7ee07e" : "#ff6b6b"}">${it.ctCo}/1</span>` : "—", { cls: "c", f: 11 })
      + X.im(O_NL, 385, 286) + X.im(BAC_ICO, 390, 291)
      + X.t(310, 323, 185, 16, it ? `Bạc: <span style="color:${d.gold >= it.ctTien ? "#7ee07e" : "#ff6b6b"}">${so(it.ctTien)}</span>` : "—", { cls: "c", f: 11 })
      + X.btn(NUT2, 254, 354, "Chế tạo", "hkLen", "", { off: !ok, f: 11 });
    return h;
  },
  // Tab 1: ge_upgrade.ini — nâng cấp 0..10
  pNangHk(d) {
    const ds = (d.hkTb || []).filter((x) => x.isHk && x.lv < 10);
    if (!ds.some((x) => x.u === this.uHkNang)) { this.uHkNang = ds[0] ? ds[0].u : ""; this.chonHk = []; }
    const it = ds.find((x) => x.u === this.uHkNang) || null;
    let h = this.veBangAttr(it ? `${it.ten} [HK ${it.lv}]` : "Chưa chọn", it ? it.dongTruoc : [], it ? `${it.ten} [HK ${it.lv + 1}]` : "", it ? it.dongSau : []);
    h += X.im(NEN_TB_DAI, 413, 2) + X.im(O_TB, 414, 4) + X.t(417, 7, 162, 16, "Trang bị Huyền Kim (< 10)", { cls: "c", c: "#fff", f: 11 });
    if (it) {
      h += X.icon(it.k, 475, 48, 46, ItemDB)
        + X.t(420, 160, 156, 16, "Chọn tối đa 6 Huyền Kim", { cls: "c", c: "#fff", f: 10.5 });
      for (let i = 0; i < 6; i++) {
        const sx = 435 + (i % 3) * 47, sy = 180 + Math.floor(i / 3) * 38, c = this.chonHk[i];
        h += X.im(O_SLOT, sx, sy);
        if (c) h += X.icon(kHk(c), sx + 2, sy + 2, 24, ItemDB) + X.t(sx, sy + 15, 28, 13, `c${c}`, { cls: "r", c: "#ffd54a", f: 9.5 });
      }
      const gt = this.chonHk.reduce((a, c) => a + 3 ** (c - 1), 0);
      const tl = it.moc ? Math.min(100, Math.floor(gt * 100 / it.moc)) : 0;
      h += X.t(420, 262, 156, 48, `${esc(it.ten)}<br>Tỉ lệ: <b style="color:${tl >= 100 ? "#7ee07e" : "#ffd54a"}">${tl}%</b> (${gt}/${it.moc})`, { cls: "w c", c: "#ffffc5", f: 11, lh: 15 })
        + X.btn(NUT4_NHO, 464, 330, this.pickMode === "hkNang" ? "Đóng DS" : `Đổi món (${ds.length})`, "togglePick", "hkNang", { f: 10 });
    } else {
      h += X.t(422, 175, 152, 50, "Không có trang bị Huyền Kim dưới cấp 10.", { cls: "w c", c: "#ff8a6b", f: 11, lh: 16 });
    }
    if (this.pickMode === "hkNang") h += this.veChonTb(ds, this.uHkNang, "hkNang");

    const ok = !!it && this.chonHk.length > 0 && d.linhLo >= it.linhLoCan && d.gold >= it.moc * 1000;
    h += X.im(NEN_NL_NGAN, 0, 256) + X.t(0, 259, 411, 16, "Tiêu hao", { cls: "c", c: "rgb(243,194,90)", f: 12 })
      + X.im(O_NL, 96, 282) + X.icon("ace:ms:2312", 101, 287, 24, ItemDB)
      + X.t(40, 320, 146, 16, it ? `Linh Lộ: <span style="color:${d.linhLo >= it.linhLoCan ? "#7ee07e" : "#ff6b6b"}">${d.linhLo}/${it.linhLoCan}</span>` : "—", { cls: "c", f: 10.5 })
      + X.im(O_NL, 276, 282) + X.im(BAC_ICO, 281, 287)
      + X.t(210, 320, 166, 16, it ? `Bạc: <span style="color:${d.gold >= it.moc * 1000 ? "#7ee07e" : "#ff6b6b"}">${so(it.moc * 1000)}</span>` : "—", { cls: "c", f: 10.5 })
      + X.btn(NUT2, 168, 354, "Nâng cấp", "hkNang", "", { off: !ok, f: 11 });
    return h;
  },
  veDrawerHk(d, x0, y0) {
    let h = `<div class="a" style="left:${x0}px;top:${y0}px;width:200px;height:403px">`
      + X.im(DS_HK_NEN, 0, 0) + X.t(0, 12, 196, 18, "Huyền Kim trong túi", { cls: "c", c: "rgb(243,194,90)", f: 12.5 })
      + `<div class="sc" style="left:8px;top:35px;width:184px;height:360px">`;
    (d.hkKho || []).forEach((x, i) => {
      const y = i * 38, used = this.chonHk.filter((v) => v === x.c).length, con = Math.max(0, x.co - used);
      h += `<div class="a" style="left:0;top:${y}px;width:169px;height:36px">` + X.im(DONG_HK, 0, 0)
        + X.icon(x.k, 6, 6, 24, ItemDB) + X.t(4, 19, 28, 12, String(con), { cls: "r", c: "#fff", f: 10 })
        + X.t(33, 10, 62, 16, `Cấp ${x.c}`, { c: "rgb(255,255,197)", f: 11 })
        + X.btn(NUT_TRU, 93, 10, "", "hkSub", x.c, { off: used <= 0 })
        + X.im(O_SO, 110, 11) + X.t(110, 11, 40, 13, String(used), { cls: "c", c: "#fff", f: 11, lh: 13 })
        + X.btn(NUT_CONG, 150, 10, "", "hkAdd", x.c, { off: con <= 0 || this.chonHk.length >= 6 })
        + `</div>`;
    });
    h += `<div style="height:${(d.hkKho || []).length * 38}px"></div></div></div>`;
    return h;
  },
  // Tab 2: ge_split.ini — tháo Huyền Kim 88%
  pThaoHk(d) {
    const ds = (d.hkTb || []).filter((x) => x.isHk && x.lv > 0);
    if (!ds.some((x) => x.u === this.uHkThao)) this.uHkThao = ds[0] ? ds[0].u : "";
    const it = ds.find((x) => x.u === this.uHkThao) || null;
    let h = this.veBangAttr(it ? `${it.ten} [HK ${it.lv}]` : "Chưa chọn", it ? it.dongTruoc : [], it ? `${it.ten} [HK 0]` : "", []);
    h += X.im(NEN_TB_DAI, 413, 2) + X.im(O_TB, 414, 4) + X.t(417, 7, 162, 16, "Trang bị Huyền Kim (> 0)", { cls: "c", c: "#fff", f: 11 });
    if (it) {
      h += X.icon(it.k, 475, 48, 46, ItemDB)
        + X.t(420, 164, 156, 36, `${esc(it.ten)}<br>Cấp ${it.lv} → 0 (lấy lại 88%)`, { cls: "w c", c: "#ffffc5", f: 11, lh: 16 })
        + X.btn(NUT4_NHO, 464, 212, this.pickMode === "hkThao" ? "Đóng DS" : `Đổi món (${ds.length})`, "togglePick", "hkThao", { f: 10 });
    } else {
      h += X.t(422, 175, 152, 50, "Không có trang bị Huyền Kim cấp > 0.", { cls: "w c", c: "#ff8a6b", f: 11, lh: 16 });
    }
    if (this.pickMode === "hkThao") h += this.veChonTb(ds, this.uHkThao, "hkThao");

    const tra = it ? it.thaoTra.map((x) => `${x.q} Huyền Kim cấp ${x.c}`).join(", ") : "";
    h += X.im(NEN_NL_NGAN, 0, 256) + X.t(0, 260, 411, 16, "Huyền Kim nhận lại (88% giá trị)", { cls: "c", c: "rgb(243,194,90)", f: 12 })
      + X.t(16, 288, 380, 56, tra || "Chưa chọn trang bị.", { cls: "w c", c: "#7ee07e", f: 12, lh: 18 })
      + X.btn(NUT2, 168, 354, "Tháo HK", "hkThao", "", { off: !it || !it.thaoTra.length, f: 11 });
    return h;
  },
  // Tab 3: Bạch Kim (Chế tạo & Cường hóa +1..+10)
  pBk(d) {
    const ds = d.bkTb || [];
    if (!ds.some((x) => x.u === this.uBk)) { this.uBk = ds[0] ? ds[0].u : ""; this.chonBt = []; }
    const it = ds.find((x) => x.u === this.uBk) || null;
    const isChe = it && !it.isBk;
    let h = this.veBangAttr(
      it ? `${it.ten}${it.isBk ? ` +${it.lv}` : ""}` : "Chưa chọn",
      it ? [...it.dongTruoc, ...(it.an || []).map((s) => `[Ẩn] ${s}`)] : [],
      it ? (isChe ? it.kpTen : it.lv < it.bkMax ? `${it.ten} +${it.lv + 1}` : "Tối đa") : "",
      it ? it.dongSau : []
    );
    h += X.im(NEN_TB_DAI, 413, 2) + X.im(O_TB, 414, 4) + X.t(417, 7, 162, 16, "Hoàng Kim / Bạch Kim", { cls: "c", c: "#fff", f: 11 });
    if (it) {
      h += X.icon(it.k, 475, 48, 46, ItemDB)
        + X.t(420, 164, 156, 36, `${it.mac ? "[Mặc] " : ""}${esc(it.ten)}<br>${it.isBk ? `Bạch Kim +${it.lv}/${it.bkMax}` : "Hoàng Kim → Bạch Kim"}`, { cls: "w c", c: "#ffffc5", f: 11, lh: 15 })
        + X.btn(NUT4_NHO, 464, 212, this.pickMode === "bk" ? "Đóng DS" : `Đổi món (${ds.length})`, "togglePick", "bk", { f: 10 });
    } else {
      h += X.t(422, 175, 152, 50, "Không có Hoàng Kim môn phái (39 món) hoặc Bạch Kim.", { cls: "w c", c: "#ff8a6b", f: 10.5, lh: 15 });
    }
    if (this.pickMode === "bk") h += this.veChonTb(ds, this.uBk, "bk");

    h += X.im(NEN_NL_NGAN, 0, 256);
    if (!it) {
      h += X.t(10, 305, 390, 24, "Chưa có trang bị Bạch Kim.", { cls: "c", c: "#9a9a9a" });
    } else if (isChe) {
      const duNl = it.canLen.every((x) => x.co >= x.q) && d.gold >= it.bkTien;
      h += X.t(0, 260, 411, 16, `Chế tạo Bạch Kim (100%) — ${so(it.bkTien)} lượng`, { cls: "c", c: "rgb(243,194,90)", f: 11.5 })
        + X.t(12, 284, 388, 64, it.canLen.map((x) => `${esc(x.ten)}: <b style="color:${x.co >= x.q ? "#7ee07e" : "#ff6b6b"}">${x.co}/${x.q}</b>`).join("<br>"), { cls: "w c", c: "#f3ead7", f: 11, lh: 18 })
        + X.btn(NUT2, 168, 354, "Chế tạo", "bkLen", "", { off: !duNl, f: 11 });
    } else if (it.lv < it.bkMax) {
      const diem = this.chonBt.reduce((a, k) => a + ((d.btKho.find((x) => x.k === k) || {}).diem || 0), 0);
      const tl = it.bkCan ? Math.min(100, Math.floor(diem * 100 / it.bkCan)) : 0;
      const duSach = !it.sachK || it.sachCo >= 1;
      const ok = this.chonBt.length > 0 && duSach && d.gold >= it.bkTien;
      h += X.t(0, 260, 411, 16, `Cường hóa +${it.lv} → +${it.lv + 1} (chọn Bổ Thiên Thạch bên phải)`, { cls: "c", c: "rgb(243,194,90)", f: 11 })
        + X.t(12, 282, 388, 66, `Điểm: <b style="color:#ffd54a">${so(diem)}</b> / ${so(it.bkCan)} → Tỉ lệ <b style="color:${tl >= 100 ? "#7ee07e" : "#ffd54a"}">${tl}%</b><br>Bạc: <span style="color:${d.gold >= it.bkTien ? "#7ee07e" : "#ff6b6b"}">${so(it.bkTien)}</span>${it.sachK ? `<br>${esc(it.sachTen)}: <span style="color:${duSach ? "#7ee07e" : "#ff6b6b"}">${it.sachCo}/1</span>` : ""}`, { cls: "w c", c: "#f3ead7", f: 11, lh: 17 })
        + X.btn(NUT2, 168, 354, "Cường hóa", "bkNang", "", { off: !ok, f: 11 });
    } else {
      h += X.t(10, 305, 390, 24, `Đã đạt Bạch Kim tối đa (+${it.bkMax}).`, { cls: "c", c: "#7ee07e", f: 12.5 });
    }
    return h;
  },
  veDrawerBt(d, x0, y0) {
    let h = `<div class="a" style="left:${x0}px;top:${y0}px;width:200px;height:403px">`
      + X.im(DS_HK_NEN, 0, 0) + X.t(0, 12, 196, 18, "Bổ Thiên Thạch", { cls: "c", c: "rgb(243,194,90)", f: 12.5 })
      + `<div class="sc" style="left:8px;top:35px;width:184px;height:360px">`;
    (d.btKho || []).forEach((x, i) => {
      const y = i * 44, used = this.chonBt.filter((v) => v === x.k).length, con = Math.max(0, x.co - used);
      h += `<div class="a" style="left:0;top:${y}px;width:169px;height:40px">` + X.im(DONG_HK, 0, 0)
        + X.icon(x.k, 6, 6, 24, ItemDB) + X.t(4, 19, 28, 12, String(con), { cls: "r", c: "#fff", f: 10 })
        + X.t(33, 3, 62, 14, esc(x.ten.replace("Mảnh Bổ Thiên Thạch ", "")), { c: "rgb(255,255,197)", f: 10 })
        + X.t(33, 18, 62, 12, `${Math.round(x.diem / 1e6)}Mđ`, { c: "#7ee07e", f: 9.5 })
        + X.btn(NUT_TRU, 93, 10, "", "btSub", x.k, { off: used <= 0 })
        + X.im(O_SO, 110, 11) + X.t(110, 11, 40, 13, String(used), { cls: "c", c: "#fff", f: 11, lh: 13 })
        + X.btn(NUT_CONG, 150, 10, "", "btAdd", x.k, { off: con <= 0 || this.chonBt.length >= 20 })
        + `</div>`;
    });
    h += `</div></div>`;
    return h;
  },
  // Tab 4: Ghép 3->1, Mở khoáng, Cửa hàng
  pGhep(d) {
    let h = `<div class="a" style="left:2px;top:2px;width:270px;height:380px;background:rgba(16,12,8,.78);border:1px solid #594424">`
      + X.t(8, 6, 254, 18, "Ghép Huyền Kim / Chi Tinh (3→1)", { cls: "c", c: "#ffd54a", f: 11.5 })
      + `<div class="sc" style="left:4px;top:28px;width:262px;height:290px">`;
    let y = 0;
    for (const x of d.hkKho || []) {
      if (x.c >= 10 && x.co === 0) continue;
      const tien = d.ghepTien * x.c, ok = x.c < 10 && x.co >= 3 && d.gold >= tien;
      h += `<div class="a" style="left:0;top:${y}px;width:246px;height:32px;background:#20180e;border:1px solid #4a3a22">`
        + X.icon(x.k, 4, 4, 24, ItemDB) + X.t(32, 8, 135, 16, `Huyền Kim c${x.c} (×${x.co})`, { c: "#f3ead7", f: 10.5 })
        + (x.c < 10 ? X.btn(NUT4_NHO, 172, 6, "Ghép 3→1", "ghep", `hk:${x.c}`, { off: !ok, f: 10 }) : "") + `</div>`;
      y += 34;
    }
    for (const x of d.ctKho || []) {
      const tien = d.ghepTien * x.c, ok = x.c < 4 && x.co >= 3 && d.gold >= tien;
      h += `<div class="a" style="left:0;top:${y}px;width:246px;height:32px;background:#20180e;border:1px solid #4a3a22">`
        + X.icon(x.k, 4, 4, 24, ItemDB) + X.t(32, 8, 135, 16, `Chi Tinh c${x.c} (×${x.co})`, { c: "#ffd54a", f: 10.5 })
        + (x.c < 4 ? X.btn(NUT4_NHO, 172, 6, "Ghép 3→1", "ghep", `ct:${x.c}`, { off: !ok, f: 10 }) : "") + `</div>`;
      y += 34;
    }
    h += `<div style="height:${y}px"></div></div>`
      + X.t(8, 324, 175, 48, `Khoáng thạch trong túi: <b style="color:#ffd54a">${d.khoangTong}</b><br>Mở thẳng vào túi Huyền Kim.`, { cls: "w", c: "#c9b98f", f: 10.5, lh: 15 })
      + X.btn(NUT2, 186, 336, "Mở khoáng", "cat", "", { off: d.khoangTong <= 0, f: 11 }) + `</div>`;

    h += `<div class="a" style="left:278px;top:2px;width:302px;height:380px;background:rgba(16,12,8,.78);border:1px solid #594424">`
      + X.t(8, 6, 286, 18, `Cửa hàng nguyên liệu (${so(d.xu)} Xu)`, { cls: "c", c: "#ffd54a", f: 11.5 })
      + `<div class="sc" style="left:4px;top:28px;width:294px;height:346px">`;
    (d.shop || []).forEach((s, i) => {
      const yy = i * 34;
      h += `<div class="a" style="left:0;top:${yy}px;width:278px;height:30px;background:#20180e;border:1px solid #4a3a22">`
        + X.icon(s.k === "ct1" ? kCt(1) : s.k, 4, 3, 24, ItemDB)
        + X.t(32, 7, 170, 16, `${esc(s.ten)} (${s.xu} Xu)`, { c: "#f3ead7", f: 10.5 })
        + X.btn(NUT4_NHO, 206, 5, "Mua", "mua", s.i, { off: d.xu < s.xu, f: 10.5 }) + `</div>`;
    });
    h += `<div style="height:${(d.shop || []).length * 34}px"></div></div></div>`;
    return h;
  },
};
