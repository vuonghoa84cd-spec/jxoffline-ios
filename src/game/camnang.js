// Cẩm Nang Đồng Hành 1:1 ACEV5 — dùng trực tiếp khung hội thoại chuẩn JX1 (NPCD / msgsel 滚动选择界面.ini)
// Đúng 1:1 CreateTaskSay trong script/global/mel/item/camnangdonghanh.lua + partner_manage.lua + pvatnuoi.lua + ptieuthiep.lua

import { Net } from "./net.js";
import { ItemDB } from "./itemdb.js";
import { richText } from "./npcdlg.js";

export const CamNang = {
  api: null,
  tt: null,
  on: false,

  init(api) {
    this.api = api;
  },

  async goi(viec, body = {}) {
    const h = this.api && this.api.hero && this.api.hero();
    if (!h) return null;
    try {
      const r = await Net.call("POST", "cam-nang", { o: h.slot | 0, viec, ...body });
      if (r && r.tt) this.tt = r.tt;
      if (r && (r.nv || r.tui) && this.api.sync) this.api.sync(r);
      if (r && r.tele && this.api.tele) this.api.tele(r.tele.z, r.tele.x, r.tele.y);
      if (r && r.msg && this.api.toast) this.api.toast(r.msg);
      return r;
    } catch (e) {
      if (this.api && this.api.toast) this.api.toast(e.message || "Lỗi kết nối máy chủ");
      return null;
    }
  },

  // Hiển thị 1 trang hội thoại bằng đúng khung msgsel của JX1 (CreateTaskSay)
  say(jxText, opts) {
    const npcd = this.api && this.api.npcd && this.api.npcd();
    const h = this.api && this.api.hero && this.api.hero();
    if (!npcd || !h) return;
    this.on = true;
    npcd.cur = { npc: { name: "Cẩm Nang Đồng Hành" }, n: { nodes: {} } };
    const html = richText(jxText, h.name, "Cẩm Nang Đồng Hành");
    const mapped = opts.map(([label, fn]) => {
      if (!fn) return [label, null];
      const wrap = () => fn();
      wrap.giu = true;
      return [label, wrap];
    });
    npcd.choose("msgsel", "InfoText", html, mapped);
  },

  close() {
    this.on = false;
    const npcd = this.api && this.api.npcd && this.api.npcd();
    if (npcd) npcd.close();
  },

  async open() {
    await this.goi("xem");
    this.showMain();
  },

  showMain() {
    const t = this.tt || { mayMan: 0, ttk: 0, ttkMax: 200, vlmt: 0, vlmtMax: 200, chanNguyen: 0, hoMachDon: 0, diemTK: 0, vinhDu: 0, phucDuyen: 0, danhVong: 0, diemHoatDong: 0, hanhHiepLenh: 0 };
    const so = (n) => (n || 0).toLocaleString("vi-VN");
    const txt =
      `Thông tin:<enter>` +
      `<color=green>May Mắn:<color> <color=orange>${so(t.mayMan)}<color><enter>` +
      `<color=green>Tẩy Tủy Kinh:<color> <color=orange>${t.ttk || 0}<color>/<color=green>${t.ttkMax || 200}<color><enter>` +
      `<color=green>Võ Lâm Mật Tịch:<color> <color=orange>${t.vlmt || 0}<color>/<color=green>${t.vlmtMax || 200}<color><enter>` +
      `<color=green>Chân Nguyên:<color> <color=orange>${so(t.chanNguyen)}<color><enter>` +
      `<color=green>Hộ Mạch Đơn:<color> <color=orange>${so(t.hoMachDon)}<color><enter>` +
      `<color=green>Điểm Tống Kim:<color> <color=orange>${so(t.diemTK)}<color><enter>` +
      `<color=green>Điểm Vinh Dự:<color> <color=orange>${so(t.vinhDu)}<color><enter>` +
      `<color=green>Điểm Phúc Duyên:<color> <color=orange>${so(t.phucDuyen)}<color><enter>` +
      `<color=green>Điểm Danh Vọng:<color> <color=orange>${so(t.danhVong)}<color><enter>` +
      `<color=green>Điểm Hoạt Động:<color> <color=orange>${t.diemHoatDong || 0}/100<color> <color=cyan>(Hành Hiệp Lệnh: ${so(t.hanhHiepLenh)})<color>`;
    this.say(txt, [
      ...(this.api && this.api.isAdmin && this.api.isAdmin() ? [["<color=yellow>Thử nghiệm máy chủ (Test Game)<color>", () => { this.close(); if (this.api && this.api.openGM) this.api.openGM(); }]] : []),
      ["Bạn Đồng Hành (Thú cưng)", () => { this.close(); if (this.api && this.api.openThuCung) this.api.openThuCung(); }],
      ["Nhận trạng thái Phi Chiến Đấu", async () => { await this.goi("phichiendau"); this.close(); }],
      ["Giải kẹt nhân vật", () => this.showGiaiKet()],
      ["Sửa lỗi Thần Hành Phù", async () => { await this.goi("fixthp"); this.close(); }],
      ["Hủy vật phẩm", () => this.showHuy()],
      ["Kết thúc đối thoại.", null],
    ]);
  },

  showGiaiKet() {
    this.say("Bạn có chắc chắn rằng bạn đang bị kẹt acc không?", [
      ["Đúng vậy!", async () => { await this.goi("giaiket"); this.close(); }],
      ["Ta nhầm.", () => this.showMain()],
    ]);
  },

  showHuy() {
    const h = this.api && this.api.hero && this.api.hero();
    const bag = (h && h.bag) || [];
    const opts = bag.slice(0, 20).map((it) => {
      const x = ItemDB.item(it.k);
      const ten = (x && x.n) || it.k;
      return [`Hủy: ${ten}${it.n > 1 ? ` (x${it.n})` : ""}`, async () => { await this.goi("huy-vat-pham", { u: it.u }); this.showHuy(); }];
    });
    opts.push(["Quay lại Cẩm Nang", () => this.showMain()], ["Kết thúc đối thoại.", null]);
    this.say(bag.length ? "Chọn vật phẩm trong hành trang muốn hủy vĩnh viễn:" : "Hành trang đang trống.", opts);
  },
};
