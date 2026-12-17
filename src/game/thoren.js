// Cửa sổ Thợ Rèn 100% chuẩn JX1 PC (ÖýÔì×°±¸½çÃæ.ini + ÖýÔì_¿óÊ¯ºÏ³É.ini + ÖýÔì_¿óÊ¯ÌáÈ¡.ini)
// Dùng ảnh nền gốc trích trực tiếp từ CLIEN_ACEV5/spr/ui3/tho_ren/*.spr (432×293 & 424×233):
//   - Tab 1: Chế Phôi   (equip_compound.lua — 10.000 lượng)
//   - Tab 2: Luyện HT   (xuanjing_compound.lua — 1.000 lượng)
//   - Tab 3: Hút Dòng   (magic_distill.lua — 5.000 lượng)
//   - Tab 4: Khảm Tím   (equip_enchase.lua — 10.000 lượng)
// Hỗ trợ: chuột phải từ hành trang F4 tự đặt vào ô, bấm ô trống chọn nhanh (cảm ứng iPad/iPhone), rê chuột xem tooltip chuẩn.
import { ItemDB } from "./itemdb.js";
import { itemTipHtml } from "./itemtip.js";
import { laCamUng } from "./dienthoai.js";
import { XoyoUi } from "./xoyoui.js";

const HT_KEY = "ace:ms:147";
const NK_KEYS = [null, "ace:ms:149", "ace:ms:150", "ace:ms:151", "ace:ms:152", "ace:ms:153", "ace:ms:154"];
const KT_KEYS = [null, "ace:ms:200", "ace:ms:201", "ace:ms:202", "ace:ms:203", "ace:ms:204", "ace:ms:205"];
const DA_KEYS = {
  lam: ["qk:238", "ace:qk:238"],
  tu: ["qk:239", "ace:qk:239"],
  luc: ["qk:240", "ace:qk:240"],
  thbt: ["qk:353", "ace:qk:353"],
};
const POS_LBL = [null, "Hiện 1", "Ẩn 1", "Hiện 2", "Ẩn 2", "Hiện 3", "Ẩn 3"];
const HE_TEN = ["Kim", "Mộc", "Thủy", "Hỏa", "Thổ"];
const TAB_DEF = [
  { id: "phoi", label: "Chế Phôi", bg: "assets/ui/win/thoren/frame_lay_thuoc_tinh.png", btn: "Chế Phôi" },
  { id: "ht",   label: "Luyện HT", bg: "assets/ui/win/thoren/frame_luyen_huyen_tinh.png", btn: "Tinh Luyện" },
  { id: "hut",  label: "Hút Dòng", bg: "assets/ui/win/thoren/frame_lay_thuoc_tinh.png", btn: "Trích Xuất" },
  { id: "kham", label: "Khảm Tím", bg: "assets/ui/win/thoren/frame_lay_thuoc_tinh.png", btn: "Khảm Nạm" },
];

const S = 1.25; // Phóng 1.25× (540×366) cho thoáng, sắc nét trên PC & iPad
const px = (v) => Math.round(v * S);

