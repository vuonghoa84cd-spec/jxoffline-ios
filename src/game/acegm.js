// GM Tool Thử Nghiệm ACEV5 (client UI — dùng mượt trên PC, iPad và iPhone)
// Gọi POST /api/quan-tri/ace-test

import { Net } from "./net.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const NHOM = [
  ["all", "Tất cả"],
  ["bo", "Bộ Đồ (HK/BK)"],
  ["xanh", "Đồ Xanh"],
  ["tim", "Đồ Tím"],
  ["hk", "Hoàng Kim Thường"],
  ["hkmp", "HK Môn Phái"],
  ["bachkim", "Bạch Kim MP"],
  ["tuyetdinh", "Tuyệt Đỉnh"],
  ["an", "Ấn"],
  ["phiphong", "Phi Phong"],
  ["trangsuc", "Trang Sức"],
  ["matna", "Mặt Nạ"],
  ["ngua", "Ngựa MEL"],
  ["thuocmel", "Thuốc & Buff MEL"],
  ["ms", "Item Đặc Biệt (MS)"],
  ["qk", "Item Nhiệm Vụ (QK)"],
];
const LOAI = [
  ["", "Mọi loại"],
  ["0", "Vũ khí cận chiến"], ["1", "Vũ khí tầm xa"], ["2", "Áo"], ["3", "Nhẫn"],
  ["4", "Dây chuyền"], ["5", "Giày"], ["6", "Đai lưng"], ["7", "Mũ"],
  ["8", "Hộ uyển"], ["9", "Ngọc bội"], ["10", "Ngựa"], ["11", "Mặt nạ"],
  ["12", "Phi phong"], ["13", "Ấn"], ["14", "Trang sức"], ["vp", "Vật phẩm / Thuốc / Phù"],
];
const PHAI = [
  [-1, "Tất cả môn phái"],
  [0, "Thiếu Lâm"], [1, "Thiên Vương"], [2, "Đường Môn"], [3, "Ngũ Độc"], [4, "Nga My"],
  [5, "Thúy Yên"], [6, "Cái Bang"], [7, "Thiên Nhẫn"], [8, "Võ Đang"], [9, "Côn Lôn"], [10, "Hoa Sơn"],
  [11, "Vũ Hồn"], [12, "Tiêu Dao"], [13, "Dương Môn"],
];
const SLOT_TEN = { 0: "Vũ khí", 1: "Vũ khí", 2: "Áo", 3: "Nhẫn", 4: "Dây chuyền", 5: "Giày", 6: "Đai lưng", 7: "Mũ", 8: "Hộ uyển", 9: "Ngọc bội", 10: "Ngựa", 11: "Mặt nạ", 12: "Phi phong", 13: "Ấn", 14: "Trang sức" };
const FAC_TEN = ["Thiếu Lâm", "Thiên Vương", "Đường Môn", "Ngũ Độc", "Nga My", "Thúy Yên", "Cái Bang", "Thiên Nhẫn", "Võ Đang", "Côn Lôn", "Hoa Sơn", "Vũ Hồn", "Tiêu Dao", "Dương Môn"];

