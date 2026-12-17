#!/usr/bin/env node
// Kiểm "ghi đè trạng thái" (đề xuất 4 — bài phân tích 17/12):
// Trình duyệt lưu cả nhân vật (PUT /api/nv -> api.js luuNv); chỉ các trường trong GIU được lấy lại từ bản máy chủ, còn lại lấy bản trình duyệt
// gửi. Trường nào máy chủ tự ghi mà KHÔNG có trong GIU thì lần lưu kế tiếp của trình duyệt (bản cũ) xóa / đè mất — lỗi kiểu Anh Hùng Tháp,
// Ngũ Hành Trận "bị out" ngày 14/12. Tệp này dò mọi chỗ máy chủ gán "h.x = …" / "hero.x = …" trong may-chu/*.js, bỏ các trường trong GIU và các
// trường đã xét là của trình duyệt / không phải nhân vật (KHONG_XET bên dưới, kèm lý do). Còn sót trường mới -> in ra và thoát mã 1.
// Chạy: node tools/kiem-giu.js   (git tự chạy trước mỗi lần lưu mốc — .git/hooks/pre-commit)
"use strict";
const fs = require("fs"), path = require("path");
const GOC = path.join(__dirname, "..");
const MC = path.join(GOC, "may-chu");

// trường máy chủ có ghi nhưng KHÔNG cần giữ (đã xét từng chỗ 17/12)
const KHONG_XET = {
  // không phải nhân vật (biến h / H / n dùng cho vật khác)
  ai: "san-nhim.js: con nhím", mau: "con nhím / quái", phat: "con nhím", han: "ngân sách sát thương (phong-hoa, quai-chung)", luc: "ngân sách sát thương",
  i: "do.js: con trỏ xếp ô", d0: "huyen-bach-kim.js: trên món đồ", lv: "huyen-bach-kim.js: trên món đồ", txt: "huyen-bach-kim.js: trên món đồ",
  // tạm trong 1 lần gọi (xóa trong finally)
  _mk: "mon-khach.js: cờ tạm trong lúc môn khách nhận thưởng",
  // trình duyệt làm chủ, máy chủ chỉ đặt lại khi quản trị / GM / đổi phái / sửa kẹt — xong việc người chơi tải lại nhân vật
  attr: "điểm tiềm năng (api.js luuNv tự kiểm)", pts: "điểm tiềm năng còn", skPts: "điểm kỹ năng còn", skills: "kỹ năng (api.js luuNv tự kiểm)",
  fac: "môn phái (đổi phái: dpV trong GIU)", facKey: "môn phái", camp: "phe", series: "ngũ hành", sex: "giới (api.js luuNv lấy bản máy chủ)",
  start: "hình gốc theo hệ / giới", name: "tên (api.js luuNv lấy bản máy chủ)",
  zone: "chỗ đứng — trình duyệt làm chủ", x: "chỗ đứng", y: "chỗ đứng", viTri: "chỗ đứng (quản trị đưa về Ba Lăng)", fightState: "trạng thái chiến đấu",
  disableTownP: "Cẩm Nang sửa kẹt",
};

const src = fs.readFileSync(path.join(MC, "api.js"), "utf8");
const m = /const GIU = \[([\s\S]*?)\];/.exec(src);
if (!m) { console.error("Không tìm thấy GIU trong may-chu/api.js"); process.exit(2); }
const GIU = new Set([...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]));

const GAN = /\b(h|hero|nv|H|hr|n)\.([A-Za-z_$][\w$]*)\s*(?:=(?![=>])|\+=|-=|\*=|\|\|=|\?\?=|&&=|\+\+|--)/g;
const GAN2 = /\b(h|hero|nv|H)\[\s*["']([A-Za-z_$][\w$]*)["']\s*\]\s*(?:=(?![=>])|\+=|-=)/g;
const thieu = new Map(); // trường -> [tệp:dòng]
for (const f of fs.readdirSync(MC).filter((x) => x.endsWith(".js")).sort()) {
  const dong = fs.readFileSync(path.join(MC, f), "utf8").split("\n");
  dong.forEach((s, i) => {
    const t = s.replace(/\/\/.*$/, "");
    for (const re of [GAN, GAN2]) {
      re.lastIndex = 0; let a;
      while ((a = re.exec(t))) {
        const k = a[2];
        if (GIU.has(k) || k in KHONG_XET) continue;
        if (!thieu.has(k)) thieu.set(k, []);
        thieu.get(k).push(`${f}:${i + 1}`);
      }
    }
  });
}
if (!thieu.size) { console.log(`kiem-giu: OK — ${GIU.size} trường GIU, không có trường máy chủ ghi mà chưa xét.`); process.exit(0); }
console.log("kiem-giu: máy chủ ghi các trường nhân vật CHƯA có trong GIU (may-chu/api.js) — trình duyệt lưu bản cũ sẽ đè mất:");
for (const [k, L] of thieu) console.log(`  ${k}: ${L.slice(0, 5).join(", ")}${L.length > 5 ? ` … (+${L.length - 5})` : ""}`);
console.log("Thêm vào GIU nếu là trạng thái máy chủ quyết; nếu là của trình duyệt / không phải nhân vật thì thêm vào KHONG_XET trong tools/kiem-giu.js kèm lý do.");
process.exit(1);
