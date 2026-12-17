// Lệnh bài GM Test Server (ace:ms:4890) — lối vào nhanh mọi tính năng phần 5 để thử trên điện thoại (anh Khoai 13/12/2026 18:40).
//   - Mỗi nhân vật được phát 1 lệnh bài (1 lần) khi vào game; chuột phải / chạm "Sử dụng" -> bảng chọn.
//   - Mở thẳng: Thành Tựu, Thú cưng, Môn Khách, Kinh mạch mở rộng, Phi phong sao, Huyền Kim·Bạch Kim, Nung luyện, Danh Hiệp, Bộ lệnh bài,
//     Trùng sinh 6–7, Hoạt động hằng ngày, Mộc Nhân Hạng.
//   - Gói vật phẩm thử nghiệm, + Xu / lượng, lên cấp 200, trùng sinh nhanh tới lần 5 (để thử TS6–7).
// Bật / tắt: cau-hinh.json p5.gmTest { bat, chiAdmin, phat, xu, luong, goi: [[khóa, số], ...] }. Tắt khi mở máy chủ thật.
"use strict";
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");
const P5V = require("./p5-vat.js");
const HQ = () => require("./hoi-quan.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, Y, soVn } = M;
const dong = ["Đóng", null];
const LB = "ace:ms:4890";
const GOC = {
  bat: false, chiAdmin: true, phat: false, xu: 5000, luong: 500000000,
  goi: [
    // Danh Hiệp
    ["p5:dh:5562", 5], ["p5:dh:6872", 5], ["p5:dh:5563", 20], ["p5:dh:6873", 20], ["p5:dh:5564", 10], ["p5:dh:6874", 10],
    // Môn Khách
    ["p5:mk:4345", 10], ["p5:mk:4346", 10], ["p5:mk:4347", 5],
    // Kinh mạch mở rộng
    ["p5:km:4134", 20], ["p5:km:4962", 20], ["p5:km:4964", 10], ["p5:km:4963", 20],
    // Phi phong sao + Thiên Cang Phù
    ["p5:pp:5017", 10], ["p5:pp:5047", 5], ["p5:ss:1", 2], ["p5:ss:2", 2], ["p5:ss:3", 2],
    ["ace:ms:4552", 10], ["ace:ms:4550", 10], ["ace:ms:4551", 10], ["ace:ms:4553", 10], ["ace:ms:4546", 10], ["ace:ms:4547", 10], ["ace:ms:4549", 10],
    // Huyền Kim / Bạch Kim
    ["p5:hk:2", 5], ["p5:ct:2", 5], ["ace:ms:3153", 20], ["ace:ms:3507", 10], ["ace:ms:2312", 20],
    // Nung luyện
    ["ace:ms:3810", 50], ["ace:ms:3811", 20], ["p5:vc:1", 5],
    // Thú cưng
    ["ace:ms:3453", 1], ["ace:ms:3455", 10],
    // Bộ lệnh bài: Thanh Câu, Tinh Sương
    ["ace:ms:4867", 2], ["ace:ms:4877", 2],
  ],
};
const C = () => ({ ...GOC, ...((N.CFG.p5 && N.CFG.p5.gmTest) || {}) });
const duoc = (tk) => { const c = C(); return c.bat && (!c.chiAdmin || (tk && tk.admin)); };

// [tên, hd, viec]
const TN = [
  ["Thành Tựu", "tt"], ["Thú cưng (Bạn Đồng Hành)", "tc"], ["Môn Khách", "mk"], ["Kinh mạch mở rộng", "kmr"],
  ["Phi phong sao + Thiên Cang Phù", "pp"], ["Huyền Kim · Bạch Kim", "hbk"], ["Nung luyện (Văn Cương)", "nl"], ["Danh Hiệp", "dh"],
  ["Bộ lệnh bài Phong Vân / Tinh Thần", "lb"], ["Trùng sinh 6–7 (Tuyệt Đỉnh Vũ Đế)", "ts"], ["Hoạt động hằng ngày", "hdn"], ["Mộc Nhân Hạng", "mnh"],
];
const tsCua = (h) => (h.ace && h.ace.trungSinh) | 0;

function mo(h) {
  const o = TN.map(([t], i) => [t, "di", String(i)]);
  o.push(["» Đo hiệu năng máy này (40 giây)", "do"], ["» Nhận gói vật phẩm thử nghiệm", "goi"], ["» Nhận Xu + lượng", "tien"], ["» Lên cấp 200", "cap"]);
  if (tsCua(h) < 5) o.push(["» Trùng sinh nhanh tới lần 5 (để thử TS6–7)", "tsHoi"]);
  o.push(dong);
  return say(`Thử nghiệm Phần 5 — chọn tính năng muốn thử.<enter>Cấp ${Y(h.lvl | 0)}, trùng sinh ${Y(tsCua(h))}, ${Y(soVn(h.xu | 0))} Xu.`, o);
}
function goi(h) {
  const tin = [], thieu = [];
  for (const [k, n] of C().goi || []) {
    if (!N.BY.get(k)) { thieu.push(k); continue; }
    try { P5V.them(h, k, n | 0); tin.push(`${n} ${P5V.ten(k)}`); } catch { thieu.push(P5V.ten(k)); }
  }
  const t = [`Đã nhận: ${tin.join(", ") || "—"}.`];
  if (thieu.length) t.push(`Chưa nhận được (hành trang đầy hoặc chưa có món): ${thieu.join(", ")}. Dọn túi rồi nhận lại.`);
  return { talk: t, tin: [`Nhận gói thử nghiệm phần 5 (${tin.length} loại)`] };
}
function tien(h) {
  const c = C(); h.xu = (h.xu | 0) + (c.xu | 0); h.gold = (+h.gold || 0) + (+c.luong || 0);
  return { talk: [`Nhận ${soVn(c.xu | 0)} Xu và ${soVn(+c.luong || 0)} lượng.`] };
}
function cap(h) { h.lvl = Math.min(200, DO.MAX_LEVEL || 200); h.exp = 0; return { talk: [`Đã lên cấp ${h.lvl}. Nếu thanh trạng thái chưa đổi, thoát ra vào lại.`] }; }
function tsNhanh(h) {
  const ds = HQ().TS_CONFIG || []; let lan = tsCua(h);
  for (const cfg of ds) if (cfg.lan > lan && cfg.lan <= 5) { HQ().apTs(h, cfg); lan = cfg.lan; }
  h.lvl = 200; h.exp = 0;
  return { talk: [`Đã trùng sinh tới lần ${lan} và lên cấp 200 (điểm tiềm năng / kỹ năng đã tẩy — nhớ cộng lại). Giờ mở "Trùng sinh 6–7" để thử.`] };
}

// kết quả Đo hiệu năng của máy người chơi (dohieunang.js) -> du-lieu/hieu-nang.jsonl (mỗi dòng 1 lần đo) + nhật ký máy (rà soát 13/12)
function ghiHn(h, b, tk) {
  const kq = b && b.kq; if (!kq || typeof kq !== "object") loi("Thiếu kết quả đo");
  const dong = JSON.stringify({ luc: new Date().toISOString(), tk: tk && tk.ten, nv: h.name, ...kq });
  if (dong.length > 20000) loi("Kết quả đo quá dài");
  try {
    const fs = require("fs"), path = require("path");
    const thu = process.env.VL_DU_LIEU || path.join(__dirname, "..", "du-lieu");
    fs.appendFileSync(path.join(thu, "hieu-nang.jsonl"), dong + "\n");
  } catch (e) { console.log("[hiệu năng] không ghi được:", e.message); }
  try { const k = kq.kq || [], m = kq.may || {}; console.log(`[hiệu năng] ${h.name}: ${m.vp ? m.vp.join("x") : "?"} dpr ${m.dpr} ${m.gpu || ""} — ${k.map((r) => `${r.ten} ${r.fps}`).join(" | ")}`); } catch {}
  return { daGhi: 1 }; // trình duyệt chỉ xoá bản lưu chờ gửi khi thấy daGhi
}

const K = {
  ten: "gmt", tde: "Thử nghiệm Phần 5", dang: () => null,
  lam(h, b, tk) {
    if (b.viec === "hn") return ghiHn(h, b, tk); // kết quả Đo hiệu năng (Trợ Thủ → Khác — anh Khoai 17/12): nhận cả khi tắt bảng thử nghiệm
    if (!duoc(tk)) loi("Bảng thử nghiệm chỉ dùng khi máy chủ bật chế độ thử nghiệm");
    switch (b.viec) {
      case "mo": return mo(h);
      case "di": { const x = TN[b.n | 0]; if (!x) loi("Tính năng không rõ"); return VDE.lam(h, { hd: x[1], viec: "mo" }, tk); }
      case "goi": return goi(h);
      case "tien": return tien(h);
      case "cap": return cap(h);
      case "tsHoi": return say(`Trùng sinh nhanh tới lần 5? Nhân vật về cấp 200, ${Y("tẩy điểm tiềm năng và kỹ năng")} như trùng sinh thật.`, [["Đồng ý", "ts5"], ["Trở lại", "mo"], dong]);
      case "ts5": return tsNhanh(h);
      case "do": return { moUi: "hn" }; // trình duyệt chạy src/game/dohieunang.js
      case "hn": return ghiHn(h, b, tk);
      default: loi("Việc không rõ");
    }
  },
};
M.dangKy(K);

// phát 1 lệnh bài cho mỗi nhân vật (1 lần) — gọi từ api.js nhịp
function nhip(h, tk) {
  const c = C(); if (!c.phat || !duoc(tk)) return false;
  const S = P5.p5(h); if (S.gmt) return false;
  if (P5V.demTui(h, LB) > 0) { S.gmt = 1; return false; }
  try { P5V.them(h, LB, 1); S.gmt = 1; return true; } catch { return false; }
}
module.exports = { K, nhip, C };
