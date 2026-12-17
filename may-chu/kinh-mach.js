// Hệ thống Kinh Mạch 1:1 ACEV5 (theo script/global/meridian/prototype.lua + settings/meridian/*)
// POST /api/kinh-mach { o, viec: "xem" | "xung-huyet" | "phe-vo-cong", mId }
"use strict";

const fs = require("fs");
const path = require("path");
const DO = require("./do");

const ROOT = path.join(__dirname, "..");
const DATA = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, "assets/data/ace-meridian.json"), "utf8")); }
  catch { return { maxCN: 5000000, hmdKey: "ace:ms:3203", rates: [], costs: [], meridians: [] }; }
})();
const MAX_CN = Math.max(5000000, DATA.maxCN | 0);

const HMD_KEY = DATA.hmdKey || "ace:ms:3203";

function damBao(h) {
  if (!h.ace) h.ace = {};
  if (!Array.isArray(h.ace.meridian) || h.ace.meridian.length !== 8) {
    h.ace.meridian = [0, 0, 0, 0, 0, 0, 0, 0];
  }
  if (h.ace.hoMachDon == null) h.ace.hoMachDon = 0;
  if (!h.ace.meridianSpent || typeof h.ace.meridianSpent !== "object") {
    h.ace.meridianSpent = { cn: 0, hmd: 0 };
  } else {
    h.ace.meridianSpent.cn = Math.max(0, h.ace.meridianSpent.cn | 0);
    h.ace.meridianSpent.hmd = Math.max(0, h.ace.meridianSpent.hmd | 0);
  }
  // Tự quy đổi item Hộ Mạch Đơn cũ trong hành trang sang điểm tích lũy h.ace.hoMachDon
  if (Array.isArray(h.bag)) {
    for (let i = h.bag.length - 1; i >= 0; i--) {
      const it = h.bag[i];
      if (it && it.k === HMD_KEY) {
        h.ace.hoMachDon = (h.ace.hoMachDon | 0) + ((it.n | 0) || 1);
        h.bag.splice(i, 1);
      }
    }
  }
  return h.ace;
}

function demHMD(h) {
  const ace = damBao(h);
  return ace.hoMachDon | 0;
}

function truHMD(h, count) {
  const ace = damBao(h);
  const have = ace.hoMachDon | 0;
  if (have < count) return false;
  ace.hoMachDon = have - count;
  return true;
}

function tongChiPhiDaThong(levels) {
  let cn = 0;
  let hmd = 0;
  for (let idx = 0; idx < 8; idx++) {
    const lvMax = Math.max(0, Math.min(16, (levels && levels[idx]) | 0));
    if (!lvMax) continue;
    const mDef = DATA.meridians.find((m) => m.id === idx + 1);
    for (let lv = 0; lv < lvMax; lv++) {
      const node = mDef && mDef.nodes[lv];
      const costCN = (node && node.costCN) || DATA.costs[lv] || DATA.costs[Math.floor(lv / 4)] || 1000;
      const costHMD = (node && node.costHMD) || (DATA.costsHMD && DATA.costsHMD[lv]) || Math.round(costCN / 10);
      cn += costCN;
      hmd += costHMD;
    }
  }
  return { cn, hmd };
}

function tinhHoanTra(ace) {
  const base = tongChiPhiDaThong(ace.meridian);
  const spent = ace.meridianSpent || { cn: 0, hmd: 0 };
  return {
    cn: Math.max(base.cn, spent.cn | 0),
    hmd: Math.max(base.hmd, spent.hmd | 0),
  };
}

function trangThai(h) {
  const ace = damBao(h);
  const refund = tinhHoanTra(ace);
  return {
    levels: ace.meridian.slice(),
    chanNguyen: ace.chanNguyen | 0,
    maxCN: MAX_CN,
    hoMachDon: demHMD(h),
    refundCN: refund.cn,
    refundHMD: refund.hmd,
  };
}

