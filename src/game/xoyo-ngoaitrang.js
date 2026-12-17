// Tab XOYO — Ngoại trang XOYO (Nghê Thường Các 霓裳阁 / 外装 Transmog của client XOYO), TÁCH RIÊNG khỏi Cẩm Tú Nương và mọi ngoại trang / đồ sẵn có
// (anh Khoai 11/12/2026). Máy chủ: may-chu/xoyo-ngoaitrang.js (POST /api/xoyo-nt). Dữ liệu: assets/data/xoyo-ngoaitrang.json, xoyo-items.json.
// Hình: mã kiểu dáng 5000 + dòng npcres XOYO (assets/web/jxchar/jxchar-xoyo.json, đã thu nhỏ 320 -> 240 như hình gốc của bản Node).
// 3 trang: Cửa hàng (giỏ tối đa 10 món, mua bằng Điểm Quà, tặng người khác), Tủ đồ của tôi (mặc / cởi / ẩn từng ô), Mị Lực (bậc, chỉ số, xếp hạng tuần).
import { looksOf } from "./itemdb.js";
import { DanhHieu } from "./danhhieu.js"; // vẽ tấm vòng sáng / huân chương (drawGfx)

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const so = (n) => (+n || 0).toLocaleString("vi-VN");
const VN = 7 * 3600e3;
const hanChu = (v) => (v === 0 ? "Vĩnh viễn" : v > 0 ? "Hết hạn " + new Date(v + VN).toISOString().slice(0, 16).replace("T", " ").replace(/^(\d+)-(\d+)-(\d+)/, "$3/$2/$1") : "Chưa có");
// bộ = 1 thẻ [Bộ] mở cả áo + nón (catagory_collect "套装"): { id: mã áo, h: mã nón, p: thẻ, n }
const boCua = (X) => { const C = new Map(X.config.map((c) => [c.id, c])), out = [], co = new Set();
  for (const i of X.items) { const ids = i.ids || [], b = ids.find((id) => (C.get(id) || {}).part === "body"), hd = ids.find((id) => (C.get(id) || {}).part === "head");
    if (b && hd && !co.has(b + "|" + hd)) { co.add(b + "|" + hd); out.push({ id: b, h: hd, p: i.p, n: i.n.replace(/\s*\(.*\)$/, "") }); } }
  return out; };
const O_TU = [ // Tủ đồ: ô -> nguồn (vũ khí / phi phong: hệ ngoại trang XOYO không có món nào — tab để trống, ghi rõ)
  { k: "bo", n: "Bộ", kho: "so", bo: 1, ds: boCua },
  { k: "body", n: "Áo", kho: "so", ds: (X) => X.config.filter((c) => c.part === "body") },
  { k: "head", n: "Nón", kho: "so", ds: (X) => X.config.filter((c) => c.part === "head") },
  { k: "weapon", n: "Vũ khí", kho: "so", ds: () => [] },
  { k: "mantle", n: "Phi phong", kho: "so", ds: () => [] },
  { k: "horse", n: "Ngựa", kho: "ngua", ds: (X) => X.horses },
  { k: "medal", n: "Huân chương", kho: "so", ds: (X) => X.config.filter((c) => c.loai === "medal") },
  { k: "halo", n: "Vòng sáng", kho: "halo", ds: (X) => X.halos },
  { k: "mask", n: "Mặt nạ", kho: "so", ds: (X) => X.config.filter((c) => c.loai === "mask") },
];
// Cửa hàng chia theo loại (anh Khoai 11/12): bộ, áo, nón, vũ khí, phi phong, ngựa, huân chương, vòng sáng, mặt nạ
const LOAI_HANG = [["bo", "Bộ"], ["ao", "Áo"], ["non", "Nón"], ["vukhi", "Vũ khí"], ["phiphong", "Phi phong"], ["ngua", "Ngựa"], ["huan", "Huân chương"], ["vong", "Vòng sáng"], ["matna", "Mặt nạ"], ["lehoi", "Lễ hội"]];