const CSS = `
#ace-tr-win{
  position:fixed;left:calc(50% - 270px);top:calc(50% - 183px);width:540px;height:366px;z-index:11400;
  display:none;user-select:none;font-family:Tahoma,Arial,sans-serif;font-size:12px;color:#e6ffc2;
  background:url("assets/ui/win/thoren/frame_all.png") no-repeat 0 0 / 540px 366px;
  box-shadow:0 16px 42px rgba(0,0,0,.84);border-radius:3px;
  transform-origin:0 0;touch-action:manipulation;
}
#ace-tr-win.on{display:block}
#ace-tr-drag{
  position:absolute;left:18px;top:3px;width:480px;height:26px;cursor:move;touch-action:none;
  display:flex;align-items:center;justify-content:center;
  background:linear-gradient(90deg,rgba(26,20,12,0) 0%,#261d12 14%,#2d2215 50%,#261d12 86%,rgba(26,20,12,0) 100%);
  font-weight:700;font-size:13px;color:#ffe699;text-shadow:0 1px 2px #000;letter-spacing:.4px;
}
#ace-tr-close{
  position:absolute;left:507px;top:5px;width:26px;height:26px;border:none;padding:0;cursor:pointer;
  background:url("assets/ui/win/thoren/close_btn.png") no-repeat center / 24px 24px;
}
#ace-tr-close:hover{filter:brightness(1.22)}
#ace-tr-tabs{
  position:absolute;left:8px;top:33px;display:flex;gap:4px;height:27px;
}
.ace-tr-tab{
  width:98px;height:26px;border:1px solid #6b5430;border-bottom:none;border-radius:4px 4px 0 0;
  background:linear-gradient(#2e2416,#1b140c);color:#d2be90;font-size:12px;font-weight:700;cursor:pointer;
  padding:0;display:flex;align-items:center;justify-content:center;white-space:nowrap;
  text-shadow:0 1px 1px #000;letter-spacing:.2px;
}
.ace-tr-tab:hover{color:#fff2c6;border-color:#a8864a}
.ace-tr-tab.on{
  background:linear-gradient(#664a22,#3a2710);color:#ffe885;border-color:#d9ab50;
  box-shadow:inset 0 1px 0 rgba(255,238,170,.4);
}
#ace-tr-body{
  position:absolute;left:5px;top:61px;width:530px;height:291px;background-repeat:no-repeat;
  background-position:0 0;background-size:530px 291px;
}
.ace-tr-slot{
  position:absolute;cursor:pointer;box-sizing:border-box;display:flex;align-items:center;justify-content:center;
  border:1px solid transparent;border-radius:2px;transition:border-color .12s, background .12s;overflow:hidden;
}
.ace-tr-slot:hover{border-color:rgba(255,220,115,.9);background:rgba(255,216,110,.12)}
.ace-tr-slot.has{border-color:rgba(205,150,255,.78);background:rgba(36,16,52,.38)}
.ace-tr-slot img{max-width:90%;max-height:90%;pointer-events:none;image-rendering:pixelated}
.ace-tr-slot .tr-tag{
  position:absolute;right:2px;bottom:1px;font-size:10px;font-weight:700;color:#ffe98a;
  text-shadow:0 1px 2px #000,1px 0 2px #000;pointer-events:none;line-height:1;
}
.ace-tr-slot .tr-hint{
  font-size:10px;font-weight:600;color:rgba(236,226,196,.78);text-align:center;line-height:1.2;
  padding:1px 2px;pointer-events:none;text-shadow:0 1px 2px #000;white-space:pre-line;
}
.ace-tr-slot.sm .tr-hint{font-size:9px;letter-spacing:-.2px}
#ace-tr-guide{
  position:absolute;left:320px;top:8px;width:198px;height:238px;overflow-y:auto;padding:6px 8px;box-sizing:border-box;
  font-size:12px;line-height:1.5;color:#e6ffc2;text-shadow:0 1px 1px #103000;
  scrollbar-width:thin;scrollbar-color:#7c6136 transparent;
}
#ace-tr-guide .g-title{color:#ffd96b;font-weight:700;font-size:13px;margin-bottom:6px;padding-bottom:4px;border-bottom:1px solid rgba(210,170,85,.28)}
#ace-tr-guide .g-msg{margin-top:8px;padding:6px 7px;border-radius:3px;font-size:11.5px;line-height:1.42}
#ace-tr-guide .g-ok{background:rgba(26,88,34,.55);border:1px solid #52b55c;color:#c2ffc8}
#ace-tr-guide .g-err{background:rgba(115,24,24,.58);border:1px solid #cf4d4d;color:#ffc0c0}
#ace-tr-guide .g-opt{
  display:block;width:100%;text-align:left;margin:3px 0;padding:4px 6px;font-size:11.5px;cursor:pointer;
  background:rgba(26,20,13,.86);border:1px solid #634d2b;border-radius:3px;color:#dcecff;line-height:1.35;
}
#ace-tr-guide .g-opt:hover{border-color:#dead4e;color:#fff}
#ace-tr-guide .g-opt.on{background:rgba(86,44,122,.78);border-color:#de94ff;color:#f7e0ff;font-weight:700}
#ace-tr-guide .g-opt:disabled{opacity:.45;cursor:not-allowed}
#ace-tr-btns{
  position:absolute;left:320px;top:254px;width:198px;display:flex;gap:8px;justify-content:center;align-items:center;
}
.ace-tr-btn{
  flex:1;height:27px;padding:0 10px;border:1px solid #a88240;border-radius:3px;cursor:pointer;
  background:linear-gradient(#5c4320,#2e200e);color:#ffe88f;font-size:12px;font-weight:700;
  text-shadow:0 1px 1px #000;white-space:nowrap;display:flex;align-items:center;justify-content:center;
}
.ace-tr-btn:hover{filter:brightness(1.18);border-color:#e5bd5e}
.ace-tr-btn:disabled{opacity:.5;cursor:wait}
.ace-tr-btn.sub{background:linear-gradient(#382d20,#1f1811);color:#d4c4a8;border-color:#725d3d}
#ace-tr-pick{
  position:fixed;z-index:11600;min-width:200px;max-width:min(300px,calc(100vw - 16px));max-height:min(240px,calc(100vh - 80px));overflow-y:auto;
  background:rgba(18,14,10,.97);border:1px solid #b59250;border-radius:4px;padding:5px;
  box-shadow:0 10px 28px rgba(0,0,0,.88);display:none;
}
#ace-tr-pick.on{display:block}
.ace-tr-pitem{
  display:flex;align-items:center;gap:7px;width:100%;padding:5px 7px;border:none;border-radius:3px;
  background:transparent;color:#f2e4c4;font-size:12px;text-align:left;cursor:pointer;
}
.ace-tr-pitem:hover{background:rgba(190,148,65,.24);color:#fff}
.ace-tr-pitem img{width:24px;height:24px;object-fit:contain;flex-shrink:0}
#ace-tr-port{z-index:11400}
#ace-tr-port.on #ace-tr-win{position:relative;left:0!important;top:0!important;box-shadow:none;display:block}
#ace-tr-tip{
  position:fixed;z-index:11700;display:none;pointer-events:none;max-width:min(300px,calc(100vw - 16px));
  background:rgba(8,10,14,.95);border:1px solid #967d4c;border-radius:3px;padding:7px 9px;
  font-size:12px;line-height:1.42;box-shadow:0 8px 22px rgba(0,0,0,.88);
}
`;

