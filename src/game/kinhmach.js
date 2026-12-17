// Hệ thống Kinh Mạch thống nhất trong Nhân vật (F3 > Kinh mạch, 314×356) — gộp 8 mạch gốc + 4 mạch mở rộng + Khí Doanh Đan Điền + Hỗ đổi (14/12/2026)
// Hình huyệt đạo từ XOYO (\spr\ui4\主界面\经脉系统\经脉点.spr -> assets/web/ui/xoyo/6b75708b13.png, 12×12×2 khung), tọa độ huyệt từ kinhmachmr.js.
// 8 mạch gốc gọi POST /api/kinh-mach; 4 mạch mở rộng, Khí doanh, Hỗ đổi gọi POST /api/viem-de { hd: "kmr", ui: 1 }.

import { Net } from "./net.js";
import { ItemDB } from "./itemdb.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const so = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
const DOT_PNG = "assets/web/ui/xoyo/6b75708b13.png";

// Tọa độ XOYO gốc [x, y, bên chữ 0 trái / 1 phải] cho đủ 12 mạch (kinhmachmr.js DIEM[0..11])
const DIEM_XOYO = [
  [[175,18,0],[181,38,1],[180,58,1],[198,80,1],[191,98,1],[177,116,1],[161,138,0],[166,158,0],[171,178,0],[180,198,0],[190,218,1],[185,238,1],[175,258,1],[161,278,0],[156,298,0],[161,320,1]],
  [[161,18,1],[161,38,0],[161,58,1],[161,78,0],[161,98,1],[161,118,0],[161,138,1],[161,158,0],[161,178,1],[161,198,0],[161,218,1],[161,238,0],[161,258,1],[161,278,0],[161,298,1],[161,320,0]],
  [[176,20,1],[170,40,0],[160,60,0],[155,78,1],[152,96,0],[147,113,1],[142,132,0],[137,150,1],[140,168,0],[142,188,1],[145,203,0],[148,219,1],[151,238,0],[154,257,1],[151,276,0],[148,295,1]],
  [[218,120,1],[214,95,1],[204,75,1],[186,63,1],[166,63,0],[149,75,0],[153,105,0],[135,122,0],[132,145,0],[135,168,0],[139,191,0],[147,210,0],[165,228,1],[182,213,1],[185,193,1],[182,173,1]],
  [[176,20,1],[178,40,0],[176,60,0],[170,78,1],[160,96,0],[155,113,1],[147,132,0],[142,150,1],[155,168,0],[167,188,1],[175,203,0],[170,219,1],[165,238,0],[160,257,1],[160,276,0],[160,295,1]],
  [[163,45,0],[176,55,1],[168,70,0],[160,85,1],[150,100,0],[147,122,1],[143,138,0],[142,160,1],[149,178,0],[156,196,1],[163,216,0],[170,236,1],[165,256,0],[160,276,1],[155,296,0],[155,315,1]],
  [[180,28,1],[189,51,1],[180,69,1],[164,58,0],[158,78,0],[153,103,0],[139,123,0],[159,130,1],[159,153,0],[155,177,1],[153,198,0],[150,216,1],[144,238,0],[140,256,1],[142,279,0],[150,300,1]],
  [[191,38,1],[176,18,1],[156,25,0],[161,48,0],[178,68,1],[168,78,0],[188,98,0],[175,120,1],[158,142,0],[168,172,1],[173,200,0],[170,230,1],[161,258,0],[161,278,1],[155,298,0],[161,320,1]],
  [[125,36,0],[122,70,0],[152,59,1],[155,85,0],[167,108,0],[185,72,1],[212,89,1],[220,107,1],[195,122,1],[174,138,1],[148,146,0],[170,162,1],[144,238,0],[140,256,1],[142,279,0],[150,300,1]],
  [[125,36,0],[118,83,0],[152,59,0],[175,38,1],[192,52,1],[205,68,1],[213,89,1],[220,110,1],[190,120,0],[170,137,1],[173,158,0],[168,181,1],[165,238,0],[160,257,1],[160,276,0],[160,295,1]],
  [[193,86,1],[178,72,1],[166,88,0],[169,105,0],[170,123,1],[157,136,0],[140,149,0],[140,169,1],[149,186,0],[155,206,1],[152,230,0],[139,251,1],[161,258,0],[161,278,1],[155,298,0],[161,320,1]],
  [[172,44,0],[184,62,1],[180,82,0],[167,96,1],[156,116,0],[161,137,1],[174,154,0],[182,175,1],[185,197,0],[188,220,1],[184,245,0],[175,268,1],[165,256,0],[160,276,1],[155,296,0],[155,315,1]],
];