export const XoyoNT = {
  el: null, api: null, X: null, IT: null, trang: "shop", lop: 0, oTu: "bo", sel: null, gio: [], cho: "", busy: false,
  dir: 0, ride: false, _raf: 0, _t0: 0, _look: null, bxh: null,

  async open(api) {
    this.api = api;
    const h = api.hero && api.hero(); if (!h) return;
    if (!this.X) {
      try {
        const [a, b] = await Promise.all([fetch("assets/data/xoyo-ngoaitrang.json?v=1211").then((r) => r.json()), fetch("assets/data/xoyo-items.json?v=1211").then((r) => r.json())]);
        this.X = a; this.IT = b.items || {};
      } catch (e) { if (api.toast) api.toast("Chưa tải được dữ liệu ngoại trang XOYO"); return; }
    }
    this.ride = !h.rideOff && !!looksOf(h).horse;
    this._dom(); this.el.classList.add("on");
    this.sel = null; this._rebuild(); this.render(); this._anim();
    this.goi({ viec: "xem" }, true);
  },
  close() { if (this._raf) cancelAnimationFrame(this._raf); this._raf = 0; if (this.el) this.el.classList.remove("on"); },
  S() { const h = this.api.hero(); return (h && h.xoyoNt) || { diem: 0, so: {}, ngua: {}, halo: {}, mac: {}, an: {}, mi: 0, dv: 0, capMi: 0, capDv: 0, cs: {} }; },

  async goi(b, im = false) {
    if (this.busy && !im) return null;
    this.busy = true; this.render();
    try {
      const r = await this.api.goi(b);
      if (r && r.tin && r.tin.length && !im) this.api.toast(r.tin.join(" · "));
      else if (r && r.tin && r.tin.length) this.api.toast(r.tin.join(" · "));
      if (r && r.bxh) this.bxh = r.bxh;
      return r;
    } finally { this.busy = false; this._rebuild(); this.render(); }
  },

  // ---- xem trước: mã kiểu dáng của món đang chọn đè lên kiểu dáng hiện tại ----
  _lookCua(sel) {
    const L = {}; if (!sel) return L;
    const X = this.X, cfg = (id) => X.config.find((c) => c.id === id);
    if (sel.t === "item") {
      const it = X.items.find((i) => i.p === sel.p); if (!it) return L;
      if (it.loai === "horse") { const n = X.horses.find((x) => x.id === it.ngua); if (n) L.horse = n.look; }
      else for (const id of it.ids || []) { const c = cfg(id); if (c && c.part === "body") L.armor = c.look; if (c && c.part === "head") L.helm = c.look; }
    } else if (sel.t === "cfg") { const c = cfg(sel.id); if (c && c.part === "body") L.armor = c.look; if (c && c.part === "head") L.helm = c.look; }
    else if (sel.t === "ngua") { const n = X.horses.find((x) => x.id === sel.id); if (n) L.horse = n.look; }
    return L;
  },
  // mặt nạ (NpcResType) / vòng sáng / huân chương của món đang chọn; không chọn gì: cái đang mặc
  _fxCua(sel) {
    const X = this.X, h = this.api.hero() || {}, lk = (h.xoyoNt && h.xoyoNt.lk) || {}, R = { mask: lk.mask || "", halo: lk.halo || null, medal: lk.medal || null };
    if (!sel) return R;
    const cfg = (id) => X.config.find((c) => c.id === id), hal = (id) => X.halos.find((x) => x.id === id);
    let ids = [], halo = 0;
    if (sel.t === "item") { const it = X.items.find((i) => i.p === sel.p); if (it) { ids = it.ids || []; halo = it.halo || 0; } }
    else if (sel.t === "cfg") ids = [sel.id]; else if (sel.t === "halo") halo = sel.id;
    for (const id of ids) { const c = cfg(id); if (c && c.loai === "mask" && c.res) R.mask = c.res; if (c && c.loai === "medal" && c.gfx) R.medal = c.gfx; }
    if (halo) { const x = hal(halo); R.halo = x && x.gfx ? x.gfx : null; }
    return R;
  },
  _rebuild() {
    const P = this.api && this.api.P, h = this.api && this.api.hero(); if (!P || !P.jx || !h) { this._look = null; return; }
    this._fx = this._fxCua(this.sel);
    if (this._fx.mask && P.npc && P.npc.ensure) try { P.npc.ensure(this._fx.mask); } catch {}
    const L = looksOf(h), M = this._lookCua(this.sel);
    if (M.horse) this.ride = true;
    Object.assign(L, M);
    if (!this.ride) L.horse = 0; else if (!L.horse) L.horse = 1;
    this._look = P.jx.look({ sex: h.sex || "m", ...L });
  },

  _dom() {
    if (this.el) return;
    const el = document.createElement("div");
    el.id = "xoyo-nt-modal";
    el.innerHTML = `<div class="jnt-win xnt-win">
      <div class="jnt-hd"><span>Ngoại trang XOYO — Nghê Thường Các</span><button type="button" class="jnt-x" data-act="close">✕</button></div>
      <div class="jnt-tabs xnt-trang"></div>
      <div class="jnt-body xnt-body">
        <div class="jnt-prev">
          <div class="jnt-cv-wrap"><canvas class="jnt-cv" width="240" height="240"></canvas><div class="jnt-badge"></div></div>
          <div class="jnt-prev-ctrl"><button type="button" data-act="rotL">↺</button><button type="button" data-act="ride" class="xnt-ride">Đi bộ</button><button type="button" data-act="rotR">↻</button></div>
          <div class="jnt-xu xnt-diem"></div>
        </div>
        <div class="xnt-phai"></div>
      </div>
      <div class="jnt-foot xnt-foot"></div>
    </div>`;
    el.addEventListener("click", (e) => this._click(e));
    el.addEventListener("input", (e) => { if (e.target.matches(".xnt-cho")) this.cho = e.target.value; });
    document.body.appendChild(el); this.el = el;
  },

  _click(e) {
    if (e.target === this.el) return this.close();
    const b = e.target.closest("[data-act]"); if (!b) return;
    const a = b.dataset.act, v = b.dataset.v;
    if (a === "close") return this.close();
    if (a === "rotL") { this.dir = (this.dir + 7) % 8; return; }
    if (a === "rotR") { this.dir = (this.dir + 1) % 8; return; }
    if (a === "ride") { this.ride = !this.ride; this._rebuild(); return this.render(); }
    if (a === "trang") { this.trang = v; this.sel = null; this._rebuild(); this.render(); if (v === "mi") this.goi({ viec: "bxh" }, true); return; }
    if (a === "lop") { this.lop = +v; return this.render(); }
    if (a === "oTu") { this.oTu = v; this.sel = null; this._rebuild(); return this.render(); }
    if (a === "chonHang") { this.sel = { t: "item", p: +v }; this._rebuild(); return this.render(); }
    if (a === "chonTu" && this.oTu === "bo") { const b = boCua(this.X).find((x) => x.id === +v); this.sel = b ? { t: "item", p: b.p, id: b.id } : null; this._rebuild(); return this.render(); }
    if (a === "macBo") { const b = boCua(this.X).find((x) => x.id === +v); if (b) return this.goi({ viec: "mac", loai: "body", id: b.id }).then(() => this.goi({ viec: "mac", loai: "head", id: b.h })); return; }
    if (a === "coi" && this.oTu === "bo") return this.goi({ viec: "mac", loai: "body", id: 0 }).then(() => this.goi({ viec: "mac", loai: "head", id: 0 }));
    if (a === "an" && this.oTu === "bo") { const an = v === "1" ? 1 : 0; return this.goi({ viec: "an", loai: "body", an }).then(() => this.goi({ viec: "an", loai: "head", an })); }
    if (a === "chonTu") { const o = O_TU.find((x) => x.k === this.oTu); this.sel = { t: o.kho === "ngua" ? "ngua" : o.kho === "halo" ? "halo" : "cfg", id: +v }; this._rebuild(); return this.render(); }
    if (a === "vaoGio") { if (this.gio.length >= ((this.X.gioToiDa | 0) || 10)) return this.api.toast("Giỏ hàng tối đa 10 món"); this.gio.push(+v); return this.render(); }
    if (a === "boGio") { this.gio.splice(+v, 1); return this.render(); }
    if (a === "mua") { const cho = this.cho.trim(); return this.goi({ viec: "mua", gio: this.gio.map((p) => ({ p, ...(cho ? { cho } : {}) })) }).then((r) => { if (r && r.ok) { this.gio = []; this.render(); } }); }
    if (a === "mac") return this.goi({ viec: "mac", loai: this.oTu, id: +v });
    if (a === "coi") return this.goi({ viec: "mac", loai: this.oTu, id: 0 });
    if (a === "an") return this.goi({ viec: "an", loai: this.oTu, an: v === "1" ? 1 : 0 });
    if (a === "doiXu") {
      const h = this.api.hero(), n = Math.floor(+prompt(`Đổi Xu lấy Điểm Quà (đang có ${so(h.xu)} Xu). Số Xu muốn đổi:`, "100") || 0);
      if (n > 0) this.goi({ viec: "doiXu", xu: n });
    }
  },

  _gia(p) { if (this.S().thuNghiem) return 0; for (const l of this.X.shop) for (const m of l.items || []) if (m.p === p) return m.gia; return 0; },
  _loaiThe(it) {
    if (it.loai === "horse") return "ngua"; if (it.loai === "halo") return "vong";
    const C = (it.ids || []).map((id) => this._cfg.get(id)).filter(Boolean); if (!C.length) return "";
    if (C.every((c) => c.loai === "mask")) return "matna"; if (C.every((c) => c.loai === "medal")) return "huan";
    const b = C.some((c) => c.part === "body"), hd = C.some((c) => c.part === "head");
    return b && hd ? "bo" : b ? "ao" : hd ? "non" : "";
  },
  // hàng theo loại: chế độ thử = mọi thẻ (giá 0); bình thường = hàng bày của Nghê Thường Các XOYO kèm giá
  _hang() {
    if (!this._cfg) this._cfg = new Map(this.X.config.map((c) => [c.id, c]));
    const thu = !!this.S().thuNghiem, G = Object.fromEntries(LOAI_HANG.map(([k]) => [k, []])), co = new Set();
    const ds = thu ? this.X.items.map((i) => ({ p: i.p, n: i.n, gia: 0 })) : this.X.shop.flatMap((l) => l.items || []);
    for (const m of ds) { if (co.has(m.p)) continue; co.add(m.p); const it = this.X.items.find((i) => i.p === m.p); const k = it && this._loaiThe(it); if (k) G[k].push({ ...m, n: it.n }); }
    // Lễ hội: lớp hàng sự kiện của Nghê Thường Các XOYO (节日) — giữ nguyên như XOYO, kèm theo các tab loại
    const LH = this.X.shop.find((l) => l.n === "Lễ hội");
    for (const m of (LH && LH.items) || []) { const it = this.X.items.find((i) => i.p === m.p); if (it) G.lehoi.push({ ...m, n: it.n, gia: thu ? 0 : m.gia }); }
    return G;
  },
  _ic(p) { const x = this.IT[`xoyo:${p}`]; return x && x.ic ? `assets/web/icon/${x.ic}` : ""; },
  _icCua(o, x) { // icon cho mục tủ đồ: thẻ đầu tiên mở mục này (bộ: thẻ [Bộ])
    if (x.p) return this._ic(x.p);
    const it = this.X.items.find((i) => (o.kho === "ngua" ? i.ngua === x.id : o.kho === "halo" ? i.halo === x.id : (i.ids || []).includes(x.id)));
    return it ? this._ic(it.p) : "";
  },

  render() {
    if (!this.el || !this.X) return;
    const S = this.S(), h = this.api.hero() || {};
    const T = [["shop", "Cửa hàng"], ["tu", "Tủ đồ của tôi"], ["mi", "Mị Lực & Xếp hạng"]];
    this.el.querySelector(".xnt-trang").innerHTML = T.map(([k, n]) => `<button type="button" class="jnt-tab${this.trang === k ? " on" : ""}" data-act="trang" data-v="${k}">${n}</button>`).join("");
    this.el.querySelector(".xnt-ride").textContent = this.ride ? "Cưỡi ngựa" : "Đi bộ";
    this.el.querySelector(".xnt-diem").innerHTML = `Điểm Quà: <b>${so(S.diem)}</b> · Mị Lực <b>${so(S.mi)}</b> (bậc ${S.capMi | 0}) <button type="button" class="xnt-mini" data-act="doiXu">Đổi Xu</button>`;
    const badge = this.el.querySelector(".jnt-badge");
    badge.textContent = this._tenSel() || "Chọn ngoại trang để xem thử";
    const R = this.el.querySelector(".xnt-phai"), F = this.el.querySelector(".xnt-foot");
    // giữ chỗ cuộn khi vẽ lại cùng 1 danh sách (anh Khoai 11/12: bấm mặc thử bị nhảy về đầu)
    const dsCu = R.querySelector(".xnt-ds"), cuon = dsCu ? dsCu.scrollTop : 0, khoaDs = this.trang + "|" + (this.trang === "shop" ? this.lop : this.oTu);
    const giuCuon = () => { const d = R.querySelector(".xnt-ds"); if (d && this._khoaDs === khoaDs) d.scrollTop = cuon; this._khoaDs = khoaDs; };
    if (this.trang === "shop") {
      const G = this._hang(); if (!(this.lop >= 0 && this.lop < LOAI_HANG.length)) this.lop = 0;
      const lop = { items: G[LOAI_HANG[this.lop][0]] };
      R.innerHTML = `<div class="xnt-lop">${LOAI_HANG.map(([k, n], i) => `<button type="button" class="${i === this.lop ? "on" : ""}" data-act="lop" data-v="${i}">${n} (${G[k].length})</button>`).join("")}</div>
        <div class="xnt-ds">${lop.items.length ? "" : `<i class="xnt-trong">Hệ ngoại trang XOYO không có ${LOAI_HANG[this.lop][1].toLowerCase()}.</i>`}${lop.items.map((m) => `<div class="xnt-o${this.sel && this.sel.p === m.p ? " sel" : ""}" data-act="chonHang" data-v="${m.p}">
          <img src="${this._ic(m.p)}" alt=""><span class="xnt-ten">${esc(m.n)}</span><span class="xnt-gia">${m.gia ? so(m.gia) : "Miễn phí"}</span>
          <button type="button" class="xnt-mini" data-act="vaoGio" data-v="${m.p}">+ Giỏ</button></div>`).join("")}</div>`;
      const tong = this.gio.reduce((t, p) => t + this._gia(p), 0);
      F.innerHTML = `<div class="xnt-gio">${this.gio.length ? this.gio.map((p, i) => `<span class="xnt-g" data-act="boGio" data-v="${i}" title="Bỏ khỏi giỏ"><img src="${this._ic(p)}" alt="">✕</span>`).join("") : "<i>Giỏ trống — chọn món rồi bấm + Giỏ (tối đa 10)</i>"}</div>
        <input class="xnt-cho" placeholder="Tặng cho (tên nhân vật, bỏ trống = mua cho mình)" value="${esc(this.cho)}">
        <button type="button" class="jnt-btn jnt-apply" data-act="mua" ${!this.gio.length || this.busy ? "disabled" : ""}>Mua ${this.gio.length} món · ${so(tong)} Điểm Quà</button>`;
    } else if (this.trang === "tu") {
      const o = O_TU.find((x) => x.k === this.oTu), ds = o.ds(this.X), kho = S[o.kho] || {}, M = S.mac || {};
      // tab Bộ: có = có cả áo + nón; đang mặc = mặc đúng cả 2; mac (ô) = có mặc áo hoặc nón XOYO
      const coMon = (x) => kho[x.id] != null && (!o.bo || kho[x.h] != null), dangMac = (x) => (o.bo ? +M.body === x.id && +M.head === x.h : +M[o.k] === x.id);
      const mac = o.bo ? M.body || M.head : M[o.k], hanMon = (x) => (o.bo ? (kho[x.id] === 0 && kho[x.h] === 0 ? 0 : Math.min(kho[x.id] || 0, kho[x.h] || 0)) : kho[x.id]);
      const coHinh = true; // áo / tóc / ngựa: hình nhân vật; mặt nạ: hóa thân NPC; vòng sáng / huân chương: hiệu ứng (vòng "Hoành Đao Lập Mã" XOYO không có hình)
      const xep = [...ds].sort((a, b) => coMon(b) - coMon(a) || a.id - b.id);
      R.innerHTML = `<div class="xnt-lop">${O_TU.map((x) => { const k2 = S[x.kho] || {}, n = x.ds(this.X).filter((c) => k2[c.id] != null && (!x.bo || k2[c.h] != null)).length; return `<button type="button" class="${x.k === this.oTu ? "on" : ""}" data-act="oTu" data-v="${x.k}">${x.n} (${n})</button>`; }).join("")}</div>
        <div class="xnt-ds">${xep.length ? "" : `<i class="xnt-trong">Hệ ngoại trang XOYO không có ${o.n.toLowerCase()}.</i>`}${xep.map((x) => { const co = coMon(x), v = co ? hanMon(x) : undefined, dm = dangMac(x); return `<div class="xnt-o${co ? "" : " chua"}${dm ? " mac" : ""}${this.sel && this.sel.id === x.id ? " sel" : ""}" data-act="chonTu" data-v="${x.id}">
          <img src="${this._icCua(o, x)}" alt=""><span class="xnt-ten">${esc(x.n)}</span><span class="xnt-han">${dm ? "Đang mặc · " : ""}${hanChu(v)}</span>
          ${co && !dm ? `<button type="button" class="xnt-mini" data-act="${o.bo ? "macBo" : "mac"}" data-v="${x.id}">Mặc</button>` : ""}</div>`; }).join("")}</div>`;
      const an = !!(S.an || {})[o.bo ? "body" : o.k];
      F.innerHTML = `<span class="xnt-ghi">${o.k === "medal" ? "Huân chương: biểu tượng trên đầu + chỉ số theo XOYO. " : o.k === "mask" ? "Mặt nạ: hóa thân thành NPC như XOYO. " : ""}</span>
        <button type="button" class="jnt-btn" data-act="an" data-v="${an ? 0 : 1}" ${!mac || this.busy ? "disabled" : ""}>${an ? "Hiện" : "Ẩn"} ${o.n.toLowerCase()} XOYO</button>
        <button type="button" class="jnt-btn jnt-rst" data-act="coi" ${!mac || this.busy ? "disabled" : ""}>Cởi ${o.n.toLowerCase()}</button>`;
    } else {
      const cs = S.cs || {}, B = this.bxh;
      const bang = (L) => (L && L.length ? `<table class="xnt-bang"><tr><th>#</th><th>Nhân vật</th><th>Mị Lực</th><th>Danh Vọng</th></tr>${L.map((r, i) => `<tr${r.ten === h.name ? ' class="toi"' : ""}><td>${r.hang || i + 1}</td><td>${esc(r.ten)}</td><td>${so(r.mi)}</td><td>${so(r.dv)}</td></tr>`).join("")}</table>` : "<i>Chưa có ai</i>");
      R.innerHTML = `<div class="xnt-mi">
        <div><b>Mị Lực</b> ${so(S.mi)} — bậc ${S.capMi | 0}/${this.X.charmLv.length}: Sinh lực tối đa +${so(cs.hp)}, Nội lực tối đa +${so(cs.mp)}</div>
        <div><b>Danh Vọng</b> ${so(S.dv)} — bậc ${S.capDv | 0}/${this.X.renownLv.length}: Kháng hút +${cs.khangHut | 0}%, Hiệu quả kỹ năng +${cs.kyNang | 0}%, Bỏ qua kháng +${cs.boQuaKhang | 0}% <i>(bản Node chưa có chỉ số này)</i></div>
        <div class="xnt-nho">Mị Lực / Danh Vọng = tổng của mọi ngoại trang XOYO còn hạn. Mỗi 0 giờ thứ Hai chốt bảng tuần: 10 hạng đầu nhận huân chương tới thứ Hai sau.</div>
        <h4>Tuần này${B ? " (từ " + B.tuan.split("-").reverse().join("/") + ")" : ""}</h4>${B ? bang(B.nay) : "<i>Đang tải…</i>"}
        <h4>Tuần trước — nhận huân chương</h4>${B ? bang(B.truoc) : ""}</div>`;
      F.innerHTML = `<button type="button" class="jnt-btn" data-act="trang" data-v="mi">Làm mới bảng</button>`;
    }
    giuCuon();
  },
  _tenSel() {
    const s = this.sel; if (!s) return ""; const X = this.X;
    if (s.t === "item") { const i = X.items.find((x) => x.p === s.p); return i ? i.n : ""; }
    const L = s.t === "ngua" ? X.horses : s.t === "halo" ? X.halos : X.config, x = L.find((y) => y.id === s.id); return x ? x.n : "";
  },

  _anim() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._t0 = performance.now();
    const step = (now) => {
      if (!this.el || !this.el.classList.contains("on")) { this._raf = 0; return; }
      const cv = this.el.querySelector(".jnt-cv"), P = this.api && this.api.P;
      if (cv && P && P.jx && this._look) {
        const ctx = cv.getContext("2d");
        // nét (anh Khoai 11/12 "xem trước mờ, nhòe"): tấm vẽ đúng số điểm ảnh thật của màn hình (devicePixelRatio) + phóng nguyên lần, không nội suy
        const dpr = window.devicePixelRatio || 1, B = Math.round(240 * dpr);
        if (cv.width !== B) { cv.width = B; cv.height = B; cv.style.width = "240px"; cv.style.height = "240px"; }
        const sc = Math.max(1, Math.round(2 * dpr));
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.save(); ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(B / 2), Math.round(((this.ride ? 186 : 176) / 240) * B)); ctx.scale(sc, sc);
        ctx.fillStyle = "rgba(255,213,74,0.12)"; ctx.beginPath(); ctx.ellipse(0, 2, 34, 12, 0, 0, Math.PI * 2); ctx.fill();
        const t = (now - this._t0) / 1000, fx = this._fx || {};
        if (fx.halo) DanhHieu.drawGfx(ctx, fx.halo, 0, 0, -78, t, "foot");
        let ve = false;
        if (fx.mask && P.npc && P.npc.type(fx.mask)) ve = !!P.npc.draw(ctx, fx.mask, { act: "stand1", dir: this.dir, t, x: 0, y: 0 });
        if (!ve) P.jx.draw(ctx, this._look, { act: "NormalStand1", dir: this.dir, t: t % 1.2, duration: 1.2, x: 0, y: 0, alpha: 1, shadow: true });
        if (fx.halo) DanhHieu.drawGfx(ctx, fx.halo, 0, 0, -78, t, "over");
        if (fx.medal) DanhHieu.drawGfx(ctx, fx.medal, 0, 0, -60, t, "over");
        ctx.restore();
      }
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  },
};
