// Bảng kỹ năng mới F5New — 1:1 bố cục CLIEN_ACEV5/ui/ui3/F5NEW.ini (11 cột mốc × 3 hàng),
// dựng nét HD chuẩn màn hình HiDPI, ấn thẳng biểu tượng chiêu để cộng điểm (+1 / Shift hoặc chuột phải +5),
// kéo >5px xuống thanh 1–9, số + thêm hiển thị màu tím góc trên phải, highlight hỗ trợ chéo (addskilldamage1..6).
import { capChieu, LUYEN } from "./rules.js";

const COLS = ["Căn bản", "Lv10", "Lv20", "Lv30", "Lv40", "Lv50", "Lv60", "Trấn phái", "Lv90", "Lv120", "Lv150"];

// Bảng ánh xạ nhánh build chuẩn F5NEW.ini cho cả 10 môn phái.
const FACTION_BUILDS = {
  0: [ // Thiếu Lâm
    { name: "Quyền Pháp", cols: { 0: [8], 1: [14], 2: [15], 3: [16], 4: [20], 6: [271], 7: [21, 273], 8: [318], 9: [709], 10: [1055] } },
    { name: "Đao Pháp",   cols: { 0: [6], 1: [10], 2: [15], 3: [16], 4: [20], 6: [19],  7: [21, 273], 8: [321], 9: [709], 10: [1057] } },
    { name: "Côn Pháp",   cols: { 0: [4], 1: [10], 2: [15], 3: [16], 4: [20], 6: [11],  7: [21, 273], 8: [319], 9: [709], 10: [1056] } },
  ],
  1: [ // Thiên Vương
    { name: "Đao Pháp",    cols: { 0: [24], 1: [34], 2: [33], 3: [37], 4: [40], 5: [42], 6: [32],  7: [36], 8: [322], 9: [708], 10: [1058] } },
    { name: "Thương Pháp", cols: { 0: [23], 1: [30], 2: [33], 3: [35], 4: [40], 5: [42], 6: [41],  7: [36], 8: [323], 9: [708], 10: [1060] } },
    { name: "Chùy Pháp",   cols: { 0: [26], 1: [29], 2: [33], 3: [31], 4: [40], 5: [42], 6: [324], 7: [36], 8: [325], 9: [708], 10: [1059] } },
  ],
  2: [ // Đường Môn
    { name: "Phi Đao",  cols: { 0: [43], 1: [45], 2: [303], 3: [50],  4: [48], 6: [249], 7: [48],  8: [339], 9: [710], 10: [1069] } },
    { name: "Phi Tiêu", cols: { 0: [43], 1: [45], 2: [303], 3: [47],  4: [48], 6: [341], 7: [48],  8: [342], 9: [710], 10: [1071] } },
    { name: "Tụ Tiễn",  cols: { 0: [43], 1: [45], 2: [303], 3: [54],  4: [48], 6: [58],  7: [48],  8: [302], 9: [710], 10: [1070] } },
    { name: "Cạm Bẫy",  cols: { 0: [43], 1: [45, 347], 2: [303], 3: [343], 4: [345], 5: [349], 7: [48], 8: [351], 9: [710], 10: [1110] } },
  ],
  3: [ // Ngũ Độc
    { name: "Chưởng Pháp", cols: { 0: [62], 1: [63], 2: [66], 3: [68, 69], 4: [73], 5: [72], 6: [71], 7: [75], 8: [353], 9: [711], 10: [1066] } },
    { name: "Đao Pháp",    cols: { 0: [60], 1: [65], 2: [66], 3: [384, 69], 4: [73], 5: [72], 6: [74], 7: [75], 8: [355], 9: [711], 10: [1067] } },
    { name: "Bùa Chú",     cols: { 0: [67], 2: [70, 66], 3: [64, 69], 4: [356], 7: [75], 8: [390], 9: [711] } },
  ],
  4: [ // Nga My
    { name: "Kiếm Pháp",   cols: { 0: [77], 1: [85], 2: [93], 3: [385, 89], 4: [86], 5: [92], 6: [88], 7: [252], 8: [328], 9: [712], 10: [1061] } },
    { name: "Chưởng Pháp", cols: { 0: [79], 1: [80], 2: [93], 3: [82, 89],  4: [86], 5: [92], 6: [91], 7: [252], 8: [380], 9: [712], 10: [1062] } },
    { name: "Hỗ Trợ",      cols: { 2: [93], 3: [89], 4: [86], 5: [92], 6: [282], 7: [252], 8: [332], 9: [712], 10: [1114] } },
  ],
  5: [ // Thúy Yên
    { name: "Đơn Đao",  cols: { 0: [95], 1: [99],  2: [269], 3: [105], 4: [100], 5: [109], 6: [108], 7: [114], 8: [336], 9: [713], 10: [1063] } },
    { name: "Song Đao", cols: { 0: [97], 1: [102], 2: [269], 3: [113], 4: [100], 5: [109], 6: [111], 7: [114], 8: [337], 9: [713], 10: [1065] } },
  ],
  6: [ // Cái Bang
    { name: "Chưởng Pháp", cols: { 0: [116], 1: [122], 2: [129], 3: [274], 4: [277], 5: [128], 6: [130], 7: [360], 8: [357], 9: [714], 10: [1073] } },
    { name: "Bổng Pháp",   cols: { 0: [115], 1: [119], 2: [129], 3: [124], 4: [277], 5: [125], 6: [130], 7: [360], 8: [359], 9: [714], 10: [1074] } },
  ],
  7: [ // Thiên Nhẫn
    { name: "Mâu Pháp", cols: { 0: [132], 1: [135], 2: [137], 3: [141], 4: [364], 5: [143], 6: [142], 7: [150], 8: [361], 9: [715], 10: [1075] } },
    { name: "Đao Pháp", cols: { 0: [131], 1: [145], 2: [137], 3: [138], 4: [364], 5: [143], 6: [148], 7: [150], 8: [362], 9: [715], 10: [1076] } },
    { name: "Bùa Chú",  cols: { 0: [136], 2: [137], 3: [140], 4: [364], 5: [143], 7: [150], 8: [391], 9: [715] } },
  ],
  8: [ // Võ Đang
    { name: "Quyền Pháp", cols: { 0: [152], 1: [153], 2: [159], 3: [164], 4: [160], 5: [157], 6: [165], 7: [166], 8: [365], 9: [716], 10: [1078] } },
    { name: "Kiếm Pháp",  cols: { 0: [151], 1: [155], 2: [159], 3: [158], 4: [160], 5: [157], 6: [267], 7: [166], 8: [368], 9: [716], 10: [1079] } },
  ],
  9: [ // Côn Lôn
    { name: "Đao Pháp",  cols: { 0: [167], 1: [169], 2: [171, 174], 3: [178], 4: [175], 5: [176], 6: [275], 7: [275], 8: [372], 9: [717], 10: [1080] } },
    { name: "Kiếm Pháp", cols: { 0: [168], 1: [179], 2: [171, 174], 3: [172], 4: [175], 5: [182], 6: [630], 7: [275], 8: [375], 9: [717], 10: [1081] } },
    { name: "Bùa Chú",   cols: { 0: [392], 2: [171, 174], 3: [393, 173], 4: [181], 5: [90], 7: [275], 8: [394], 9: [717] } },
  ],
  10: [ // Hoa Sơn
    { name: "Kiếm Tông", cols: { 0: [1349], 1: [1347], 2: [1350], 3: [1351], 4: [1354], 5: [1355], 6: [1360], 7: [1358], 8: [1363, 1364], 9: [1365, 1370], 10: [1368, 1369] } },
    { name: "Khí Tông",  cols: { 0: [1374], 1: [1372], 2: [1375], 3: [1376], 4: [1378], 5: [1379], 6: [1380], 7: [1358], 8: [1382], 9: [1365, 1370], 10: [1384] } },
  ],
};

