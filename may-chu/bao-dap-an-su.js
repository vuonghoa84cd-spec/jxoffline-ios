// Sự kiện Báo Đáp Ân Sư — đã gỡ bỏ hoàn toàn. Giữ lại vỏ hàm để các module khác gọi không lỗi.
"use strict";

const RUOU = "ms:2572";
const TRA = "ms:2573";
const TO = "ms:2574";
const CHI = "ms:2575";
const TDUOC = "ms:2576";
const NEN = "ms:1817";
const HB = { tt: "ms:2577", ns: "ms:2578", td: "ms:2579" };

const loi = (m, code = 400) => { const e = new Error(m); e.code = code; throw e; };
const khong = () => loi("Hoạt động Báo Đáp Ân Sư đã bị gỡ bỏ.");
const rong = () => null;
const mang = () => [];
const sai = () => false;

function cf() {
  return {
    bat: false,
    tu: "",
    den: "",
    moHet: "",
    giaTo: 0,
    kyNang: { toiDa: 1 },
  };
}

function luat() {
  return null;
}

module.exports = {
  lam: khong,
  luat,
  cf,
  moHuongBao: khong,
  moHb: khong,
  roiChi: rong,
  dang: sai,
  khoa72: rong,
  k72Bao: rong,
  thuongNguon: mang,
  ruouDauLinh: rong,
  nenDoi: khong,
  nhanNen: rong,
  heSoNen: () => 1,
  ccCon: mang,
  huongDan: () => "Hoạt động Báo Đáp Ân Sư đã bị gỡ bỏ.",
  MD: {},
  RUOU, TRA, TO, CHI, TDUOC, NEN, HB,
};