let _el = null, _portEl = null, _pick = null, _tip = null, _bridge = null, _curScale = 1, _resizeBound = false;
let _tab = "phoi", _busy = false, _msg = null, _state = null;

function fitViewport(center = false) {
  if (!_el) return;
  const isPort = innerHeight > innerWidth && innerWidth < 640 && _el.classList.contains("on");
  if (isPort && !_portEl) {
    _portEl = document.createElement("div");
    _portEl.id = "ace-tr-port";
    _portEl.className = "xo-root";
    document.body.appendChild(_portEl);
    _portEl.addEventListener("click", (e) => { if (e.target === _portEl) ThoRen.close(); });
    XoyoUi.ganDoc(_portEl, _el, 540, 366, { title: "Thợ Rèn — Đồ Tím & Huyền Tinh", cols: ["◀ Ô đồ", "Hướng dẫn & Nút ▶"], onClose: () => ThoRen.close() });
  }
  if (isPort && _portEl) {
    const sizer = _portEl.querySelector(".xo-sizer");
    if (sizer && _el.parentNode !== sizer) sizer.appendChild(_el);
    _portEl.classList.add("on");
    _portEl._co();
    _curScale = 1;
    return;
  }
  if (_portEl) _portEl.classList.remove("on");
  if (_el.parentNode !== document.body) {
    document.body.appendChild(_el);
    _el.style.transformOrigin = "0 0";
  }
  const padX = 10, padY = 10;
  const availW = Math.max(240, innerWidth - padX * 2);
  const availH = Math.max(200, innerHeight - padY * 2);
  const sc = Math.min(1, availW / 540, availH / 366);
  _curScale = sc;
  _el.style.transform = sc < 0.999 ? `scale(${sc.toFixed(4)})` : "";
  const visW = Math.round(540 * sc), visH = Math.round(366 * sc);
  let x = parseFloat(_el.style.left), y = parseFloat(_el.style.top);
  if (center || !Number.isFinite(x) || !Number.isFinite(y)) {
    x = Math.round((innerWidth - visW) / 2);
    y = Math.round((innerHeight - visH) / 2);
  }
  x = Math.max(padX, Math.min(Math.max(padX, innerWidth - visW - padX), x));
  y = Math.max(padY, Math.min(Math.max(padY, innerHeight - visH - padY), y));
  _el.style.left = Math.round(x) + "px";
  _el.style.top = Math.round(y) + "px";
}
// Các ô đang đặt: lưu item.u trong hành trang
let _S = { equip: 0, ht: 0, ore: 0, da: 0, htLv: 0, pos: 1 };

function injectCss() {
  if (document.getElementById("ace-tr-css")) return;
  const s = document.createElement("style");
  s.id = "ace-tr-css";
  s.textContent = CSS;
  document.head.appendChild(s);
}

const getHero = () => (_bridge && _bridge.hero ? _bridge.hero() : null);
const findBag = (u) => {
  const h = getHero();
  return u && h && Array.isArray(h.bag) ? h.bag.find((o) => o && (o.u | 0) === (u | 0)) || null : null;
};
const itemName = (it) => {
  if (!it) return "";
  const x = ItemDB.item(it.k);
  const n = ((x && x.n) || it.k).trim();
  if (it.k === HT_KEY) return `${n} [Cấp ${(it.lv | 0) || 1}]`;
  if (it.op && it.op.ten) return `${it.op.ten} [${POS_LBL[it.op.pos] || "?"} · Cấp ${it.op.lv || 1}]`;
  return n;
};
const daLoaiOf = (k) => {
  for (const [loai, ks] of Object.entries(DA_KEYS)) if (ks.includes(k)) return loai;
  return null;
};
const isBaseEquip = (it) => {
  if (!it || !it.k) return false;
  if (/^ace:(ge|pe|ms|qk|pot|ev):/.test(it.k) || /^(ms|qk|potion|townportal):/.test(it.k)) return false;
  const x = ItemDB.item(it.k);
  return !!(x && !x.thuoc && !x.phu && !x.ktc && x.t >= 0 && x.t <= 9);
};

function hidePick() { if (_pick) _pick.classList.remove("on"); }
function hideTip() { if (_tip) _tip.style.display = "none"; }

