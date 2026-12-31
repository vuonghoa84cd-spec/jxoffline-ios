// Cẩm Nang Đồng Hành (ace:ms:4903) — 1:1 theo:
//   - script/global/mel/item/camnangdonghanh.lua
//   - script/partner/partner_manage.lua
//   - script/global/vinh/simcity/plugins/pvatnuoi.lua
//   - script/global/vinh/simcity/plugins/ptieuthiep.lua
"use strict";

const DO = require("./do");
const RT = require("./res-test");
const KM = () => require("./kinh-mach");
const XHD = () => require("./hoat-dong-ngay");

const GIOI_HAN_TTK = 200;
const GIOI_HAN_VLMT = 200;
const CAM_GIAI_KET_MIN = 235;
const CAM_GIAI_KET_MAX = 248;
const BA_LANG = { z: 53, x: 1626 * 32, y: 3179 * 32 };

function damBao(h) {
  if (!h.ace) h.ace = {};
  return h.ace;
}

function thongTin(h, key) {
  const ace = damBao(h);
  const pd = (h.pd && h.pd.diem) | 0;
  const diemTK = (h.diemTk | 0) || (h.ace.diemTK | 0) || 0;
  XHD().ghi(h);
  const hd = XHD().tomTat(h).hd || {};
  return {
    mayMan: DO.NOI.mayMan(h, key) | 0,
    ttk: h.ace.ttk | 0,
    ttkMax: GIOI_HAN_TTK,
    vlmt: h.ace.vlmt | 0,
    vlmtMax: GIOI_HAN_VLMT,
    chanNguyen: h.ace.chanNguyen | 0,
    hoMachDon: (KM().trangThai(h).hoMachDon | 0),
    diemTK,
    vinhDu: h.ace.vinhDu | 0,
    phucDuyen: pd,
    danhVong: (h.danhVong | 0) || (h.ace.danhVong | 0) || 0,
    diemHoatDong: hd.nd | 0,
    hanhHiepLenh: hd.hhl | 0,
  };
}

function capCamNangNeuThieu(h) {
  h.bag = h.bag || [];
  if (h.bag.some((it) => it && it.k === "ace:ms:4903")) return false;
  const x = DO.NOI.BY.get("ace:ms:4903");
  if (!x) return false;
  h.uN = (h.uN | 0) + 1;
  const ok = !!DO.NOI.vaoTui(h, { u: h.uN, k: "ace:ms:4903", n: 1 });
  if (!ok) h.uN--;
  return ok;
}

function lam(h, b, key) {
  const ace = damBao(h);
  const viec = String((b && b.viec) || "xem");

  if (viec === "xem") return { ok: 1, tt: thongTin(h, key) };

  if (viec === "nhan-cam-nang") {
    if ((h.bag || []).some((it) => it && it.k === "ace:ms:4903")) {
      return { ok: 1, msg: "Đã có Cẩm Nang Đồng Hành trong hành trang.", tt: thongTin(h, key) };
    }
    const ok = capCamNangNeuThieu(h);
    return ok
      ? { ok: 1, msg: "Đã nhận Cẩm Nang Đồng Hành vào hành trang!", tt: thongTin(h, key) }
      : { ok: 0, msg: "Hành trang không đủ chỗ trống!", tt: thongTin(h, key) };
  }

  if (viec === "phichiendau") {
    h.fightState = 0;
    return { ok: 1, msg: "Đã nhận trạng thái Phi Chiến Đấu!", fightState: 0, tt: thongTin(h, key) };
  }

  if (viec === "giaiket") {
    const curZ = (h.zone | 0) || 53;
    if (curZ >= CAM_GIAI_KET_MIN && curZ <= CAM_GIAI_KET_MAX) {
      return { ok: 0, msg: "Map này không thể sử dụng tính năng này!" };
    }
    h.zone = BA_LANG.z; h.x = BA_LANG.x; h.y = BA_LANG.y; h.fightState = 0;
    return { ok: 1, msg: "Giải kẹt nhân vật thành công!", tele: BA_LANG, tt: thongTin(h, key) };
  }

  if (viec === "fixthp") {
    h.disableTownP = 0;
    return { ok: 1, msg: "Đã sửa lỗi Thần Hành Phù!", tt: thongTin(h, key) };
  }

  // --- Kiểm tra Res (5 chế độ + 2 vật phẩm mũi tên res:prev / res:next) ---
  if (viec === "res-info") return { ok: 1, resTest: RT.info(h), tt: thongTin(h, key) };
  if (viec === "res-give") return { ...RT.giveItems(h), tt: thongTin(h, key) };
  if (viec === "res-cfg") return { ...RT.setConfig(h, b), tt: thongTin(h, key) };
  if (viec === "res-step") return { ...RT.step(h, (b && b.dir) < 0 ? -1 : 1), tt: thongTin(h, key) };

  // --- DisposeItem ---
  if (viec === "huy-vat-pham") {
    if (h.khoa) return { ok: 0, msg: "Rương và túi đang khóa — hãy mở khóa trước khi hủy vật phẩm!" };
    const u = b.u | 0;
    const idx = (h.bag || []).findIndex((it) => it && it.u === u);
    if (idx < 0) return { ok: 0, msg: "Không tìm thấy vật phẩm trong hành trang." };
    const removed = h.bag.splice(idx, 1)[0];
    return { ok: 1, msg: `Đã hủy vật phẩm: ${DO.tenMon(removed)}`, tt: thongTin(h, key) };
  }

  return { ok: 0, msg: "Không rõ chức năng Cẩm Nang." };
}

module.exports = { lam, thongTin, capCamNangNeuThieu };
