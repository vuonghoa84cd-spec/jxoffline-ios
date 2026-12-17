// Truy Phong Đại Loạn Đấu (Đua ngựa) — đã gỡ bỏ hoàn toàn. Giữ lại vỏ hàm để các module khác gọi không lỗi.
"use strict";

const MAP = 863;
const KIND = "đua ngựa";
const BL = 53;
const BL_VE = [7380, 4120];
const CF = { bat: false, maxNgay: 0, phi: 0 };

const loi = (m, code = 400) => { const e = new Error(m); e.code = code; throw e; };
const khong = () => loi("Hoạt động Đua ngựa (Truy Phong Đại Loạn Đấu) đã bị gỡ bỏ.");
const rong = () => null;
const sai = () => false;

function trangThai() {
  return { ok: 1, bat: false, luot: 0, maxNgay: 0, hang1: 0, phi: 0, lich: [] };
}

module.exports = {
  lam: khong,
  trangThai,
  quanTri: () => ({ ok: 1, cf: CF, lich: [] }),
  thu: khong,
  nhip: rong,
  lich: () => ({ pha: "tat", luotNgay: 0 }),
  CF,
  cf: () => CF,
  MAP, KIND, BL, BL_VE,
  dangCo: sai,
  laDuong: sai,
  moBaoDanh: khong,
  batDau: khong,
  ketThuc: khong,
};