function showTip(it, e) {
  if (!_tip || !it) return;
  const h = getHero();
  const T = (_bridge && _bridge.tipCtx && _bridge.tipCtx()) || null;
  if (!T || !T.colors) return;
  _tip.innerHTML = itemTipHtml(T, it, h || {}, { hint: "Bấm / chuột phải: trả về hành trang" });
  _tip.style.display = "block";
  const r = _tip.getBoundingClientRect();
  const x = Math.max(8, Math.min(innerWidth - r.width - 8, e.clientX + 14));
  const y = Math.min(innerHeight - r.height - 8, Math.max(8, e.clientY + 12));
  _tip.style.left = x + "px";
  _tip.style.top = y + "px";
}

function clearSlots() {
  _S = { equip: 0, ht: 0, ore: 0, da: 0, htLv: 0, pos: 1 };
  hidePick(); hideTip();
}

function syncBagExist() {
  if (_S.equip && !findBag(_S.equip)) _S.equip = 0;
  if (_S.ht && !findBag(_S.ht)) _S.ht = 0;
  if (_S.ore && !findBag(_S.ore)) _S.ore = 0;
  if (_S.da && !findBag(_S.da)) _S.da = 0;
}

function candidatesFor(slotName) {
  const h = getHero();
  const bag = (h && h.bag) || [];
  if (slotName === "ht") {
    return bag.filter((o) => o && o.k === HT_KEY).sort((a, b) => ((b.lv | 0) || 1) - ((a.lv | 0) || 1));
  }
  if (slotName === "htGroup") {
    const map = new Map();
    for (const o of bag) {
      if (!o || o.k !== HT_KEY) continue;
      const lv = Math.max(1, Math.min(10, (o.lv | 0) || 1));
      if (lv >= 10) continue;
      if (!map.has(lv)) map.set(lv, { sample: o, lv, n: 0 });
      map.get(lv).n += (o.n || 1);
    }
    return [...map.values()].filter((g) => g.n >= 3).sort((a, b) => b.lv - a.lv);
  }
  if (slotName === "equip") {
    if (_tab === "phoi") return bag.filter((o) => !o.tim && isBaseEquip(o));
    if (_tab === "hut") return bag.filter((o) => !o.tim && isBaseEquip(o) && Array.isArray(o.d) && o.d.length > 0);
    if (_tab === "kham") return bag.filter((o) => o && o.tim && Array.isArray(o.d) && o.d.length < ((o.lo | 0) || 6));
  }
  if (slotName === "ore") {
    if (_tab === "hut") return bag.filter((o) => o && NK_KEYS.includes(o.k));
    if (_tab === "kham") {
      const eq = findBag(_S.equip);
      const nextPos = eq ? (eq.d || []).length + 1 : 0;
      return bag.filter((o) => o && o.op && KT_KEYS.includes(o.k) && (!nextPos || o.op.pos === nextPos));
    }
  }
  if (slotName === "da") {
    return bag.filter((o) => o && !!daLoaiOf(o.k));
  }
  return [];
}

function openPicker(slotName, anchorEl) {
  hidePick();
  if (!_pick) return;
  const list = candidatesFor(slotName);
  _pick.innerHTML = "";
  if (!list.length) {
    const d = document.createElement("div");
    d.style.cssText = "padding:6px 8px;color:#cbb788;font-size:11px";
    d.textContent = slotName === "htGroup" ? "Cần ít nhất 3 Huyền Tinh cùng cấp (1–9) trong túi." : "Không có vật phẩm phù hợp trong hành trang.";
    _pick.appendChild(d);
  } else if (slotName === "htGroup") {
    for (const g of list) {
      const x = ItemDB.item(HT_KEY) || {};
      const btn = document.createElement("button");
      btn.className = "ace-tr-pitem";
      btn.innerHTML = `${x.ic ? `<img src="assets/web/icon/${x.ic}">` : ""}<span>Huyền Tinh cấp <b>${g.lv}</b> → cấp ${g.lv + 1} (có ${g.n})</span>`;
      btn.onclick = () => { _S.htLv = g.lv; _S.ht = g.sample.u; hidePick(); render(); };
      _pick.appendChild(btn);
    }
  } else {
    for (const it of list.slice(0, 20)) {
      const x = ItemDB.item(it.k) || {};
      const btn = document.createElement("button");
      btn.className = "ace-tr-pitem";
      const extra = it.tim ? ` (${(it.d || []).length}/${(it.lo | 0) || 6} dòng)` : (it.s != null && isBaseEquip(it) ? ` (${HE_TEN[it.s | 0] || "?"})` : (it.n > 1 ? ` ×${it.n}` : ""));
      btn.innerHTML = `${x.ic ? `<img src="assets/web/icon/${x.ic}">` : ""}<span>${itemName(it)}${extra}</span>`;
      btn.onclick = () => { placeItem(slotName, it); hidePick(); };
      _pick.appendChild(btn);
    }
  }
  const rect = anchorEl.getBoundingClientRect();
  _pick.classList.add("on");
  const pw = _pick.offsetWidth || 240, ph = _pick.offsetHeight || 180;
  const x = Math.max(8, Math.min(innerWidth - pw - 8, rect.left));
  const preferTop = rect.bottom + 4;
  const y = preferTop + ph > innerHeight - 8 ? Math.max(8, rect.top - ph - 4) : Math.max(8, preferTop);
  _pick.style.left = Math.round(x) + "px";
  _pick.style.top = Math.round(y) + "px";
}