// Ánh xạ tọa độ XOYO (vùng nhân vật x ~ 115..220, y ~ 18..320) vào khung đồ hình F3 211×245
const toF3 = (px, py, side) => [
  Math.max(44, Math.min(162, Math.round(104 + (px - 166) * 0.96))),
  Math.max(27, Math.min(234, Math.round(27 + (py - 18) * (202 / 302)))),
  side,
];
const MERIDIAN_PATHS = Object.fromEntries(DIEM_XOYO.map((arr, idx) => [idx + 1, arr.map(([x, y, s]) => toF3(x, y, s))]));

// 8 điểm Khí Doanh Đan Điền quanh trung tâm Đan Điền trên khung F3 211×245
const THO_F3 = [
  [84, 52], [116, 52], [139, 75], [139, 107],
  [116, 130], [84, 130], [61, 107], [61, 75],
];

const TEN_FULL = [
  "Đốc Mạch", "Nhâm Mạch", "Xung Mạch", "Đới Mạch",
  "Âm Duy Mạch", "Dương Duy Mạch", "Âm Khiêu Mạch", "Dương Khiêu Mạch",
  "Thủ Tam Âm", "Thủ Tam Dương", "Túc Tam Âm", "Túc Tam Dương",
];
const SHORT_NAME = {
  1: "Đốc Mạch", 2: "Nhâm Mạch", 3: "Xung Mạch", 4: "Đới Mạch",
  5: "Âm Duy", 6: "Dương Duy", 7: "Âm Khiêu", 8: "Dương Khiêu",
  9: "Thủ T.Âm", 10: "Thủ T.Dương", 11: "Túc T.Âm", 12: "Túc T.Dương",
};