function dedupeCols(cols) {
  const seen = new Set(), out = {};
  for (let c = 0; c < 11; c++) {
    const arr = (cols[c] || []).filter((id) => { if (seen.has(id)) return false; seen.add(id); return true; });
    if (arr.length) out[c] = arr;
  }
  return out;
}

function getSynergyLinks(skillDb, id) {
  const boosts = new Set();
  const boostedBy = new Set();
  const s = skillDb && skillDb[id];
  if (s && s.lv) {
    for (let k = 1; k <= 12; k++) {
      const arr = s.lv["addskilldamage" + k];
      if (arr && arr[0] && arr[0][0]) boosts.add(arr[0][0] | 0);
    }
  }
  if (skillDb) {
    for (const [oidStr, os] of Object.entries(skillDb)) {
      if (!os || !os.lv) continue;
      for (let k = 1; k <= 12; k++) {
        const arr = os.lv["addskilldamage" + k];
        if (arr && arr[0] && (arr[0][0] | 0) === (id | 0)) boostedBy.add(oidStr | 0);
      }
    }
  }
  return { boosts, boostedBy };
}

function injectCss() {
  const old = document.getElementById("f5new-css");
  if (old) old.remove();
  const st = document.createElement("style");
  st.id = "f5new-css";
  st.textContent = `
#f5new-win {
  position: fixed;
  width: 760px;
  background: linear-gradient(180deg, #1b1a16 0%, #11110e 100%);
  border: 1.5px solid #8a7343;
  border-radius: 4px;
  z-index: 5;
  display: none;
  user-select: none;
  -webkit-user-select: none;
  font-family: "Segoe UI", Tahoma, Arial, sans-serif;
  color: #f0e4c4;
  box-shadow: 0 14px 38px rgba(0,0,0,0.82), inset 0 0 0 1px rgba(255,228,150,0.14);
  transform-origin: center center;
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}
#f5new-win.open { display: block; }
#f5new-win .f5-titlebar {
  position: relative;
  height: 32px;
  background: linear-gradient(180deg, #332b1c 0%, #201a11 100%);
  border-bottom: 1px solid #6b5832;
  display: flex; align-items: center; justify-content: center;
  cursor: move;
}
#f5new-win .f5-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.4px;
  color: #f6e1a6;
  text-shadow: 0 1px 2px #000;
}
#f5new-win .f5-close {
  position: absolute;
  right: 6px; top: 5px;
  width: 22px; height: 22px;
  border: 1px solid #7d6639;
  border-radius: 3px;
  background: linear-gradient(180deg, #4b241d 0%, #2d130f 100%);
  color: #f8e3be;
  font-size: 14px;
  font-weight: 700;
  line-height: 19px;
  text-align: center;
  padding: 0;
  cursor: pointer;
}
#f5new-win .f5-close:hover {
  background: linear-gradient(180deg, #6e3126 0%, #441b14 100%);
  border-color: #c79f56;
  color: #fff;
}
#f5new-win .f5-tabs {
  display: flex;
  gap: 2px;
  padding: 6px 8px 0 8px;
  background: #14130f;
  border-bottom: 1px solid #4e4228;
}
#f5new-win .f5-tab {
  flex: 1;
  height: 26px;
  line-height: 24px;
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  color: #bdb08c;
  background: linear-gradient(180deg, #25221a 0%, #191711 100%);
  border: 1px solid #453b25;
  border-bottom: none;
  border-radius: 3px 3px 0 0;
  cursor: pointer;
  padding: 0 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background 0.12s, color 0.12s, border-color 0.12s;
}
#f5new-win .f5-tab:hover {
  color: #fff0c2;
  background: linear-gradient(180deg, #363022 0%, #221d14 100%);
}
#f5new-win .f5-tab.active {
  color: #ffe27a;
  background: linear-gradient(180deg, #4a3b1f 0%, #282112 100%);
  border-color: #b4924e;
  box-shadow: inset 0 1px 0 rgba(255,230,140,0.35);
}
#f5new-win .f5-body {
  padding: 8px 10px 6px 10px;
  background: radial-gradient(ellipse at 50% 0%, #1f221b 0%, #121310 75%);
}
#f5new-win .f5-headers {
  display: grid;
  grid-template-columns: repeat(11, 1fr);
  gap: 6px;
  margin-bottom: 6px;
}
#f5new-win .f5-hdr {
  height: 22px;
  line-height: 22px;
  text-align: center;
  font-size: 11px;
  font-weight: 700;
  color: #e6d5a3;
  background: linear-gradient(180deg, #223027 0%, #16211b 100%);
  border: 1px solid #445748;
  border-radius: 2px;
  text-shadow: 0 1px 1px #000;
}
#f5new-win .f5-grid {
  display: grid;
  grid-template-columns: repeat(11, 1fr);
  grid-template-rows: repeat(3, 60px);
  gap: 6px;
}
#f5new-win .f5-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  background: rgba(10, 12, 10, 0.55);
  border: 1px solid #2b2e26;
  border-radius: 3px;
  padding: 3px 2px 2px 2px;
  box-sizing: border-box;
  position: relative;
}
#f5new-win .f5-cell.has-skill {
  cursor: pointer;
  border-color: #3d4234;
  background: rgba(18, 22, 17, 0.78);
  transition: border-color 0.1s, background 0.1s, box-shadow 0.1s;
}
#f5new-win .f5-cell.has-skill:hover {
  border-color: #ffe27a;
  background: rgba(48, 42, 24, 0.85);
  box-shadow: 0 0 10px rgba(255,226,122,0.35);
}
#f5new-win .f5-cell.can-add {
  border-color: #5d7a47;
}
#f5new-win .f5-cell.can-add:hover {
  border-color: #8cff70;
  box-shadow: 0 0 10px rgba(140,255,112,0.45);
}
#f5new-win .f5-cell.syn-boost {
  border-color: #4bff9d !important;
  box-shadow: 0 0 12px rgba(75,255,157,0.75) !important;
}
#f5new-win .f5-cell.syn-from {
  border-color: #ffb84d !important;
  box-shadow: 0 0 12px rgba(255,184,77,0.75) !important;
}
#f5new-win .f5-icon-wrap {
  position: relative;
  width: 36px; height: 36px;
  border-radius: 2px;
  overflow: visible;
  display: flex; align-items: center; justify-content: center;
}
#f5new-win .f5-icon {
  width: 36px; height: 36px;
  display: block;
  border-radius: 2px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.85);
  pointer-events: none;
}
#f5new-win .f5-cell.locked .f5-icon {
  opacity: 0.30;
  filter: grayscale(0.85);
}
#f5new-win .f5-cell.unlearned .f5-icon {
  opacity: 0.62;
  filter: grayscale(0.35);
}
#f5new-win .f5-bonus {
  position: absolute;
  right: -5px; top: -4px;
  font: 700 11px/13px "Segoe UI", Tahoma, sans-serif;
  color: #e49bff;
  background: rgba(34, 8, 56, 0.92);
  border: 1px solid #b65cff;
  border-radius: 3px;
  padding: 0 3px;
  text-shadow: 0 1px 2px #000;
  box-shadow: 0 0 6px rgba(182, 92, 255, 0.65);
  pointer-events: none;
  z-index: 2;
}
#f5new-win .f5-lv {
  width: 100%;
  height: 15px;
  line-height: 15px;
  margin-top: 2px;
  text-align: center;
  font-size: 12px;
  font-weight: 700;
  color: #d8ff9e;
  text-shadow: 0 1px 2px #000;
}
#f5new-win .f5-cell.can-add .f5-lv.zero {
  color: #88d878;
  font-size: 11px;
  font-weight: 600;
}
#f5new-win .f5-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px 8px 10px;
  background: linear-gradient(180deg, #191813 0%, #12110d 100%);
  border-top: 1px solid #443923;
  font-size: 12px;
  gap: 8px;
}
#f5new-win .f5-foot-l {
  display: flex; align-items: center; gap: 8px;
  min-width: 0; flex: 1;
}
#f5new-win .f5-btn-classic {
  height: 24px; padding: 0 9px;
  font-size: 11px; font-weight: 600;
  color: #e2cfa0;
  background: linear-gradient(180deg, #322a1d 0%, #1d1810 100%);
  border: 1px solid #756039;
  border-radius: 3px;
  cursor: pointer;
  white-space: nowrap;
}
#f5new-win .f5-btn-classic:hover { color: #ffe27a; border-color: #c29e56; }
#f5new-win .f5-info {
  color: #c5d3ba;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 11.5px;
}
#f5new-win .f5-foot-r {
  display: flex; align-items: center; gap: 7px;
  flex-shrink: 0;
}
#f5new-win .f5-rem-lbl {
  color: #e6d5a3;
  font-size: 12px;
  font-weight: 600;
}
#f5new-win .f5-rem-val {
  min-width: 48px; height: 24px;
  line-height: 22px;
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  color: #fffd7a;
  text-shadow: 0 0 5px rgba(255, 60, 0, 0.85), 0 1px 1px #000;
  background: #0d0c09;
  border: 1px solid #8c723f;
  border-radius: 3px;
  padding: 0 8px;
}
#f5new-win.f5-port.open {
  display: flex;
  flex-direction: column;
  width: calc(100vw - 10px);
  max-height: calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 18px);
  left: 5px !important;
  top: calc(env(safe-area-inset-top, 0px) + 9px) !important;
  transform: none !important;
}
#f5new-win.f5-port .f5-titlebar { cursor: default; flex: none; padding: 7px 10px; }
#f5new-win.f5-port .f5-tabs { overflow-x: auto; overflow-y: hidden; flex-wrap: nowrap; -webkit-overflow-scrolling: touch; flex: none; gap: 6px; padding: 6px 8px 0 8px; }
#f5new-win.f5-port .f5-tab { flex: 0 0 auto; min-width: 96px; height: 30px; font-size: 12.5px; }
#f5new-win.f5-port .f5-body { overflow: auto; -webkit-overflow-scrolling: touch; flex: 1 1 auto; min-height: 0; padding: 8px; }
#f5new-win.f5-port .f5-headers, #f5new-win.f5-port .f5-grid { min-width: 680px; }
#f5new-win.f5-port .f5-footer { flex-wrap: wrap; gap: 6px; flex: none; padding: 6px 8px; }
#f5new-win.f5-port .f5-info { white-space: normal; font-size: 11px; line-height: 1.3; }
`;
  document.head.appendChild(st);
}