function placeItem(slotName, it) {
  if (!it) return false;
  if (slotName === "equip") {
    _S.equip = it.u;
    if (_tab === "hut" && Array.isArray(it.d) && it.d.length) {
      _S.pos = 1;
      // Tự tìm nguyên khoáng khớp dòng 1 nếu đang có trong túi
      const nk = (getHero()?.bag || []).find((o) => o && o.k === NK_KEYS[1]);
      if (nk) _S.ore = nk.u;
    }
  } else if (slotName === "ht") {
    _S.ht = it.u;
    _S.htLv = Math.max(1, Math.min(10, (it.lv | 0) || 1));
  } else if (slotName === "ore") {
    _S.ore = it.u;
    if (_tab === "hut") {
      const idx = NK_KEYS.indexOf(it.k);
      if (idx >= 1 && idx <= 6) _S.pos = idx;
    }
  } else if (slotName === "da") {
    _S.da = it.u;
  }
  _msg = null;
  render();
  return true;
}

function makeSlot(parent, { left, top, width, height, hint, item, tag, onClick, onClear }) {
  const d = document.createElement("div");
  const isSm = width <= 34;
  d.className = "ace-tr-slot" + (item ? " has" : "") + (isSm ? " sm" : "");
  Object.assign(d.style, { left: px(left) + "px", top: px(top) + "px", width: px(width) + "px", height: px(height) + "px" });
  if (item) {
    const x = ItemDB.item(item.k) || {};
    if (x.ic) {
      const im = document.createElement("img");
      im.src = `assets/web/icon/${x.ic}`;
      d.appendChild(im);
    }
    if (tag) {
      const b = document.createElement("span");
      b.className = "tr-tag";
      b.textContent = tag;
      d.appendChild(b);
    }
    d.onmousemove = (e) => showTip(item, e);
    d.onmouseleave = hideTip;
    d.onclick = (e) => { e.stopPropagation(); hideTip(); onClear && onClear(); };
    d.oncontextmenu = (e) => { e.preventDefault(); e.stopPropagation(); hideTip(); onClear && onClear(); };
  } else {
    if (hint) {
      const sp = document.createElement("span");
      sp.className = "tr-hint";
      sp.textContent = hint;
      d.appendChild(sp);
    }
    d.onclick = (e) => { e.stopPropagation(); onClick && onClick(d); };
  }
  parent.appendChild(d);
  return d;
}