export const AceGM = {
  el: null,
  on: false,
  api: null,
  tab: "do", // diem | do | hoatdong
  nhom: "all",
  loai: "",
  loaiBo: "",
  boChung: 1,
  boOpen: {},
  q: "",
  fac: -1,
  page: 0,
  dong: 6,
  he: "",
  qty: 1,
  ds: [],
  total: 0,
  msg: "",

  init(api) {
    this.api = api;
  },

  async goi(viec, body = {}) {
    const h = this.api && this.api.hero && this.api.hero();
    const o = h ? h.slot | 0 : 0;
    try {
      const r = await Net.call("POST", "quan-tri/ace-test", { o, viec, ...body });
      if (r && (r.nv || r.tui) && this.api && this.api.sync) this.api.sync(r);
      if (r && r.msg) {
        this.msg = r.msg;
        if (this.api && this.api.toast) this.api.toast(r.msg);
      }
      return r;
    } catch (e) {
      this.msg = e.message || "Lỗi máy chủ";
      if (this.on) this.render();
      return null;
    }
  },

  async loadList() {
    const r = this.nhom === "bo"
      ? await this.goi("danh-bo", { fac: this.fac, loaiBo: this.loaiBo, chung: this.boChung, q: this.q, page: this.page })
      : await this.goi("danh-muc", { nhom: this.nhom, loai: this.loai, q: this.q, fac: this.fac, page: this.page });
    if (r && r.ok) {
      this.ds = r.ds || [];
      this.total = r.total || 0;
    }
    this.render();
  },

  async open() {
    this.on = true;
    this.ensureEl();
    this.el.style.display = "flex";
    if (this.tab === "do") await this.loadList();
    else this.render();
  },

  close() {
    this.on = false;
    if (this.el) this.el.style.display = "none";
  },

  ensureEl() {
    if (this.el) return;
    const d = document.createElement("div");
    d.id = "ace-gm-modal";
    d.style.cssText =
      "position:fixed;inset:0;z-index:9995;background:rgba(0,0,0,.68);display:none;align-items:center;justify-content:center;padding:max(8px,env(safe-area-inset-top,0px)) max(8px,env(safe-area-inset-right,0px)) max(8px,env(safe-area-inset-bottom,0px)) max(8px,env(safe-area-inset-left,0px));box-sizing:border-box;font-family:Tahoma,sans-serif;";
    d.innerHTML = `<div class="agm-box" style="width:min(860px,100%);max-height:calc(100dvh - 20px);overflow:auto;background:#141210;border:2px solid #d4a64a;border-radius:8px;box-shadow:0 14px 48px rgba(0,0,0,.9);color:#f3ead7;padding:12px;box-sizing:border-box;"></div>`;
    d.addEventListener("click", (e) => {
      if (e.target === d) this.close();
    });
    document.body.appendChild(d);
    this.el = d;
  },

  render() {
    if (!this.el) return;
    const box = this.el.querySelector(".agm-box");
    const inp = "background:#221d17;color:#fff;border:1px solid #6b532a;border-radius:4px;padding:6px 8px;font-size:13px;width:100%;box-sizing:border-box;";
    const btn = "background:#2e2418;color:#ffe6a3;border:1px solid #8a6c35;border-radius:4px;padding:6px 10px;cursor:pointer;font-size:12px;";
    const tabBtn = (k, label) =>
      `<button data-tab="${k}" style="padding:7px 14px;border-radius:5px;border:1px solid ${this.tab === k ? "#ffd54a" : "#5a4626"};background:${this.tab === k ? "#4d3917" : "#211b13"};color:${this.tab === k ? "#ffd54a" : "#cbb892"};cursor:pointer;font-weight:bold;font-size:13px;">${label}</button>`;

    let content = "";
    if (this.tab === "diem") {
      const h = (this.api && this.api.hero && this.api.hero()) || {};
      const ace = h.ace || {};
      const hmdCount = (ace.hoMachDon | 0) + (h.bag || []).reduce((s, it) => s + (it && it.k === "ace:ms:3203" ? ((it.n | 0) || 1) : 0), 0);
      const pdDiem = h.pd ? (h.pd.diem | 0) : 0;
      const fmtN = (n) => Number(n || 0).toLocaleString("vi-VN");
      const fields = [
        ["lvl", "Đặt Cấp độ (1–200)", "150", `Hiện tại: Cấp ${h.lvl || 1}`],
        ["exp", "Thêm Kinh nghiệm (EXP)", "100000000", `Hiện tại: ${fmtN(h.exp)}`],
        ["statPts", "Thêm Điểm Tiềm năng", "500", `Còn dư: ${fmtN(h.pts)}`],
        ["skillPts", "Thêm Điểm Kỹ năng", "100", `Còn dư: ${fmtN(h.skPts)}`],
        ["danhVong", "Thêm Danh vọng", "10000", `Hiện tại: ${fmtN(h.danhVong ?? ace.danhVong)}`],
        ["phucDuyen", "Thêm Phúc Duyên", "10000", `Hiện tại: ${fmtN(pdDiem)}`],
        ["diemTK", "Thêm Điểm Tống Kim", "100000", `Hiện tại: ${fmtN(h.diemTk ?? ace.diemTK)}`],
        ["vinhDu", "Thêm Điểm Vinh Dự", "10000", `Hiện tại: ${fmtN(ace.vinhDu)}`],
        ["leadLv", "Thêm Tài Lãnh Đạo", "50", `Hiện tại: Lv.${h.leadLv || 1}`],
        ["chanNguyen", "Thêm Chân Nguyên", "100000", `Hiện tại: ${fmtN(ace.chanNguyen)}`],
        ["hoMachDon", "Thêm Hộ Mạch Đơn", "1000", `Hiện tại: ${fmtN(hmdCount)}`],
        ["tienVan", "Thêm Tiền Vạn (vạn lượng)", "10000", `Hiện tại: ${fmtN(Math.floor((h.gold || 0) / 10000))} vạn`],
        ["tienDong", "Thêm Tiền Đồng (thống nhất)", "1000", `Hiện tại: ${fmtN(h.xu)}`],
      ];
      content = `
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px;">
          <button data-tay="tn" style="${btn};background:#2c2238;border-color:#9b6fd4;color:#e6ccff;">♻ Tẩy Tiềm năng</button>
          <button data-tay="kn" style="${btn};background:#2c2238;border-color:#9b6fd4;color:#e6ccff;">♻ Tẩy Kỹ năng</button>
          <button data-tay="all" style="${btn};background:#3d2238;border-color:#d46fb8;color:#ffd6f4;font-weight:bold;">♻ Tẩy Cả hai</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin-top:8px;">
          ${fields.map(([k, lb, ph, cur]) => `
            <div style="background:#1c1712;border:1px solid #44351e;border-radius:6px;padding:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;margin-bottom:4px;">
                <span style="font-size:12px;color:#ffd54a;font-weight:bold;">${lb}</span>
                <span style="font-size:11px;color:#9de89d;">${cur}</span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                <input id="agm-${k}" type="number" placeholder="${ph}" style="${inp}">
                <button data-add="${k}" style="${btn};white-space:nowrap;">+ Nhận</button>
              </div>
            </div>
          `).join("")}
        </div>
      `;
    } else if (this.tab === "do") {
      const quickItems = [
        ["ace:ms:4903", 1, "Cẩm Nang Đồng Hành"],
        ["res:prev", 1, "Res ◀ Lùi"],
        ["res:next", 1, "Res ▶ Tiến"],
        ["ace:qk:417", 1000, "1000 Tiền Đồng"],
        ["ace:ms:3203", 1000, "1000 Hộ Mạch Đơn"],
        ["ace:ms:1181", 10, "Hội Quán Linh Dược Lộ"],
        ["ace:ms:4916", 10, "Hội Quán Thảo Dược Đơn"],
        ["ace:ms:4905", 100, "100 Võ Lâm Lệnh"],
        ["ace:qk:2045", 100, "100 Kim Loại Hiếm"],
        ["ace:qk:2054", 50, "50 Tuyệt Đỉnh Tri Thức"],
      ];
      const per = this.nhom === "bo" ? 100 : 40;
      const maxPage = Math.max(0, Math.ceil(this.total / per) - 1);
      const hCur = (this.api && this.api.hero && this.api.hero()) || {};
      const boDkOn = !!(hCur.ace && hCur.ace.gmBoDk);
      const dkToggle = `<label style="display:inline-flex;align-items:center;gap:4px;font-size:12px;color:#ffd54a;white-space:nowrap;cursor:pointer;"><input id="agm-bodk" type="checkbox" ${boDkOn ? "checked" : ""}>Mặc bỏ qua ĐK</label>`;
      const filterHtml = this.nhom === "bo"
        ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;margin-bottom:8px;align-items:center;">
            <input id="agm-q" value="${esc(this.q)}" placeholder="Tên bộ hoặc tên món..." style="${inp}">
            <select id="agm-loaibo" style="${inp}">
              <option value="" ${this.loaiBo === "" ? "selected" : ""}>Tất cả bộ (HK + BK)</option>
              <option value="hk" ${this.loaiBo === "hk" ? "selected" : ""}>Hoàng Kim (HK / HKMP)</option>
              <option value="bk" ${this.loaiBo === "bk" ? "selected" : ""}>Bạch Kim</option>
            </select>
            <select id="agm-fac" style="${inp}">${PHAI.map(([id, n]) => `<option value="${id}" ${this.fac === id ? "selected" : ""}>${n}</option>`).join("")}</select>
            <select id="agm-he" title="Ngũ hành" style="${inp}">
              <option value="">Hệ gốc</option>
              <option value="0" ${this.he === "0" ? "selected" : ""}>Kim</option>
              <option value="1" ${this.he === "1" ? "selected" : ""}>Mộc</option>
              <option value="2" ${this.he === "2" ? "selected" : ""}>Thủy</option>
              <option value="3" ${this.he === "3" ? "selected" : ""}>Hỏa</option>
              <option value="4" ${this.he === "4" ? "selected" : ""}>Thổ</option>
            </select>
            <button data-act="myfac" style="${btn}">Phái đang chơi</button>
            <label style="display:inline-flex;align-items:center;gap:4px;font-size:12px;white-space:nowrap;cursor:pointer;"><input id="agm-bochung" type="checkbox" ${this.boChung ? "checked" : ""}>Bộ chung mọi phái</label>
            ${dkToggle}
            <button data-act="search" style="${btn};background:#4a3614;">Tìm</button>
          </div>`
        : `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:6px;margin-bottom:8px;align-items:center;">
            <input id="agm-q" value="${esc(this.q)}" placeholder="Nhập tên hoặc mã vật phẩm (không dấu cũng được)..." style="${inp}">
            <select id="agm-loai" style="${inp}">${LOAI.map(([id, n]) => `<option value="${id}" ${this.loai === id ? "selected" : ""}>${n}</option>`).join("")}</select>
            <select id="agm-fac" style="${inp}">${PHAI.map(([id, n]) => `<option value="${id}" ${this.fac === id ? "selected" : ""}>${n}</option>`).join("")}</select>
            <input id="agm-dong" type="number" min="0" max="6" value="${this.dong}" title="Số dòng (Xanh/Tím)" style="${inp}">
            <select id="agm-he" title="Ngũ hành" style="${inp}">
              <option value="">Hệ tự động</option>
              <option value="0" ${this.he === "0" ? "selected" : ""}>Kim</option>
              <option value="1" ${this.he === "1" ? "selected" : ""}>Mộc</option>
              <option value="2" ${this.he === "2" ? "selected" : ""}>Thủy</option>
              <option value="3" ${this.he === "3" ? "selected" : ""}>Hỏa</option>
              <option value="4" ${this.he === "4" ? "selected" : ""}>Thổ</option>
            </select>
            <input id="agm-qty" type="number" min="1" max="9999" value="${this.qty}" title="Số lượng" style="${inp}">
            ${dkToggle}
            <button data-act="search" style="${btn};background:#4a3614;">Tìm</button>
          </div>`;
      const listHtml = this.nhom === "bo"
        ? `<div style="display:flex;flex-direction:column;gap:6px;max-height:46dvh;overflow:auto;">
            ${this.ds.map((s) => {
              if (!s || !s.sk) return "";
              const icUrl = s.ic && !s.ic.startsWith("spr:") ? `assets/web/icon/${s.ic}` : "";
              const col = s.gr === "tuyetdinh" ? "#ff5a36" : s.gr === "bachkim" ? "#99f6ff" : "#ffd54a";
              const grTxt = s.gr === "hkmp" ? "HKMP" : s.gr === "hk" ? "Hoàng Kim" : s.gr === "tuyetdinh" ? "Tuyệt Đỉnh" : "Bạch Kim";
              const phaiTxt = s.chung ? "Chung mọi phái" : (s.facs || []).map((f) => FAC_TEN[f] || `Phái ${f}`).join(", ");
              const lvTxt = s.lvMin === s.lvMax ? `Lv.${s.lvMin}` : `Lv.${s.lvMin}–${s.lvMax}`;
              const open = !!(this.boOpen && this.boOpen[s.sk]);
              return `<div style="background:#1c1712;border:1px solid #3f311d;border-radius:5px;padding:6px 8px;">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  ${icUrl ? `<img src="${esc(icUrl)}" style="width:28px;height:28px;object-fit:contain;flex-shrink:0;background:#100d0a;border-radius:3px;" onerror="this.style.display='none'">` : `<div style="width:28px;height:28px;background:#261f16;border-radius:3px;flex-shrink:0;"></div>`}
                  <div style="flex:1;min-width:140px;">
                    <div style="font-size:12px;font-weight:bold;color:${col};">${esc(s.ten)}</div>
                    <div style="font-size:11px;color:#9c8d71;">${esc(grTxt)} · ${esc(phaiTxt)} · <b>${s.n} món</b> · ${lvTxt}</div>
                  </div>
                  <div style="display:flex;gap:4px;flex-wrap:wrap;">
                    <button data-botoggle="${esc(s.sk)}" style="${btn};padding:4px 7px;">${open ? "Ẩn" : "Xem"}</button>
                    <button data-boset="${esc(s.sk)}" data-dich="ruong" style="${btn};padding:4px 8px;background:#26384d;border-color:#5a89bd;color:#d6eaff;">Vào rương</button>
                    <button data-boset="${esc(s.sk)}" data-dich="mac" style="${btn};padding:4px 8px;background:#4a3316;border-color:#d4a64a;color:#ffe6a3;">Mặc luôn</button>
                    <button data-boset="${esc(s.sk)}" data-dich="tui" style="${btn};padding:4px 7px;">Vào túi</button>
                  </div>
                </div>
                ${open ? `<div style="margin-top:6px;padding-top:5px;border-top:1px dashed #3f311d;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:2px 8px;font-size:11px;color:#e7dac0;">${(s.items || []).map((it) => `<div><span style="color:#9c8d71;">[${esc(SLOT_TEN[it.t] || "Đồ")}]</span> ${esc(it.n)}</div>`).join("")}</div>` : ""}
              </div>`;
            }).join("") || `<div style="color:#999;font-size:12px;padding:12px;">Không có bộ đồ nào khớp bộ lọc.</div>`}
          </div>`
        : `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px;max-height:46dvh;overflow:auto;">
            ${this.ds.map((it) => {
              const icUrl = it.ic && !it.ic.startsWith("spr:") ? `assets/web/icon/${it.ic}` : "";
              const nameCol = it.gr === "tuyetdinh" ? "#ff5a36" : it.gr === "bachkim" ? "#99f6ff" : (it.gr === "hkmp" || it.gr === "hk" || it.gr === "an" || it.gr === "phiphong" || it.gr === "trangsuc" || it.gr === "matna" || it.gr === "ngua") ? "#ffd54a" : this.nhom === "tim" ? "#d88cff" : "#8fb8ff";
              const canEquip = it.t != null && it.t >= 0 && it.t <= 15;
              return `
                <div data-item-row style="display:flex;align-items:center;gap:6px;background:#1c1712;border:1px solid #3f311d;border-radius:5px;padding:6px 8px;">
                  ${icUrl ? `<img src="${esc(icUrl)}" style="width:28px;height:28px;object-fit:contain;flex-shrink:0;background:#100d0a;border-radius:3px;" onerror="this.style.display='none'">` : `<div style="width:28px;height:28px;background:#261f16;border-radius:3px;flex-shrink:0;"></div>`}
                  <div style="flex:1;min-width:0;">
                    <div style="font-size:12px;font-weight:bold;color:${nameCol};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${esc(it.n)}">${esc(it.n)}</div>
                    <div style="font-size:11px;color:#9c8d71;">${esc(it.k)} · Lv.${it.lv}${it.mc ? ` · ${it.mc} dòng` : ""}</div>
                  </div>
                  <input class="agm-row-qty" type="number" min="1" max="9999" value="${this.qty}" title="Số lượng (1–9999)" style="${inp};width:62px;padding:4px 5px;flex-shrink:0;">
                  ${canEquip ? `<button data-equip="${esc(it.k)}" style="${btn};padding:4px 7px;flex-shrink:0;">Mặc</button>` : ""}
                  <button data-give="${esc(it.k)}" style="${btn};padding:4px 8px;flex-shrink:0;">Nhận</button>
                </div>
              `;
            }).join("") || `<div style="color:#999;font-size:12px;padding:12px;">Không có món nào khớp bộ lọc.</div>`}
          </div>`;
      content = `
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin:8px 0;">
          ${quickItems.map(([k, n, lb]) => `<button data-quick="${k}" data-n="${n}" style="${btn};background:#203824;border-color:#4d8c57;color:#c5ffc5;">⚡ ${lb}</button>`).join("")}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin:8px 0;">
          ${NHOM.map(([k, lb]) => `<button data-nhom="${k}" style="padding:5px 9px;border-radius:4px;border:1px solid ${this.nhom === k ? "#ffd54a" : "#4a3a22"};background:${this.nhom === k ? "#4a3614" : "#1d1710"};color:${this.nhom === k ? "#ffd54a" : "#d8c7a3"};cursor:pointer;font-size:12px;">${lb}</button>`).join("")}
        </div>
        ${filterHtml}
        <div style="font-size:12px;color:#b8a782;margin-bottom:6px;">
          Tìm thấy <b>${this.total}</b> ${this.nhom === "bo" ? "bộ" : "món"} · Trang ${this.page + 1}/${maxPage + 1}
          ${this.page > 0 ? `<button data-page="${this.page - 1}" style="${btn};padding:2px 7px;margin-left:6px;">◀</button>` : ""}
          ${this.page < maxPage ? `<button data-page="${this.page + 1}" style="${btn};padding:2px 7px;margin-left:4px;">▶</button>` : ""}
        </div>
        ${listHtml}
      `;
    } else if (this.tab === "hoatdong") {
      content = `
        <div style="font-size:13px;color:#d6c59f;margin:8px 0 12px;">Mở nhanh hoạt động ngay lập tức để chơi 1 mình / 2–3 bạn bè không cần đợi lịch giờ đồng hồ:</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;">
          <button data-hd="tong-kim" style="${btn};padding:12px;font-size:13px;background:#3a1f16;border-color:#c96d42;">⚔️ Mở trận Tống Kim ngay (24 bot)</button>
          <button data-hd="boss-tg" style="${btn};padding:12px;font-size:13px;background:#382a12;border-color:#d4a64a;">🐉 Triệu hồi Boss Hoàng Kim ngay</button>
        </div>
      `;
    }

    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #594422;padding-bottom:8px;margin-bottom:10px;gap:8px;flex-wrap:wrap;">
        <b style="font-size:15px;color:#ffd54a;">ACEV5 GM Tool Thử Nghiệm</b>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${tabBtn("do", "Phát Trang Bị & Item")}
          ${tabBtn("diem", "Thêm Các Loại Điểm")}
          ${tabBtn("hoatdong", "Mở Nhanh Hoạt Động")}
          <button data-act="close" style="background:#3a2b18;color:#ffd54a;border:1px solid #8a6c35;border-radius:4px;padding:4px 10px;cursor:pointer;">✕</button>
        </div>
      </div>
      ${this.msg ? `<div style="background:#262014;border-left:3px solid #ffd54a;padding:6px 10px;margin-bottom:8px;font-size:12px;color:#fff2bd;">${esc(this.msg)}</div>` : ""}
      ${content}
    `;

    const loaiSel = box.querySelector("#agm-loai");
    if (loaiSel) {
      loaiSel.onchange = () => {
        this.loai = loaiSel.value || "";
        this.page = 0;
        this.loadList();
      };
    }
    const loaiBoSel = box.querySelector("#agm-loaibo");
    if (loaiBoSel) {
      loaiBoSel.onchange = () => {
        this.loaiBo = loaiBoSel.value || "";
        this.page = 0;
        this.loadList();
      };
    }
    const boChungEl = box.querySelector("#agm-bochung");
    if (boChungEl) {
      boChungEl.onchange = () => {
        this.boChung = boChungEl.checked ? 1 : 0;
        this.page = 0;
        this.loadList();
      };
    }
    const boDkEl = box.querySelector("#agm-bodk");
    if (boDkEl) {
      boDkEl.onchange = async () => {
        await this.goi("bo-dk", { on: boDkEl.checked ? 1 : 0 });
        this.render();
      };
    }
    const facSel = box.querySelector("#agm-fac");
    if (facSel && this.nhom === "bo") {
      facSel.onchange = () => {
        this.fac = Number(facSel.value ?? -1);
        this.page = 0;
        this.loadList();
      };
    }
    const qInput = box.querySelector("#agm-q");
    if (qInput) {
      qInput.onkeydown = (ev) => {
        if (ev.key === "Enter") {
          this.q = qInput.value;
          this.page = 0;
          this.loadList();
        }
      };
    }
    const qtyInput = box.querySelector("#agm-qty");
    if (qtyInput) {
      qtyInput.oninput = () => {
        const v = Math.max(1, Math.min(9999, Math.floor(Number(qtyInput.value) || 1)));
        this.qty = v;
        box.querySelectorAll(".agm-row-qty").forEach((r) => { r.value = v; });
      };
    }

    box.onclick = async (e) => {
      const el = e.target.closest("[data-act],[data-tab],[data-nhom],[data-page],[data-give],[data-equip],[data-boset],[data-botoggle],[data-quick],[data-add],[data-hd],[data-tay]");
      if (!el) return;
      if (el.dataset.act === "close") return this.close();
      if (el.dataset.act === "myfac") {
        const h = this.api && this.api.hero && this.api.hero();
        if (!h || h.fac == null) { this.msg = "Nhân vật chưa vào môn phái"; return this.render(); }
        this.fac = Number(h.fac);
        this.page = 0;
        return this.loadList();
      }
      if (el.dataset.botoggle) {
        this.boOpen[el.dataset.botoggle] = !this.boOpen[el.dataset.botoggle];
        return this.render();
      }
      if (el.dataset.boset) {
        this.he = (box.querySelector("#agm-he") || {}).value ?? this.he;
        await this.goi("phat-bo", { sk: el.dataset.boset, dich: el.dataset.dich || "ruong", he: this.he });
        return this.render();
      }
      if (el.dataset.equip) {
        this.dong = Number((box.querySelector("#agm-dong") || {}).value ?? 6);
        this.he = (box.querySelector("#agm-he") || {}).value ?? this.he;
        await this.goi("phat-do", { k: el.dataset.equip, nhom: this.nhom, dong: this.dong, he: this.he, n: 1, mac: 1 });
        return this.render();
      }
      if (el.dataset.tab) {
        this.tab = el.dataset.tab;
        if (this.tab === "do" && !this.ds.length) return this.loadList();
        return this.render();
      }
      if (el.dataset.nhom) {
        this.nhom = el.dataset.nhom;
        this.page = 0;
        return this.loadList();
      }
      if (el.dataset.act === "search") {
        this.q = (box.querySelector("#agm-q") || {}).value || "";
        this.loai = (box.querySelector("#agm-loai") || {}).value || "";
        this.fac = Number((box.querySelector("#agm-fac") || {}).value ?? -1);
        this.dong = Number((box.querySelector("#agm-dong") || {}).value ?? 6);
        this.he = (box.querySelector("#agm-he") || {}).value || "";
        this.qty = Number((box.querySelector("#agm-qty") || {}).value ?? 1);
        this.page = 0;
        return this.loadList();
      }
      if (el.dataset.page != null) {
        this.page = Number(el.dataset.page) || 0;
        return this.loadList();
      }
      if (el.dataset.quick) {
        await this.goi("phat-do", { k: el.dataset.quick, n: Number(el.dataset.n) || 1 });
        return this.render();
      }
      if (el.dataset.give) {
        this.dong = Number((box.querySelector("#agm-dong") || {}).value ?? 6);
        this.he = (box.querySelector("#agm-he") || {}).value || "";
        const row = el.closest("[data-item-row]");
        const rowQty = row && row.querySelector(".agm-row-qty");
        const n = Math.max(1, Math.min(9999, Math.floor(Number(rowQty ? rowQty.value : (box.querySelector("#agm-qty") || {}).value) || 1)));
        await this.goi("phat-do", { k: el.dataset.give, nhom: this.nhom, dong: this.dong, he: this.he, n });
        return this.render();
      }
      if (el.dataset.add) {
        const k = el.dataset.add;
        const inpEl = box.querySelector(`#agm-${k}`);
        const val = inpEl && inpEl.value !== "" ? inpEl.value : (inpEl && inpEl.placeholder) || 0;
        await this.goi("them-diem", { [k]: Number(val) });
        return this.render();
      }
      if (el.dataset.tay) {
        await this.goi("tay-tuy", { loai: el.dataset.tay });
        return this.render();
      }
      if (el.dataset.hd) {
        await this.goi("mo-nhanh", { hd: el.dataset.hd });
        return this.render();
      }
    };
  },
};