const DEFAULT_HINT = "Bấm thẳng vào chiêu để cộng +1 (Shift+Bấm / Chuột phải: +5) · Kéo xuống thanh 1–9";

export const F5New = {
  _api: null,
  _el: null,
  _tab: 0,
  _fac: null,
  _open: false,
  _key: "",
  _slots: [],
  _hoverId: null,

  init(api) {
    this._api = api;
    injectCss();
    if (this._el) return;

    const el = document.createElement("div");
    el.id = "f5new-win";
    el.innerHTML = `
      <div class="f5-titlebar" title="Kéo để di chuyển">
        <span class="f5-title">Kỹ năng võ công</span>
        <button class="f5-close" type="button" title="Đóng (F5 / Esc)">×</button>
      </div>
      <div class="f5-tabs"></div>
      <div class="f5-body">
        <div class="f5-headers">${COLS.map((c) => `<div class="f5-hdr">${c}</div>`).join("")}</div>
        <div class="f5-grid"></div>
      </div>
      <div class="f5-footer">
        <div class="f5-foot-l">
          <button class="f5-btn-classic" type="button" title="Mở bảng Võ công cổ điển">F5 cũ</button>
          <span class="f5-info">${DEFAULT_HINT}</span>
        </div>
        <div class="f5-foot-r">
          <span class="f5-rem-lbl">Điểm kỹ năng còn:</span>
          <span class="f5-rem-val">0</span>
        </div>
      </div>
    `;
    document.body.appendChild(el);
    this._el = el;

    el.querySelector(".f5-close").onclick = (e) => { e.stopPropagation(); this.close(); };
    el.querySelector(".f5-btn-classic").onclick = () => {
      this.close();
      const gw = this._api.gw && this._api.gw();
      if (gw) { gw.W.get("skills").show(); gw.refresh(true); }
    };

    const drag = el.querySelector(".f5-titlebar");
    drag.onpointerdown = (e) => {
      if (e.button !== 0 || e.target.closest(".f5-close") || el.classList.contains("f5-port")) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const ox = e.clientX - r.left, oy = e.clientY - r.top;
      const onMove = (ev) => {
        el.style.left = Math.max(0, Math.min(window.innerWidth - 100, ev.clientX - ox)) + "px";
        el.style.top = Math.max(0, Math.min(window.innerHeight - 40, ev.clientY - oy)) + "px";
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    };
  },

  get visible() { return this._open; },

  _center() {
    if (!this._el) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const isPort = vw < 640 && vh > vw;
    this._el.classList.toggle("f5-port", isPort);
    if (isPort) {
      this._el.style.transform = "";
      return;
    }
    const w = 760, h = this._el.offsetHeight || 318;
    const sc = Math.min(1, vw < 780 ? (vw - 16) / w : 1, (vh - 16) / Math.max(h, 300));
    const scC = Math.max(0.46, sc);
    this._el.style.transform = scC < 1 ? `scale(${scC.toFixed(3)})` : "";
    this._el.style.left = Math.max(4, Math.round((vw - w) / 2)) + "px";
    this._el.style.top = Math.max(4, Math.round((vh - h) / 2)) + "px";
  },

  open() {
    if (!this._el) return;
    this._open = true;
    this._el.classList.add("open");
    const h = this._api.hero && this._api.hero();
    if (h && h.fac == null && this._api.msg) {
      this._api.msg("Võ công: chưa nhập môn phái — gặp đệ tử tiếp dẫn của phái cùng hệ ở Ba Lăng huyện (cấp 10)");
    }
    this.render(true);
    this._center();
    if (!this._rzBound) {
      this._rzBound = true;
      window.addEventListener("resize", () => { if (this._open) this._center(); });
    }
    this._api.audio && this._api.audio("click");
  },

  close() {
    if (!this._open) return false;
    this._open = false;
    if (this._el) this._el.classList.remove("open");
    const gw = this._api && this._api.gw && this._api.gw();
    if (gw && gw._hideSkTip) gw._hideSkTip();
    return true;
  },

  toggle() {
    if (this._open) this.close();
    else this.open();
  },

  _tabsFor(h) {
    const P = this._api.P;
    const fac = h && h.fac != null ? h.fac : null;
    const builds = fac != null && FACTION_BUILDS[fac] ? FACTION_BUILDS[fac] : [];
    const tabs = builds.map((b) => ({ name: b.name, common: false, cols: dedupeCols(b.cols) }));

    const inBranches = new Set();
    for (const t of tabs) for (const arr of Object.values(t.cols)) for (const id of arr) inBranches.add(id);
    const extra = [];
    if (P.skillDb && P.skillDb[210]) extra.push(210);
    const fObj = fac != null && P.factions ? P.factions.find((x) => x.id === fac) : null;
    if (fObj && Array.isArray(fObj.skills)) {
      for (const id of fObj.skills) if (!inBranches.has(id) && P.skillDb && P.skillDb[id]) extra.push(id);
    }
    if (h && h.skills) {
      for (const k of Object.keys(h.skills)) {
        const id = k | 0;
        if (id && !inBranches.has(id) && !extra.includes(id) && P.skillDb && P.skillDb[id]) extra.push(id);
      }
    }
    tabs.push({ name: "Thông dụng khác", common: true, list: extra });
    return tabs;
  },

  _addPoints(id, count) {
    const gw = this._api.gw && this._api.gw();
    if (!gw || id == null) return;
    for (let i = 0; i < count; i++) {
      const h = this._api.hero();
      const s = this._api.P.skillDb[id];
      if (!h || !s || (h.skPts | 0) <= 0) break;
      if (gw._skLv(id) >= capChieu(h, s, id)) break;
      const prev = gw._skLv(id);
      gw._addSkill(id);
      if (gw._skLv(id) <= prev) break;
    }
    this.render(true);
  },

  _applySynergyHighlight(hoverId) {
    this._hoverId = hoverId;
    const infoEl = this._el && this._el.querySelector(".f5-info");
    if (hoverId == null) {
      for (const sl of this._slots) sl.el.classList.remove("syn-boost", "syn-from");
      if (infoEl) infoEl.textContent = DEFAULT_HINT;
      return;
    }
    const db = this._api.P.skillDb;
    const { boosts, boostedBy } = getSynergyLinks(db, hoverId);
    for (const sl of this._slots) {
      sl.el.classList.toggle("syn-boost", boosts.has(sl.id));
      sl.el.classList.toggle("syn-from", boostedBy.has(sl.id));
    }
    if (infoEl) {
      const name = (db[hoverId]?.n || "").trim();
      const parts = [];
      if (boostedBy.size) {
        const ns = [...boostedBy].map((x) => (db[x]?.n || "#" + x).trim()).slice(0, 3).join(", ");
        parts.push(`Nhận hỗ trợ: ${ns}`);
      }
      if (boosts.size) {
        const ns = [...boosts].map((x) => (db[x]?.n || "#" + x).trim()).slice(0, 3).join(", ");
        parts.push(`Hỗ trợ cho: ${ns}`);
      }
      infoEl.textContent = parts.length ? `${name} — ${parts.join(" · ")}` : `${name} — ${DEFAULT_HINT}`;
    }
  },

  render(force) {
    if (!this._open || !this._el) return;
    const h = this._api.hero && this._api.hero();
    const gw = this._api.gw && this._api.gw();
    const P = this._api.P;
    if (!h || !gw || !P) return;

    if (this._fac !== h.fac) {
      this._fac = h.fac;
      this._tab = 0;
    }

    const tabs = this._tabsFor(h);
    if (this._tab >= tabs.length) this._tab = 0;

    const sig = JSON.stringify([h.fac, h.lvl, h.skPts | 0, h.skills, h.books, this._tab]);
    if (!force && sig === this._key) return;
    this._key = sig;

    const cur = tabs[this._tab];
    const fObj = h.fac != null && P.factions ? P.factions.find((x) => x.id === h.fac) : null;
    this._el.querySelector(".f5-title").textContent = fObj ? `Kỹ năng võ công — ${fObj.n}` : "Kỹ năng võ công";
    this._el.querySelector(".f5-headers").style.display = cur.common ? "none" : "grid";

    // Tabs
    const tabsEl = this._el.querySelector(".f5-tabs");
    tabsEl.innerHTML = "";
    tabs.forEach((t, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "f5-tab" + (idx === this._tab ? " active" : "");
      b.textContent = t.name;
      b.onclick = () => {
        this._tab = idx;
        this._api.audio && this._api.audio("click");
        this.render(true);
      };
      tabsEl.appendChild(b);
    });

    const pts = h.skPts | 0;
    this._el.querySelector(".f5-rem-val").textContent = String(pts);

    // Dựng đủ 33 ô lưới 3 × 11 (giống PC F5NEW, sắc nét HD)
    const grid = this._el.querySelector(".f5-grid");
    grid.innerHTML = "";
    this._slots = [];

    const availSet = new Set(gw._skillList(h));
    if (h.fac != null) availSet.add(210);

    // Ánh xạ [row][col] -> skillId
    const matrix = Array.from({ length: 3 }, () => Array(11).fill(null));
    if (cur.common) {
      (cur.list || []).slice(0, 33).forEach((id, i) => {
        matrix[Math.floor(i / 11)][i % 11] = id;
      });
    } else {
      for (let col = 0; col < 11; col++) {
        const arr = cur.cols[col] || [];
        arr.slice(0, 3).forEach((id, row) => { matrix[row][col] = id; });
      }
    }

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 11; col++) {
        const id = matrix[row][col];
        const cell = document.createElement("div");
        cell.className = "f5-cell";
        if (id == null || !P.skillDb[id]) {
          grid.appendChild(cell);
          continue;
        }

        const s = P.skillDb[id];
        const lv = gw._skLv(id);
        const lvCo = gw._skLvCo(id);
        const them = lv > 0 ? lvCo - lv : 0;
        const unlocked = availSet.has(id);
        const luyen = LUYEN.has(+id);
        const canAdd = unlocked && !luyen && pts > 0 && lv < capChieu(h, s, id);

        cell.classList.add("has-skill");
        if (!unlocked) cell.classList.add("locked");
        else if (lv <= 0) cell.classList.add("unlearned");
        if (canAdd) cell.classList.add("can-add");

        const ic = P.skillIcon && P.skillIcon[id];
        cell.innerHTML = `
          <div class="f5-icon-wrap">
            ${ic ? `<img class="f5-icon" src="assets/web/icon/${ic}" alt="">` : ""}
            ${them > 0 ? `<b class="f5-bonus">+${them}</b>` : ""}
          </div>
          <div class="f5-lv${lv <= 0 ? " zero" : ""}">${lv > 0 ? lv : canAdd ? "+" : ""}</div>
        `;

        // Rê chuột: tooltip chuẩn JX1 + highlight chiêu hỗ trợ chéo
        cell.onmousemove = (e) => {
          gw._skillTipAt(id, e);
          if (this._hoverId !== id) this._applySynergyHighlight(id);
        };
        cell.onmouseleave = () => {
          gw._hideSkTip();
          this._applySynergyHighlight(null);
        };

        // Chuột phải trực tiếp lên biểu tượng chiêu: cộng nhanh +5
        cell.oncontextmenu = (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (canAdd) this._addPoints(id, 5);
        };

        // Chuột trái trực tiếp lên biểu tượng chiêu:
        // - Di chuyển >5px (và chiêu đã học) => kéo xuống thanh 1–9
        // - Thả tại chỗ (click) => cộng +1 (giữ Shift: +5)
        cell.onpointerdown = (e) => {
          if (e.button !== 0) return;
          const sx = e.clientX, sy = e.clientY;
          let dragged = false;
          const onMove = (ev) => {
            if (dragged) return;
            if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 5) {
              dragged = true;
              cleanup();
              if (lv > 0 && this._api.dragSkill) {
                gw._hideSkTip();
                this._api.dragSkill(e, id);
              }
            }
          };
          const onUp = (ev) => {
            cleanup();
            if (!dragged && unlocked) {
              if (luyen) gw._addSkill(id); // báo thông điệp chiêu luyện
              else if (canAdd) this._addPoints(id, ev.shiftKey ? 5 : 1);
            }
          };
          const cleanup = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
          };
          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
        };

        grid.appendChild(cell);
        this._slots.push({ id, el: cell });
      }
    }
  },
};