function render() {
  if (!_el) return;
  syncBagExist();
  const def = TAB_DEF.find((t) => t.id === _tab) || TAB_DEF[0];
  _el.querySelectorAll(".ace-tr-tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === _tab));

  const body = _el.querySelector("#ace-tr-body");
  body.style.backgroundImage = `url("${def.bg}")`;
  body.querySelectorAll(".ace-tr-slot").forEach((s) => s.remove());

  const eq = findBag(_S.equip);
  const ht = findBag(_S.ht);
  const ore = findBag(_S.ore);
  const da = findBag(_S.da);
  const guide = body.querySelector("#ace-tr-guide");
  const actBtn = body.querySelector("#ace-tr-act");
  actBtn.textContent = _busy ? "Đang xử lý…" : def.btn;
  actBtn.disabled = _busy;

  if (_tab === "ht") {
    // Tọa độ chuẩn ÖýÔì_¿óÊ¯ºÏ³É.ini: Ore1(97,33,58x54), Ore2(31,143,57x54), Ore3(158,143,58x54), NewOre(98,101,33x33)
    const lv = _S.htLv || (ht ? Math.max(1, (ht.lv | 0) || 1) : 0);
    const cnt = lv ? (getHero()?.bag || []).filter((o) => o && o.k === HT_KEY && ((o.lv | 0) || 1) === lv).reduce((t, o) => t + (o.n || 1), 0) : 0;
    const htShow = lv && cnt >= 3 ? (ht || { k: HT_KEY, lv, n: cnt }) : null;
    const pickHt = (el) => openPicker("htGroup", el);
    const clrHt = () => { _S.ht = 0; _S.htLv = 0; render(); };
    makeSlot(body, { left: 97, top: 33, width: 58, height: 54, hint: "Huyền\nTinh 1", item: htShow, tag: htShow ? `C${lv}` : "", onClick: pickHt, onClear: clrHt });
    makeSlot(body, { left: 31, top: 143, width: 57, height: 54, hint: "Huyền\nTinh 2", item: htShow, tag: htShow ? `C${lv}` : "", onClick: pickHt, onClear: clrHt });
    makeSlot(body, { left: 158, top: 143, width: 58, height: 54, hint: "Huyền\nTinh 3", item: htShow, tag: htShow ? `C${lv}` : "", onClick: pickHt, onClear: clrHt });
    makeSlot(body, { left: 98, top: 101, width: 33, height: 33, hint: htShow ? `C${lv + 1}` : "Kết\nquả", item: null });
    const BASE_RATES = [0, 100, 100, 95, 90, 85, 80, 75, 70, 65];
    const rate = lv ? Math.min(100, (BASE_RATES[lv] || 65) + (da ? 15 : 0)) : 0;
    guide.innerHTML =
      `<div class="g-title">Luyện Huyền Tinh</div>` +
      `Đặt <b>3 Huyền Tinh</b> cùng cấp (1–9) để hợp thành 1 viên cấp cao hơn.<br>` +
      `• Phí: <b style="color:#ffd86b">1.000 lượng</b><br>` +
      (htShow ? `• Đang chọn: <b>Cấp ${lv}</b> (có ${cnt} viên)<br>• Tỷ lệ thành công: <b style="color:#7eff8c">${rate}%</b><br>` : `• Bấm vào 1 trong 3 ô hoặc chuột phải Huyền Tinh trong túi F4.<br>`) +
      (_msg ? `<div class="g-msg ${_msg.ok ? "g-ok" : "g-err"}">${_msg.text}</div>` : "");
  } else {
    // Tọa độ chuẩn ÖýÔì_¿óÊ¯ÌáÈ¡.ini (tự scale 1.25× qua px()): BigBox(35,58,56x111), SmallBox1(109,64,27x27), SmallBox2(112,141,27x27), ItemBox(155,60,55x112)
    const eqHint = _tab === "phoi" ? "Đồ Trắng\n/ Xanh" : _tab === "hut" ? "Đồ Xanh" : "Phôi\nĐồ Tím";
    const oreHint = _tab === "phoi" ? "" : _tab === "hut" ? "N.Kh" : "Khoáng";
    makeSlot(body, { left: 35, top: 58, width: 56, height: 111, hint: eqHint, item: eq, tag: eq && eq.tim ? `${(eq.d || []).length}/${(eq.lo | 0) || 6}` : "", onClick: (el) => openPicker("equip", el), onClear: () => { _S.equip = 0; render(); } });
    makeSlot(body, { left: 109, top: 64, width: 27, height: 27, hint: "HT", item: ht, tag: ht ? `C${(ht.lv | 0) || 1}` : "", onClick: (el) => openPicker("ht", el), onClear: () => { _S.ht = 0; render(); } });
    if (_tab !== "phoi") {
      makeSlot(body, { left: 112, top: 141, width: 27, height: 27, hint: oreHint, item: ore, tag: ore && ore.op ? `D${ore.op.pos}` : (ore ? `D${NK_KEYS.indexOf(ore.k)}` : ""), onClick: (el) => openPicker("ore", el), onClear: () => { _S.ore = 0; render(); } });
    }
    if (_tab === "kham") {
      makeSlot(body, { left: 155, top: 60, width: 55, height: 112, hint: "Đá phụ\n(tùy chọn)", item: da, tag: da ? "×1" : "", onClick: (el) => openPicker("da", el), onClear: () => { _S.da = 0; render(); } });
    }

    if (_tab === "phoi") {
      const htLv = ht ? Math.max(1, (ht.lv | 0) || 1) : 0;
      const SLOT_R = { 1: "1–2", 2: "1–3", 3: "2–4", 4: "2–4", 5: "3–5", 6: "3–5", 7: "4–6", 8: "4–6", 9: "5–6", 10: "6 (chắc)" };
      guide.innerHTML =
        `<div class="g-title">Chế Tạo Phôi Đồ Tím</div>` +
        `Đặt <b>Trang bị Trắng/Xanh</b> vào ô lớn + <b>Huyền Tinh</b> vào ô trên.<br>` +
        `• Phí: <b style="color:#ffd86b">10.000 lượng</b><br>` +
        (htLv ? `• HT cấp ${htLv}: ra <b style="color:#d88cff">${SLOT_R[htLv]} lỗ</b><br>` : `• HT cấp 10 chắc chắn ra <b>6 lỗ</b>.<br>`) +
        `• Chuột phải món trong túi F4 để đặt nhanh.` +
        (_msg ? `<div class="g-msg ${_msg.ok ? "g-ok" : "g-err"}">${_msg.text}</div>` : "");
    } else if (_tab === "hut") {
      let html = `<div class="g-title">Hút Thuộc Tính Đồ Xanh</div>` +
        `Phí: <b style="color:#ffd86b">5.000 lượng</b> (tiêu thụ Đồ Xanh + Nguyên Khoáng + HT).<br>`;
      if (eq && Array.isArray(eq.d) && eq.d.length) {
        html += `<div style="margin-top:4px;color:#ffe680">Chọn dòng cần trích:</div>`;
        const stItem = _state && Array.isArray(_state.dsDo) ? _state.dsDo.find((d) => d.u === eq.u) : null;
        eq.d.forEach((r, idx) => {
          const p = idx + 1;
          const meta = stItem && stItem.dong ? stItem.dong[idx] : null;
          const ok = meta ? meta.ok : true;
          const ten = (meta && meta.ten) || r[0];
          html += `<button type="button" class="g-opt${_S.pos === p ? " on" : ""}" data-pos="${p}"${ok ? "" : " disabled"}>D${p} (${POS_LBL[p]}): ${ten} (${r[1]})</button>`;
        });
      } else {
        html += `Đặt <b>Đồ Xanh</b>, <b>Huyền Tinh</b> và <b>Nguyên Khoáng</b> tương ứng dòng 1–6.`;
      }
      if (_msg) html += `<div class="g-msg ${_msg.ok ? "g-ok" : "g-err"}">${_msg.text}</div>`;
      guide.innerHTML = html;
      guide.querySelectorAll(".g-opt").forEach((b) => {
        b.onclick = () => {
          _S.pos = Number(b.dataset.pos) || 1;
          const nk = (getHero()?.bag || []).find((o) => o && o.k === NK_KEYS[_S.pos]);
          _S.ore = nk ? nk.u : 0;
          render();
        };
      });
    } else if (_tab === "kham") {
      const nextPos = eq ? (eq.d || []).length + 1 : 0;
      const maxLo = eq ? Math.max(1, Math.min(6, (eq.lo | 0) || 6)) : 6;
      guide.innerHTML =
        `<div class="g-title">Khảm Nạm Đồ Tím</div>` +
        `Đặt <b>Phôi Tím</b> + <b>Huyền Tinh</b> + <b>Khoáng Thuộc Tính</b> (+ Đá phụ Thủy Tinh tăng +1 cấp dòng).<br>` +
        `• Phí: <b style="color:#ffd86b">10.000 lượng</b><br>` +
        (eq ? `• Tiến độ: <b style="color:#d88cff">${(eq.d || []).length}/${maxLo} dòng</b> · hệ <b>${HE_TEN[eq.s | 0] || "?"}</b><br>• Lỗ kế tiếp: <b style="color:#99f6ff">Dòng ${nextPos} (${POS_LBL[nextPos] || "Đầy"})</b><br>` : "") +
        (_msg ? `<div class="g-msg ${_msg.ok ? "g-ok" : "g-err"}">${_msg.text}</div>` : "");
    }
  }
}

async function submit() {
  if (_busy || !_bridge || !_bridge.khamNam) return;
  syncBagExist();
  let body = null;
  if (_tab === "ht") {
    if (!_S.htLv) return (_msg = { ok: 0, text: "Hãy chọn cấp Huyền Tinh (cần ít nhất 3 viên cùng cấp)!" }, render());
    body = { viec: "ep-ht", lv: _S.htLv };
  } else if (_tab === "phoi") {
    if (!_S.equip) return (_msg = { ok: 0, text: "Hãy đặt Trang bị Trắng/Xanh vào ô lớn!" }, render());
    if (!_S.ht) return (_msg = { ok: 0, text: "Hãy đặt Huyền Tinh vào ô phía trên!" }, render());
    body = { viec: "phoi-tim", u: _S.equip, htU: _S.ht };
  } else if (_tab === "hut") {
    if (!_S.equip) return (_msg = { ok: 0, text: "Hãy đặt Đồ Xanh vào ô lớn!" }, render());
    if (!_S.ht) return (_msg = { ok: 0, text: "Hãy đặt Huyền Tinh vào ô trên!" }, render());
    if (!_S.ore) return (_msg = { ok: 0, text: `Cần Nguyên Khoáng dòng ${_S.pos} (${POS_LBL[_S.pos]})!` }, render());
    body = { viec: "trich-dong", u: _S.equip, pos: _S.pos, htU: _S.ht };
  } else if (_tab === "kham") {
    if (!_S.equip) return (_msg = { ok: 0, text: "Hãy đặt Phôi Đồ Tím vào ô lớn!" }, render());
    if (!_S.ht) return (_msg = { ok: 0, text: "Hãy đặt Huyền Tinh vào ô trên!" }, render());
    if (!_S.ore) return (_msg = { ok: 0, text: "Hãy đặt Khoáng Thạch Thuộc Tính vào ô dưới!" }, render());
    const daIt = findBag(_S.da);
    body = { viec: "kham-tim", u: _S.equip, ktU: _S.ore, htU: _S.ht, ...(daIt ? { daPhu: daLoaiOf(daIt.k) } : {}) };
  }
  _busy = true; render();
  try {
    const r = await _bridge.khamNam(body);
    _msg = { ok: 1, text: (r && r.msg) || "Thành công!" };
    if (_tab === "hut" || _tab === "phoi") { _S.equip = 0; _S.ore = 0; }
    else if (_tab === "kham") { _S.ore = 0; _S.da = 0; }
    await refreshState();
  } catch (e) {
    _msg = { ok: 0, text: (e && e.message) || "Thao tác thất bại!" };
  } finally {
    _busy = false;
    render();
  }
}

async function refreshState() {
  if (!_bridge || !_bridge.khamState) return;
  try { _state = await _bridge.khamState(); } catch {}
}

function build() {
  if (_el) return;
  injectCss();
  _el = document.createElement("div");
  _el.id = "ace-tr-win";
  _el.innerHTML =
    `<div id="ace-tr-drag">Thợ Rèn — Chế Tạo & Khảm Nạm Đồ Tím</div>` +
    `<button id="ace-tr-close" type="button" title="Đóng"></button>` +
    `<div id="ace-tr-tabs">${TAB_DEF.map((t) => `<button type="button" class="ace-tr-tab" data-tab="${t.id}">${t.label}</button>`).join("")}</div>` +
    `<div id="ace-tr-body"><div id="ace-tr-guide"></div><div id="ace-tr-btns">` +
    `<button id="ace-tr-act" type="button" class="ace-tr-btn">Thực hiện</button>` +
    `<button id="ace-tr-clr" type="button" class="ace-tr-btn sub">Đặt lại</button>` +
    `</div></div>`;
  document.body.appendChild(_el);

  _pick = document.createElement("div");
  _pick.id = "ace-tr-pick";
  document.body.appendChild(_pick);

  _tip = document.createElement("div");
  _tip.id = "ace-tr-tip";
  document.body.appendChild(_tip);

  document.addEventListener("click", (e) => { if (_pick && _pick.classList.contains("on") && !_pick.contains(e.target)) hidePick(); });

  _el.querySelector("#ace-tr-close").onclick = () => ThoRen.close();
  _el.querySelector("#ace-tr-act").onclick = () => submit();
  _el.querySelector("#ace-tr-clr").onclick = () => { clearSlots(); _msg = null; render(); };
  _el.querySelectorAll(".ace-tr-tab").forEach((b) => {
    b.onclick = () => {
      if (_busy) return;
      _tab = b.dataset.tab;
      clearSlots(); _msg = null;
      render();
    };
  });

  // Kéo cửa sổ theo thanh tiêu đề (chuẩn PC Moveable=1 + cảm ứng iPhone/iPad)
  const drag = _el.querySelector("#ace-tr-drag");
  drag.onpointerdown = (e) => {
    if (e.button && e.button !== 0) return;
    if (_portEl && _portEl.classList.contains("on")) return;
    e.preventDefault();
    const r = _el.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
    const visW = Math.round(540 * _curScale), visH = Math.round(366 * _curScale);
    const pid = e.pointerId;
    try { if (drag.setPointerCapture) drag.setPointerCapture(pid); } catch {}
    const mv = (ev) => {
      if (ev.pointerId !== pid) return;
      _el.style.left = Math.max(4, Math.min(Math.max(4, innerWidth - visW - 4), ev.clientX - ox)) + "px";
      _el.style.top = Math.max(4, Math.min(Math.max(4, innerHeight - visH - 4), ev.clientY - oy)) + "px";
    };
    const up = (ev) => {
      if (ev && ev.pointerId !== pid) return;
      removeEventListener("pointermove", mv);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
    addEventListener("pointermove", mv);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  };
  if (!_resizeBound) {
    _resizeBound = true;
    addEventListener("resize", () => { if (_el && _el.classList.contains("on")) fitViewport(false); });
  }
}

export const ThoRen = {
  init(bridge) { _bridge = bridge; },
  get isOpen() { return !!(_el && _el.classList.contains("on")); },
  async open(tab = "phoi") {
    build();
    _tab = TAB_DEF.some((t) => t.id === tab) ? tab : "phoi";
    clearSlots(); _msg = null;
    _el.classList.add("on");
    fitViewport(true);
    if (_bridge && _bridge.openBag && !laCamUng() && innerWidth >= 1160) {
      _bridge.openBag();
      requestAnimationFrame(() => { try { if (_bridge.xepTui) _bridge.xepTui(_el); } catch {} }); // song song với túi F4 (anh Khoai 11/12)
    }
    await refreshState();
    render();
  },
  close() {
    if (_el) _el.classList.remove("on");
    if (_portEl) _portEl.classList.remove("on");
    clearSlots();
  },
  // Nhận chuột phải từ Hành trang F4 (giống hệt _khamThem của khung Thủy Tinh)
  onBagRightClick(it) {
    if (!this.isOpen || _busy || !it) return false;
    if (it.k === HT_KEY) {
      if (_tab === "ht") {
        const lv = Math.max(1, (it.lv | 0) || 1);
        if (lv >= 10) return false;
        _S.htLv = lv; _S.ht = it.u; _msg = null; render(); return true;
      }
      return placeItem("ht", it);
    }
    if (_tab === "hut" && NK_KEYS.includes(it.k)) return placeItem("ore", it);
    if (_tab === "kham" && it.op && KT_KEYS.includes(it.k)) return placeItem("ore", it);
    if (_tab === "kham" && daLoaiOf(it.k)) return placeItem("da", it);
    if (_tab === "phoi" && !it.tim && isBaseEquip(it)) return placeItem("equip", it);
    if (_tab === "hut" && !it.tim && isBaseEquip(it) && Array.isArray(it.d) && it.d.length) return placeItem("equip", it);
    if (_tab === "kham" && it.tim) return placeItem("equip", it);
    return false;
  },
};