function lam(h, b) {
  const ace = damBao(h);
  const viec = String((b && b.viec) || "xem");
  if (viec === "xem") return { ok: 1, km: trangThai(h) };

  if (viec === "xung-huyet") {
    const mId = b && b.mId | 0;
    if (mId < 1 || mId > 8) return { ok: 0, msg: "Kinh mạch không hợp lệ." };
    const idx = mId - 1;
    const lv = ace.meridian[idx] | 0;
    if (lv >= 16) return { ok: 0, msg: "Kinh mạch này đã đả thông tối đa (16/16)!", km: trangThai(h) };

    const mDef = DATA.meridians.find((m) => m.id === mId);
    const node = mDef && mDef.nodes[lv];
    const costCN = (node && node.costCN) || DATA.costs[lv] || DATA.costs[Math.floor(lv / 4)] || 1000;
    const costHMD = (node && node.costHMD) || (DATA.costsHMD && DATA.costsHMD[lv]) || Math.round(costCN / 10);
    const rate = (node && node.rate) ?? (DATA.rates[lv] || 55);

    const cn = ace.chanNguyen | 0;
    const hmd = demHMD(h);
    if (cn < costCN) return { ok: 0, msg: `Không đủ Chân Nguyên (cần ${costCN}, đang có ${cn})!`, km: trangThai(h) };
    if (hmd < costHMD) return { ok: 0, msg: `Không đủ điểm Hộ Mạch Đơn (cần ${costHMD}, đang có ${hmd})!`, km: trangThai(h) };

    // Trừ Chân Nguyên & Hộ Mạch Đơn chuẩn prototype.lua
    ace.chanNguyen = cn - costCN;
    truHMD(h, costHMD);
    ace.meridianSpent.cn = (ace.meridianSpent.cn | 0) + costCN;
    ace.meridianSpent.hmd = (ace.meridianSpent.hmd | 0) + costHMD;
    const roll = Math.floor(Math.random() * 10000) + 1;
    const success = roll <= rate * 100;
    if (success) {
      ace.meridian[idx] = lv + 1;
      const tenHuyet = (node && node.name) || `Huyệt ${lv + 1}`;
      return {
        ok: 1,
        success: 1,
        msg: `Xung huyệt [${mDef ? mDef.name : `Mạch ${mId}`} - ${tenHuyet}] THÀNH CÔNG! (Cấp ${lv + 1}/16)`,
        km: trangThai(h),
      };
    }
    return {
      ok: 1,
      success: 0,
      msg: `Xung huyệt [${mDef ? mDef.name : `Mạch ${mId}`}] thất bại (tỷ lệ ${rate}%), giữ nguyên cấp ${lv}/16.`,
      km: trangThai(h),
    };
  }

  if (viec === "phe-vo-cong") {
    const daThong = ace.meridian.some((lv) => (lv | 0) > 0);
    const refund = tinhHoanTra(ace);
    if (!daThong && refund.cn <= 0 && refund.hmd <= 0) {
      return { ok: 0, msg: "Chưa đả thông kinh mạch nào để phế võ công.", km: trangThai(h) };
    }
    ace.meridian = [0, 0, 0, 0, 0, 0, 0, 0];
    ace.meridianSpent = { cn: 0, hmd: 0 };
    ace.chanNguyen = (ace.chanNguyen | 0) + refund.cn;
    ace.hoMachDon = (ace.hoMachDon | 0) + refund.hmd;
    return {
      ok: 1,
      success: 1,
      refundCN: refund.cn,
      refundHMD: refund.hmd,
      msg: `Phế võ công thành công! Hoàn trả ${refund.cn.toLocaleString("vi-VN")} Chân Nguyên và ${refund.hmd.toLocaleString("vi-VN")} Hộ Mạch Đơn.`,
      km: trangThai(h),
    };
  }

  return { ok: 0, msg: "Không rõ lệnh kinh mạch." };
}