export const KinhMach = {
  host: null, // phần tử container gắn bên trong trang meridian của F3 (314×356)
  on: false,
  api: null,
  km: null,   // { levels: [8], chanNguyen, maxCN, hoMachDon, refundCN, refundHMD }
  kmr: null,  // uiData từ may-chu/kinh-mach-mr.js
  selM: 1,    // 1..12
  inspectLv: 0, // 0 = tự trỏ huyệt kế tiếp, 1..max = đang chọn xem huyệt cụ thể
  kd: false,    // đang xem Khí Doanh Đan Điền
  showTotals: false,
  showReset: false,
  showDoi: false,
  msg: "",
  okFlash: 0,
  busy: false,

  init(api) {
    this.api = api;
  },

  mount(pageEl) {
    if (!pageEl) return;
    for (const ch of pageEl.children) {
      if (!ch.classList.contains("akm-f3")) ch.style.display = "none";
    }
    let root = pageEl.querySelector(".akm-f3");
    if (!root) {
      root = document.createElement("div");
      root.className = "akm-f3";
      pageEl.appendChild(root);
    }
    this.host = root;
  },

  calcRefund(levels, spent) {
    const merData = ItemDB.meridian || {};
    const merList = merData.meridians || [];
    const costs = merData.costs || [];
    let cn = 0, hmd = 0;
    for (let idx = 0; idx < 8; idx++) {
      const lvMax = Math.max(0, Math.min(16, (levels && levels[idx]) | 0));
      if (!lvMax) continue;
      const mDef = merList.find((m) => m.id === idx + 1);
      for (let lv = 0; lv < lvMax; lv++) {
        const node = mDef && mDef.nodes && mDef.nodes[lv];
        const costCN = (node && node.costCN) || costs[lv] || costs[Math.floor(lv / 4)] || 1000;
        const costHMD = (node && node.costHMD) || (merData.costsHMD && merData.costsHMD[lv]) || Math.round(costCN / 10);
        cn += costCN;
        hmd += costHMD;
      }
    }
    return {
      cn: Math.max(cn, (spent && spent.cn | 0) || 0),
      hmd: Math.max(hmd, (spent && spent.hmd | 0) || 0),
    };
  },

  fallbackKmr() {
    const h = (this.api && this.api.hero && this.api.hero()) || {};
    const ace = h.ace || {};
    const p5 = ace.p5 && ace.p5.kmr ? ace.p5.kmr : {};
    const goc = Array.isArray(ace.meridian) && ace.meridian.length === 8 ? ace.meridian.slice() : [0, 0, 0, 0, 0, 0, 0, 0];
    const day = 16;
    return {
      mo: p5.mo ? 1 : 0,
      lv: Array.isArray(p5.lv) && p5.lv.length === 4 ? p5.lv.slice() : [0, 0, 0, 0],
      goc,
      day,
      gocDay: goc.every((v) => (v | 0) >= day),
      L: h.fac ? Math.min(...goc) : 0,
      fac: !!h.fac,
      hn: p5.hn | 0,
      dmd: p5.dmd | 0,
      cn: ace.chanNguyen | 0,
      hmd: ace.hoMachDon | 0,
      kd: p5.kd || 0,
      kdGoi: [{ ngay: 1, cn: 150, hmd: 15, hn: 150, dmd: 15 }, { ngay: 7, cn: 1000, hmd: 100, hn: 1000, dmd: 100 }, { ngay: 30, cn: 4000, hmd: 400, hn: 4000, dmd: 400 }],
      maxNgay: 30,
      he: "—", heKhac: "—", tang: 15, giam: 30,
      doiCn: 5, doiHmd: 5, hnNgay: p5.hnNgay | 0, hnNgayMax: 0,
      tg: [], bang: [], mach: [],
    };
  },

  refreshFromHero() {
    const h = this.api && this.api.hero && this.api.hero();
    if (!h) return;
    const ace = h.ace || {};
    const levels = Array.isArray(ace.meridian) && ace.meridian.length === 8 ? ace.meridian.slice() : [0, 0, 0, 0, 0, 0, 0, 0];
    const refund = this.calcRefund(levels, ace.meridianSpent);
    this.km = {
      levels,
      chanNguyen: ace.chanNguyen | 0,
      maxCN: (this.km && this.km.maxCN) || 1000000,
      hoMachDon: ace.hoMachDon | 0,
      refundCN: refund.cn,
      refundHMD: refund.hmd,
    };
    if (!this.kmr) this.kmr = this.fallbackKmr();
    if (this.on) this.render();
  },

  async goi(viec, body = {}) {
    if (this.busy) return null;
    const h = this.api && this.api.hero && this.api.hero();
    if (!h) return null;
    this.busy = true;
    try {
      const r = await Net.call("POST", "kinh-mach", { o: h.slot | 0, viec, ...body });
      if (r && r.km) this.km = r.km;
      if (r && (r.nv || r.tui) && this.api.sync) this.api.sync(r);
      if (r && r.msg) {
        this.msg = r.msg;
        this.okFlash = r.success ? 1 : 0;
        if (this.api.toast) this.api.toast(r.msg);
      }
      if (viec === "xung-huyet" || viec === "phe-vo-cong") {
        this.inspectLv = 0;
        // Đồng bộ lại trạng thái mở rộng (goc, gocDay, L, tg, cn, hmd)
        Net.viemDe(h.slot | 0, { hd: "kmr", ui: 1, viec: "mo" }).then((j) => {
          if (j && j.kmr) { this.kmr = j.kmr; if (this.on) this.render(); }
        }).catch(() => {});
      }
      if (viec === "phe-vo-cong") this.showReset = false;
      return r;
    } catch (e) {
      this.msg = e.message || "Lỗi kết nối máy chủ";
      return null;
    } finally {
      this.busy = false;
      if (this.on) this.render();
    }
  },

  async goiKmr(viec, body = {}) {
    if (this.busy) return null;
    const h = this.api && this.api.hero && this.api.hero();
    if (!h) return null;
    this.busy = true;
    try {
      const j = await Net.viemDe(h.slot | 0, { hd: "kmr", ui: 1, viec, ...body });
      if (this.api.sync) this.api.sync(j);
      for (const t of j.tin || []) if (this.api.toast) this.api.toast(String(t));
      if (j.msg) {
        this.msg = String(j.msg);
        this.okFlash = 1;
        if (this.api.toast) this.api.toast(String(j.msg));
      }
      if (j.kmr) this.kmr = j.kmr;
      if (viec === "xung" || viec === "moKm") this.inspectLv = 0;
      return j;
    } catch (e) {
      this.msg = e.message || "Lỗi kết nối máy chủ";
      this.okFlash = 0;
      if (e.ma !== "het-phien" && this.api.toast) this.api.toast(e.message);
      return null;
    } finally {
      this.busy = false;
      if (this.on) this.render();
    }
  },

  // Mở từ NPC Kinh Mạch Đại Sư / bảng nhiệm vụ "vd:kmr" -> đồng bộ thẳng vào F3 > Kinh mạch
  openFromKmr(kmrData) {
    if (kmrData) this.kmr = kmrData;
    if (this.selM < 9) this.selM = 9;
    this.kd = false;
    this.showTotals = false;
    this.showReset = false;
    this.showDoi = false;
    this.inspectLv = 0;
    this.msg = "";
    if (this.api && this.api.showF3Meridian) this.api.showF3Meridian();
  },

  async openInF3(pageEl) {
    if (pageEl) this.mount(pageEl);
    this.on = true;
    this.msg = "";
    this.inspectLv = 0;
    this.showReset = false;
    this.refreshFromHero();
    this.render();
    const h = this.api && this.api.hero && this.api.hero();
    await Promise.all([
      this.goi("xem"),
      h ? Net.viemDe(h.slot | 0, { hd: "kmr", ui: 1, viec: "mo" }).then((j) => {
        if (j && j.kmr) this.kmr = j.kmr;
      }).catch(() => {}) : Promise.resolve(),
    ]);
    if (this.on) this.render();
  },

  open() {
    if (this.api && this.api.showF3Meridian) return this.api.showF3Meridian();
  },

  close() {
    this.on = false;
  },

  // Huyệt thứ j (0-based) -> vị trí trên MERIDIAN_PATHS[mId]
  ptIndex(mId, j) { return mId <= 8 ? j : Math.round((j * 15) / 11); },

  render() {
    if (!this.host) return;
    const merList = (ItemDB.meridian && ItemDB.meridian.meridians) || [];
    const km = this.km || { levels: [0, 0, 0, 0, 0, 0, 0, 0], chanNguyen: 0, maxCN: 1000000, hoMachDon: 0 };
    const kmr = this.kmr || this.fallbackKmr();
    const mId = Math.max(1, Math.min(12, this.selM | 0));
    const isExt = mId >= 9;
    const extMach = isExt ? (kmr.mach && kmr.mach[mId - 9]) || null : null;
    const mDef = !isExt ? (merList.find((m) => m.id === mId) || merList[0]) : null;
    const maxLv = isExt ? 12 : 16;
    const curLv = isExt ? (kmr.mo ? (kmr.lv[mId - 9] | 0) : 0) : (km.levels[mId - 1] | 0);
    const unlocked = !isExt || !!kmr.mo;

    // Chuẩn hóa danh sách huyệt chung giữa mạch gốc và mạch mở rộng
    const nodes = isExt
      ? ((extMach && extMach.huyet) || []).map((x, idx) => ({
          lv: idx + 1, name: x.ten, desc: x.desc, hn: x.hn, dmd: x.dmd, rate: 100,
        }))
      : ((mDef && mDef.nodes) || []).map((nd) => ({
          lv: nd.lv, name: nd.name,
          desc: `${nd.desc} +${nd.attrs && nd.attrs[0] ? nd.attrs[0].v : 0}`,
          costCN: nd.costCN, costHMD: nd.costHMD, rate: nd.rate,
        }));

    const nextNode = unlocked && curLv < maxLv ? nodes[curLv] : null;
    const viewNode = this.inspectLv >= 1 && this.inspectLv <= nodes.length
      ? nodes[this.inspectLv - 1]
      : (nextNode || nodes[nodes.length - 1] || nodes[0] || null);
    const pts = MERIDIAN_PATHS[mId] || MERIDIAN_PATHS[1];

    // Tổng thuộc tính 8 mạch gốc
    const baseTotals = new Map();
    let baseCount = 0;
    for (let i = 0; i < merList.length; i++) {
      const lv = km.levels[i] | 0;
      baseCount += lv;
      for (const nd of merList[i].nodes || []) {
        if (nd.lv > lv) break;
        const val = nd.attrs && nd.attrs[0] ? nd.attrs[0].v : 0;
        if (nd.desc) baseTotals.set(nd.desc, (baseTotals.get(nd.desc) || 0) + val);
      }
    }
    const extCount = (kmr.lv || []).reduce((a, b) => a + (b | 0), 0);

    const canUp = !this.busy && unlocked && !!nextNode && (isExt
      ? ((kmr.hn | 0) >= nextNode.hn && (kmr.dmd | 0) >= nextNode.dmd)
      : (km.chanNguyen >= nextNode.costCN && km.hoMachDon >= nextNode.costHMD));
    const refundCN = km.refundCN != null ? (km.refundCN | 0) : this.calcRefund(km.levels, null).cn;
    const refundHMD = km.refundHMD != null ? (km.refundHMD | 0) : this.calcRefund(km.levels, null).hmd;
    const canReset = !this.busy && (km.levels.some((lv) => (lv | 0) > 0) || refundCN > 0 || refundHMD > 0);
    const kdCon = Math.max(0, (kmr.kd || 0) - Date.now());
    const overlayOpen = this.showReset || this.showTotals || this.showDoi || this.kd;

    // SVG đường nối giữa các huyệt
    let svgLines = "";
    const nodePts = nodes.slice(0, maxLv).map((_, j) => pts[this.ptIndex(mId, j)]).filter(Boolean);
    for (let i = 0; i < nodePts.length - 1; i++) {
      const [x1, y1] = nodePts[i], [x2, y2] = nodePts[i + 1];
      const lv2 = i + 2;
      if (unlocked && lv2 <= curLv) {
        svgLines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ffae24" stroke-width="3.2" stroke-opacity="0.45" stroke-linecap="round" filter="url(#akmGlow)"/>`;
        svgLines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ffe680" stroke-width="1.5" stroke-linecap="round"/>`;
      } else if (unlocked && lv2 === curLv + 1 && curLv > 0) {
        svgLines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#4eff8a" stroke-width="1.6" stroke-dasharray="3 2" stroke-opacity="0.85" stroke-linecap="round"/>`;
      } else {
        svgLines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(165,140,100,0.34)" stroke-width="1" stroke-dasharray="2.5 2.5" stroke-linecap="round"/>`;
      }
    }

    // Nút huyệt đạo bằng ảnh XOYO 经脉点.spr (6b75708b13.png, 12×12 × 2 khung) + nhãn tên huyệt
    let dotHtml = "";
    nodePts.forEach((p, j) => {
      const nd = nodes[j];
      if (!nd) return;
      const done = unlocked && nd.lv <= curLv;
      const isNext = unlocked && nd.lv === curLv + 1;
      const isSel = viewNode && viewNode.lv === nd.lv;
      const [cx, cy, side] = p;
      const tip = `${nd.lv}. ${nd.name} — ${nd.desc}${done ? " (Đã thông)" : isNext ? " (Kế tiếp)" : " (Chưa mở)"}`;
      dotHtml += `<div class="akm-dot${isNext ? " nx" : ""}${isSel ? " sel" : ""}" data-lv="${nd.lv}" title="${esc(tip)}" style="left:${cx - 6}px;top:${cy - 6}px;background:url(${DOT_PNG}) ${done ? -12 : 0}px 0 no-repeat"></div>`;
      if (side) {
        const lx = Math.min(156, cx + 8);
        dotHtml += `<div class="akm-ht${done ? "" : " toi"}" style="left:${lx}px;top:${cy - 5}px;width:${Math.max(30, 209 - lx)}px">${esc(nd.name)}</div>`;
      } else {
        const lw = Math.min(58, Math.max(24, cx - 9));
        dotHtml += `<div class="akm-ht r${done ? "" : " toi"}" style="left:${cx - 7 - lw}px;top:${cy - 5}px;width:${lw}px">${esc(nd.name)}</div>`;
      }
    });

    const curTen = TEN_FULL[mId - 1] || "";
    const viewDone = viewNode && unlocked && viewNode.lv <= curLv;
    const viewNext = viewNode && unlocked && viewNode.lv === curLv + 1;

    this.host.innerHTML = `
      <div class="akm-col-l">
        <button type="button" class="akm-kdbtn${this.kd ? " on" : ""}" data-act="kd" title="Khí Doanh Đan Điền (Ngũ hành tương khắc chi lực)">
          <span>Khí doanh</span>
          <span class="akm-kddot${kdCon > 0 ? " on" : ""}">${kdCon > 0 ? "●" : "○"}</span>
        </button>
        ${Array.from({ length: 12 }, (_, i) => {
          const id = i + 1;
          const ext = id >= 9;
          const max = ext ? 12 : 16;
          const lv = ext ? (kmr.mo ? (kmr.lv[id - 9] | 0) : 0) : (km.levels[i] | 0);
          const on = !overlayOpen && mId === id;
          const lock = ext && !kmr.mo;
          return `<button type="button" class="akm-mbtn${on ? " on" : ""}${ext ? " ext" : ""}${i === 8 ? " sep" : ""}${lock ? " lock" : ""}" data-m="${id}" title="${esc(TEN_FULL[i])} (${lock ? "Chưa mở" : `${lv}/${max}`})">
            <span class="akm-mn">${esc(SHORT_NAME[id])}</span>
            <span class="akm-mlv${lv >= max ? " max" : lock ? " lock" : ""}">${lock ? "🔒" : `${lv}/${max}`}</span>
          </button>`;
        }).join("")}
        <div class="akm-sub-row">
          <button type="button" class="akm-totbtn${this.showTotals ? " on" : ""}" data-act="totals" title="Tổng thuộc tính 12 kinh mạch & Tiến giai">Tổng TT</button>
          <button type="button" class="akm-totbtn${this.showDoi ? " on" : ""}" data-act="doi" title="Chân–Huyền hỗ đổi">Hỗ đổi</button>
        </div>
        <button type="button" class="akm-rstbtn${this.showReset ? " on" : ""}" data-act="reset-ask" ${!canReset ? "disabled" : ""} title="${canReset ? "Reset 8 mạch gốc và hoàn trả đủ Chân Nguyên + Hộ Mạch Đơn" : "Chưa đả thông kinh mạch gốc nào"}">Phế võ công</button>
      </div>

      <div class="akm-stage">
        <div class="akm-hdr">
          <span class="akm-title">${esc(this.kd ? "Khí Doanh Đan Điền" : curTen)}</span>
          <span class="akm-prog">${this.kd ? (kdCon > 0 ? "Đang bật" : "Chưa bật") : isExt && !kmr.mo ? "Chưa mở" : `${curLv}/${maxLv} huyệt`}</span>
        </div>
        ${this.showReset ? `
          <div class="akm-reset">
            <div class="akm-rst-hd"><span>Phế Võ Công (8 Mạch Gốc)</span><button type="button" data-act="reset-no">✕</button></div>
            <div class="akm-rst-body">
              <div class="akm-rst-desc">Reset toàn bộ 8 kinh mạch gốc về <b>0/16</b> và hoàn trả lại đủ:</div>
              <div class="akm-rst-sum">
                <div>Chân Nguyên: <b class="cn">+${so(refundCN)}</b></div>
                <div>Hộ Mạch Đơn: <b class="hmd">+${so(refundHMD)}</b></div>
              </div>
              <div class="akm-rst-btns">
                <button type="button" class="akm-rst-ok" data-act="reset-ok" ${this.busy ? "disabled" : ""}>Xác nhận</button>
                <button type="button" class="akm-rst-no" data-act="reset-no">Hủy</button>
              </div>
            </div>
          </div>
        ` : this.showTotals ? `
          <div class="akm-totals">
            <div class="akm-tot-hd"><span>Tổng Thuộc Tính (12 Mạch)</span><button type="button" data-act="totals">✕</button></div>
            <div class="akm-tot-list">
              <div class="akm-tot-sec">8 Mạch Gốc (${baseCount}/128)</div>
              ${baseTotals.size ? [...baseTotals.entries()].map(([k, v]) => `<div class="akm-tot-row"><span>${esc(k)}</span><b>+${so(v)}</b></div>`).join("") : `<div class="akm-empty">Chưa đả thông mạch gốc.</div>`}
              <div class="akm-tot-sec">4 Mạch Mở Rộng (${kmr.mo ? `${extCount}/48` : "Chưa mở"})</div>
              ${(kmr.bang || []).length ? kmr.bang.map((s) => `<div class="akm-tot-row"><span>${esc(s)}</span></div>`).join("") : `<div class="akm-empty">Chưa có thuộc tính mở rộng.</div>`}
              <div class="akm-tot-sec">Tiến Giai Môn Phái (cấp ${kmr.L | 0}${kmr.fac ? "" : " · chưa nhập phái"})</div>
              ${(kmr.tg || []).length ? kmr.tg.map((s) => `<div class="akm-tot-row"><span>${esc(s)}</span></div>`).join("") : `<div class="akm-empty">Cần nhập phái & thông mạch gốc.</div>`}
              <div class="akm-tot-sec">Khí Doanh Đan Điền</div>
              <div class="akm-tot-row"><span>${kdCon > 0 ? `Lên hệ ${esc(kmr.heKhac)} +${kmr.tang}%, nhận −${kmr.giam}%` : "Chưa kích hoạt"}</span></div>
            </div>
          </div>
        ` : this.showDoi ? this.renderDoi(km, kmr) : this.kd ? this.renderKd(km, kmr, kdCon) : `
          <svg class="akm-svg" viewBox="0 0 211 245" width="211" height="245">
            <defs>
              <filter id="akmGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="2.2" result="b"/>
                <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>
            ${svgLines}
          </svg>
          <div class="akm-dots">${dotHtml}</div>
        `}
      </div>

      <div class="akm-ctrl">
        ${this.renderCtrl({ isExt, unlocked, km, kmr, mId, viewNode, viewDone, viewNext, nextNode, canUp, kdCon })}
      </div>

      <div class="akm-foot">
        <span title="Chân Nguyên">CN <b class="cn">${so(km.chanNguyen)}</b></span>
        <span title="Hộ Mạch Đơn">HMĐ <b class="hmd">${so(km.hoMachDon)}</b></span>
        <span title="Huyền Nguyên">HN <b class="hn">${so(kmr.hn)}</b></span>
        <span title="Định Mạch Đan">ĐMĐ <b class="dmd">${so(kmr.dmd)}</b></span>
      </div>
    `;

    this.host.onclick = (e) => {
      const btn = e.target.closest("[data-act],[data-m],[data-lv]");
      if (!btn) return;
      if (btn.dataset.m) {
        this.selM = +btn.dataset.m;
        this.inspectLv = 0;
        this.kd = false;
        this.showTotals = false;
        this.showReset = false;
        this.showDoi = false;
        this.msg = "";
        this.render();
        return;
      }
      if (btn.dataset.lv) {
        this.inspectLv = +btn.dataset.lv;
        this.render();
        return;
      }
      const act = btn.dataset.act;
      if (act === "kd") {
        this.kd = !this.kd;
        this.showTotals = false; this.showReset = false; this.showDoi = false;
        this.render();
        return;
      }
      if (act === "totals") {
        this.showTotals = !this.showTotals;
        if (this.showTotals) { this.showReset = false; this.showDoi = false; this.kd = false; }
        this.render();
        return;
      }
      if (act === "doi") {
        this.showDoi = !this.showDoi;
        if (this.showDoi) { this.showReset = false; this.showTotals = false; this.kd = false; }
        this.render();
        return;
      }
      if (act === "reset-ask") {
        this.showReset = !this.showReset;
        if (this.showReset) { this.showTotals = false; this.showDoi = false; this.kd = false; }
        this.render();
        return;
      }
      if (act === "reset-no") { this.showReset = false; this.render(); return; }
      if (act === "reset-ok") { this.goi("phe-vo-cong"); return; }
      if (act === "moKm") { this.goiKmr("moKm"); return; }
      if (act === "xung" && nextNode) {
        if (isExt) this.goiKmr("xung", { n: mId - 9 });
        else this.goi("xung-huyet", { mId });
        return;
      }
      if (act === "kdMua") { this.goiKmr("kdMua", { n: +btn.dataset.n }); return; }
      if (act === "doiCn") { this.goiKmr("doiCn", { n: +btn.dataset.n }); return; }
      if (act === "doiHmd") { this.goiKmr("doiHmd", { n: +btn.dataset.n }); return; }
    };
  },

  renderKd(km, kmr, kdCon) {
    const den = new Date(kmr.kd || 0);
    const goc = kmr.goc || km.levels || [];
    const ptsHtml = THO_F3.map(([x, y], i) => {
      const du = (goc[i] | 0) >= (kmr.day || 16);
      return `<div class="akm-dot${du ? " nx" : ""}" title="${esc(TEN_FULL[i])} ${goc[i] | 0}/${kmr.day || 16}" style="left:${x}px;top:${y}px;background:url(${DOT_PNG}) ${du ? -12 : 0}px 0 no-repeat"></div>`;
    }).join("");
    const tt = kdCon > 0
      ? `<span style="color:#7ee07e">Còn đến ${den.getHours()}:${String(den.getMinutes()).padStart(2, "0")} ${den.getDate()}/${den.getMonth() + 1}</span>`
      : `<span style="color:#ff8a6b">Chưa kích hoạt</span>`;
    const goiHtml = (kmr.kdGoi || []).map((g, i) => {
      const can = !this.busy && kmr.gocDay && kdCon <= (kmr.maxNgay || 30) * 864e5 && (kmr.mo
        ? (kmr.hn | 0) >= g.hn && (kmr.dmd | 0) >= g.dmd
        : (km.chanNguyen | 0) >= g.cn && (km.hoMachDon | 0) >= g.hmd);
      const costTip = kmr.mo ? `${so(g.hn)} HN + ${so(g.dmd)} ĐMĐ` : `${so(g.cn)} CN + ${so(g.hmd)} HMĐ`;
      return `<button type="button" class="akm-kdg${can ? " on" : ""}" data-act="kdMua" data-n="${i}" ${can ? "" : "disabled"} title="${esc(costTip)}">${g.ngay} ngày<br><small>${kmr.mo ? `${so(g.hn)}/${so(g.dmd)}` : `${so(g.cn)}/${so(g.hmd)}`}</small></button>`;
    }).join("");
    return `
      <div class="akm-kd-stage">
        ${ptsHtml}
        <div class="akm-kd-center">Đan Điền</div>
        <div class="akm-kd-info">
          <div style="color:#ffd54a;font-weight:bold">Ngũ hành tương khắc chi lực</div>
          <div>Hệ <b>${esc(kmr.he)}</b>: lên hệ <b>${esc(kmr.heKhac)}</b> +${kmr.tang}%, nhận −${kmr.giam}%</div>
          <div>${tt}${kmr.gocDay ? "" : ` · <span style="color:#ff8a6b">Cần 8 mạch ${kmr.day || 16}/16</span>`}</div>
        </div>
        <div class="akm-kd-btns">${goiHtml}</div>
      </div>
    `;
  },

  renderDoi(km, kmr) {
    const cnCo = km.chanNguyen | 0, hmdCo = km.hoMachDon | 0;
    return `
      <div class="akm-totals">
        <div class="akm-tot-hd"><span>Chân–Huyền Hỗ Đổi</span><button type="button" data-act="doi">✕</button></div>
        <div class="akm-doi-body">
          <div class="akm-doi-rule">${kmr.doiCn} Chân Nguyên = 1 Huyền Nguyên · ${kmr.doiHmd} Hộ Mạch Đơn = 1 Định Mạch Đan</div>
          ${!kmr.mo ? `<div class="akm-empty" style="color:#ff8a6b">Cần mở 4 kinh mạch mở rộng trước khi hỗ đổi.</div>` : `
            <div class="akm-doi-sec">Chân Nguyên → Huyền Nguyên (có ${so(cnCo)} CN)</div>
            <div class="akm-doi-row">
              ${[1, 10, 100, 1000].map((q) => {
                const can = !this.busy && cnCo >= q * kmr.doiCn && (!kmr.hnNgayMax || (kmr.hnNgay | 0) + q <= kmr.hnNgayMax);
                return `<button type="button" class="akm-dbtn" data-act="doiCn" data-n="${q}" ${can ? "" : "disabled"} title="${so(q * kmr.doiCn)} Chân Nguyên">+${q} HN</button>`;
              }).join("")}
            </div>
            <div class="akm-doi-sec">Hộ Mạch Đơn → Định Mạch Đan (có ${so(hmdCo)} HMĐ)</div>
            <div class="akm-doi-row">
              ${[1, 10, 100].map((q) => {
                const can = !this.busy && hmdCo >= q * kmr.doiHmd;
                return `<button type="button" class="akm-dbtn" data-act="doiHmd" data-n="${q}" ${can ? "" : "disabled"} title="${so(q * kmr.doiHmd)} Hộ Mạch Đơn">+${q} ĐMĐ</button>`;
              }).join("")}
            </div>
            ${kmr.hnNgayMax > 0 ? `<div class="akm-doi-cap">Hôm nay đã đổi: ${so(kmr.hnNgay)}/${so(kmr.hnNgayMax)} HN</div>` : ""}
          `}
        </div>
      </div>
    `;
  },

  renderCtrl({ isExt, unlocked, km, kmr, viewNode, viewDone, viewNext, nextNode, canUp }) {
    if (this.kd) {
      return `
        <div class="akm-info">
          <div class="akm-nd-name"><span>Khí Doanh Đan Điền</span><span class="akm-tag ${kmr.gocDay ? "next" : "lock"}">Tối đa ${kmr.maxNgay || 30} ngày</span></div>
          <div class="akm-nd-attr">${kmr.mo ? "Tiêu Huyền Nguyên + Định Mạch Đan" : "Tiêu Chân Nguyên + Hộ Mạch Đơn"}</div>
          <div class="akm-nd-cost">${kmr.gocDay ? "Chọn gói 1 / 7 / 30 ngày ở khung trên." : `Cần cả 8 mạch gốc đạt ${kmr.day || 16} tầng.`}</div>
        </div>
        <div class="akm-act-row">
          ${this.msg ? `<div class="akm-msg ${this.okFlash ? "ok" : "err"}" title="${esc(this.msg)}">${esc(this.msg)}</div>` : `<div class="akm-hint">Cộng dồn thời hạn</div>`}
        </div>
      `;
    }
    if (isExt && !unlocked) {
      const goc = kmr.goc || km.levels || [];
      const minGoc = goc.length ? Math.min(...goc.map((v) => v | 0)) : 0;
      const canOpen = !this.busy && !!kmr.gocDay;
      return `
        <div class="akm-info">
          <div class="akm-nd-name"><span>4 Kinh Mạch Mở Rộng</span><span class="akm-tag ${kmr.gocDay ? "next" : "lock"}">${kmr.gocDay ? "Đủ ĐK" : `${minGoc}/${kmr.day || 16}`}</span></div>
          <div class="akm-nd-attr">Điều kiện: 8 mạch gốc đạt <b>${kmr.day || 16}/16</b></div>
          <div class="akm-nd-cost">Hiện: ${goc.join("/")}</div>
        </div>
        <div class="akm-act-row">
          ${this.msg ? `<div class="akm-msg ${this.okFlash ? "ok" : "err"}" title="${esc(this.msg)}">${esc(this.msg)}</div>` : `<div class="akm-hint">Thủ & Túc Tam Âm/Dương</div>`}
          <button type="button" class="akm-xung${canOpen ? " ready" : ""}" data-act="moKm" ${canOpen ? "" : "disabled"}>Mở 4 Mạch</button>
        </div>
      `;
    }
    const costHtml = nextNode
      ? (isExt
        ? `HN: <b class="${(kmr.hn | 0) >= nextNode.hn ? "ok" : "no"}">${so(nextNode.hn)}</b> · ĐMĐ: <b class="${(kmr.dmd | 0) >= nextNode.dmd ? "ok" : "no"}">${so(nextNode.dmd)}</b>`
        : `CN: <b class="${km.chanNguyen >= nextNode.costCN ? "ok" : "no"}">${so(nextNode.costCN)}</b> · HMĐ: <b class="${km.hoMachDon >= nextNode.costHMD ? "ok" : "no"}">${so(nextNode.costHMD)}</b>`)
      : `<b class="ok">Kinh mạch đã viên mãn ${isExt ? "12/12" : "16/16"}!</b>`;

    return `
      ${viewNode ? `
        <div class="akm-info">
          <div class="akm-nd-name">
            <span>${viewNode.lv}. ${esc(viewNode.name)}</span>
            <span class="akm-tag ${viewDone ? "done" : viewNext ? "next" : "lock"}">${viewDone ? "Đã thông" : viewNext ? (isExt ? "100%" : `Tỷ lệ ${viewNode.rate}%`) : "Chưa mở"}</span>
          </div>
          <div class="akm-nd-attr" title="${esc(viewNode.desc)}">${esc(viewNode.desc)}</div>
          <div class="akm-nd-cost">${costHtml}</div>
        </div>
      ` : ""}
      <div class="akm-act-row">
        ${this.msg ? `<div class="akm-msg ${this.okFlash ? "ok" : "err"}" title="${esc(this.msg)}">${esc(this.msg)}</div>` : `<div class="akm-hint">Bấm huyệt để xem</div>`}
        <button type="button" class="akm-xung${canUp ? " ready" : ""}" data-act="xung" ${!nextNode || this.busy ? "disabled" : ""}>${nextNode ? "Xung Huyệt" : "Viên Mãn"}</button>
      </div>
    `;
  },
};
