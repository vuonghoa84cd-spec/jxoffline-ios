// Vật phẩm thật của Phần 5 (anh Khoai 12/12/2026 21:20: "vật phẩm đi kèm ... nếu node chưa có thì lấy tài nguyên jx9 / xoyo bổ sung").
// Món nằm ở assets/data/p5-items.json (khóa "p5:<nhóm>:<id XOYO/JX9>", hình XOYO), do.js nạp vào N.BY.
// Kho chung cho các hệ: đếm = số trong hành trang + phần "kho tạm" cũ (ao[ak], số ảo của bản trước hoặc khi hành trang đầy);
// tiêu: trừ kho tạm trước rồi tới hành trang; nhận: vào hành trang, hành trang đầy thì gửi kho tạm (không mất).
"use strict";
const DO = require("./do.js");
const N = DO.NOI;

function demTui(h, k) { let n = 0; for (const it of h.bag || []) if (it && it.k === k) n += (it.n | 0) || 1; return n; }
function truTui(h, k, n) {
  let can = n;
  for (let i = (h.bag || []).length - 1; i >= 0 && can > 0; i--) {
    const it = h.bag[i]; if (!it || it.k !== k) continue;
    const c = (it.n | 0) || 1;
    if (c <= can) { can -= c; h.bag.splice(i, 1); } else { it.n = c - can; can = 0; }
  }
  return can === 0;
}
const ten = (k) => String((N.BY.get(k) || {}).n || k).trim();
const aoCo = (ao, ak) => (ao && ak != null ? Math.max(0, ao[ak] | 0) : 0);
function co(h, k, ao, ak) { return demTui(h, k) + aoCo(ao, ak); }
function bot(h, k, n, ao, ak) {
  n = n | 0; if (n <= 0) return;
  const c = co(h, k, ao, ak);
  if (c < n) N.loi(`Thiếu ${ten(k)} (cần ${n}, có ${c})`);
  const a = Math.min(aoCo(ao, ak), n);
  if (a) { ao[ak] -= a; if (!ao[ak]) delete ao[ak]; }
  if (n - a > 0) truTui(h, k, n - a);
}
// trả về số món vào hành trang (phần còn lại vào kho tạm)
function them(h, k, n, ao, ak) {
  n = n | 0; if (n <= 0) return 0;
  const x = N.BY.get(k);
  if (x) {
    h.bag = h.bag || [];
    // trang bị (phi phong, trang sức...): tạo đủ ngũ hành + dòng thuộc tính + nguồn như Hội Quán (rà soát 13/12 — trước đây vào túi dạng chồng {k,n} trơn)
    if (N.laTB({ k: x.k })) {
      let v = 0;
      for (; v < n; v++) { const r = require("./hoi-quan.js").phatItem(h, x.k, 1); if (!r.ok) break; }
      if (v === n) return n;
      if (ao && ak != null) { ao[ak] = aoCo(ao, ak) + (n - v); return v; }
      N.loi("Hành trang không đủ chỗ trống!");
    }
    try { N.themChong(h, x, n, 0, false); N.donChong(h, x.k); return n; } catch {}
  }
  if (ao && ak != null) { ao[ak] = aoCo(ao, ak) + n; return 0; }
  N.loi("Hành trang không đủ chỗ trống!");
}
// nhận rồi báo câu
function thongBao(h, k, n, ao, ak) { const v = them(h, k, n, ao, ak); return v === n ? `${n} ${ten(k)}` : `${n} ${ten(k)} (hành trang đầy — ${n - v} cái gửi kho tạm của hệ)`; }
module.exports = { co, bot, them, thongBao, ten, demTui, truTui };