// Nguồn thưởng Kinh Mạch (Chân Nguyên + Hộ Mạch Đơn tỉ lệ ~10:1 theo nhịp cày solo)
const CN_RULES = {
  datau:    { add: 15,  hmd: 2,   maxLan: 100, ten: "Dã Tẩu" },
  satthu:   { add: 10,  hmd: 1,   maxLan: 100, ten: "Sát Thủ" },
  vuotai:   { add: 800, hmd: 80,  maxLan: 2,   ten: "Vượt Ải" },
  viemde:   { add: 800, hmd: 80,  maxLan: 2,   ten: "Viêm Đế" },
  tongkim:  { add: 500, hmd: 50,  maxLan: 3,   ten: "Tống Kim" },
  bosstg:   { add: 500, hmd: 50,  maxLan: 5,   ten: "Boss Hoàng Kim" },
  pld:      { add: 200, hmd: 20,  maxLan: 3,   ten: "Phong Lăng Độ" },
  minhchu:  { add: 250, hmd: 25,  maxLan: 3,   ten: "Võ Lâm Minh Chủ" },
  phonghoa: { add: 400, hmd: 40,  maxLan: 3,   ten: "Phong Hỏa" },
  baoloan:  { add: 300, hmd: 30,  maxLan: 10,  ten: "Bạo Loạn" },
  sannhim:  { add: 80,  hmd: 8,   maxLan: 10,  ten: "Săn Nhím" },
  aht:      { add: 300, hmd: 30,  maxLan: 10,  ten: "Anh Hùng Tháp" },
  nht:      { add: 800, hmd: 80,  maxLan: 2,   ten: "Ngũ Hành Trận" },
  lmtc:     { add: 200, hmd: 20,  maxLan: 5,   ten: "Long Môn Tiêu Cục" },
  hdn:      { add: 300, hmd: 30,  maxLan: 4,   ten: "Hoạt Động Ngày" },
};
function ngayVN() { return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); }
function addKinhMach(h, cn, hmd = 0) {
  if (!h) return { added: 0, addedHmd: 0 };
  const ace = damBao(h);
  const cur = ace.chanNguyen | 0;
  const added = Math.max(0, Math.min(Math.round(+cn || 0), MAX_CN - cur));
  const addedHmd = Math.max(0, Math.round(+hmd || 0));
  if (added > 0) ace.chanNguyen = cur + added;
  if (addedHmd > 0) ace.hoMachDon = (ace.hoMachDon | 0) + addedHmd;
  return { added, addedHmd, chanNguyen: ace.chanNguyen | 0, hoMachDon: ace.hoMachDon | 0 };
}
function congKinhMach(h, nguon, mult = 1) {
  const rule = CN_RULES[nguon];
  if (!h || !rule) return { added: 0, addedHmd: 0, msg: "" };
  const ace = damBao(h);
  const d = ngayVN();
  if (!ace.cnNgay || ace.cnNgay.d !== d) ace.cnNgay = { d };
  const da = ace.cnNgay[nguon] | 0;
  if (da >= rule.maxLan) return { added: 0, addedHmd: 0, msg: "" };
  const m = Math.max(0.1, +mult || 1);
  const res = addKinhMach(h, (rule.add | 0) * m, (rule.hmd | 0) * m);
  ace.cnNgay[nguon] = da + 1;
  if (res.added <= 0 && res.addedHmd <= 0) return { added: 0, addedHmd: 0, msg: "" };
  const p = [];
  if (res.added > 0) p.push(`+${res.added.toLocaleString("vi-VN")} Chân Nguyên`);
  if (res.addedHmd > 0) p.push(`+${res.addedHmd.toLocaleString("vi-VN")} Hộ Mạch Đơn`);
  return {
    added: res.added, addedHmd: res.addedHmd, lan: da + 1, maxLan: rule.maxLan,
    msg: `Nhận ${p.join(", ")} (${rule.ten} ${da + 1}/${rule.maxLan} hôm nay)`,
  };
}
function congChanNguyen(h, nguon) { return congKinhMach(h, nguon, 1); }

module.exports = { lam, trangThai, congChanNguyen, congKinhMach, addKinhMach, CN_RULES, DATA };
