// Gói hằng ngày nhỏ theo XOYO (đề xuất 8 — bài phân tích 17/12, anh Khoai 19:05 "làm tất cả đi"). Luật lấy từ XOYO Ui/uiactivityguide/functioninfo.ini:
//   [龙儿日常] Long Nhi hằng ngày: cấp ≥ 120, mỗi ngày nhận 3 việc ngẫu nhiên — 1 giết quái ở 1 bãi, 1 nói chuyện với 1 NPC, 1 thu thập ở 1 bãi; thưởng
//              Hành Hiệp Lệnh… (XOYO: NPC nói chuyện là Bạch Dực / Tiêu Trấn / Nạp Lan Thanh Thành của Tín sứ — Node không có, dùng 3 NPC mới bên dưới)
//   [墨石老人任务] Mặc Thạch Lão Nhân: mỗi tuần tối đa 140 việc, mỗi việc +10 Thần Cơ, mỗi 20 việc (1 vòng) +20, đủ 7 vòng +100; Thần Cơ đổi đồ
//              (XOYO: "đổi được Văn Cương cấp 1" — món khóa). Việc = giết quái ở 1 bãi hợp cấp (XOYO có nhiều kiểu — Node làm 1 kiểu)
//   [龙脉任务] Long Mạch: Triều Đình Chiêu Mộ Sứ giao, tới bãi, dùng la bàn dò hướng rồi đào; tối đa 5 lần / ngày, xong 3 lần được 1 Tàng Bảo Đồ;
//              đào có lúc ra Rương thần bí (XOYO cần Chìa Long Mạch ở Kỳ Trân Các — Node: mở bằng 1 Xu)
//   Đào kho báu (dig_treasure_2024): dùng Tàng Bảo Đồ -> chỉ 1 chỗ ở 1 bãi, tới nơi đào ra kho báu
//   [猜灯谜] Đoán đèn lồng: 19:30–20:00 hoa đăng xuất hiện, đáp đúng 3 câu liên tiếp thì được thưởng (Node: Hoa Đăng ở Hội Quán, 1 lần thưởng / ngày)
// Trạng thái: h.ace.p5.hnx (h.ace trong GIU). Giết quái: do.js gietQuai gọi giet(h, Z, cho) mỗi con hợp lệ. Vị trí người chơi: the-gioi.js dangChoi
// (nhịp trình duyệt gửi). Số thưởng là của em đặt (XOYO chỉ có luật phía máy khách) — chỉnh ở cau-hinh.json hangNgayXoyo.
"use strict";
const DO = require("./do.js");
const VDE = require("./viem-de.js");
const P5 = require("./p5.js");

const N = DO.NOI, loi = N.loi, M = VDE.MAY;
const { say, Y, R, soVn } = M;
const TG = () => require("./the-gioi.js");
const XHD = () => require("./hoat-dong-ngay.js");
const V = () => require("./p5-vat.js");
const dong = ["Đóng", null];

const GOC = {
  longNhi: { cap: 120, giet: 40, thu: 10, tlThu: 0.35, kn: 3000000, tien: 50000, hhl: 1, knDu: 6000000, xuDu: 2, hhlDu: 2 },
  macThach: { tuan: 140, vong: 20, giet: 30, tc: 10, tcVong: 20, tcHet: 100, kn: 1500000, cap: 90,
    shop: [["Văn Cương cấp 1", "p5:vc:1", 1, 100], ["Tinh Hỏa Than", "ace:ms:4551", 1, 60], ["Huyền Hỏa Than", "ace:ms:3507", 1, 120], ["Đại Tinh Ngọc", "ace:ms:4832", 1, 80]] },
  longMach: { cap: 90, ngay: 5, du: 3, gan: 170, xa: [700, 1500], tlRuong: 0.2, kn: 2000000, tien: 80000, ruong: { tien: 300000, kn: 3000000, xu: 1 } },
  khoBau: { gan: 170, kn: 4000000, tien: 500000, tlXu: 0.3, xu: 3, mon: [["ace:ms:4551", 2]] },
  denLong: { tu: 19.5, den: 20, moMoiLuc: false, kn: 5000000, tien: 200000, xu: 2, hhl: 2, choSai: 8 },
};
const tron = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" ? tron(a[k], v) : v; return o; };
const C = () => tron(GOC, N.CFG.hangNgayXoyo || {});
const hom = () => N.ngayVN(Date.now());
const tuan = () => M.tuanVN(Date.now());
const gioVN = () => (((Date.now() / 3600000) + 7) % 24);
const tenBai = (z) => (N.ZONES.get(z | 0) || {}).n || `bãi ${z}`;
const rnd = (a) => a[Math.floor(Math.random() * a.length)];

function tt(h) {
  const P = P5.p5(h), S = (P.hnx = P.hnx && typeof P.hnx === "object" ? P.hnx : {});
  const d = hom(), w = tuan();
  if (S.ngay !== d) { S.ngay = d; S.ln = null; S.lmN = 0; S.lmXong = 0; S.dl = { xong: 0, chuoi: 0 }; S.mtHom = 0; }
  if (S.tuan !== w) { S.tuan = w; S.mtN = 0; }
  S.tc |= 0; S.tbd |= 0; S.dl = S.dl || { xong: 0, chuoi: 0 };
  return S;
}
// bãi train hợp cấp: 4 bãi cao nhất nhân vật vào được (không bãi bản sao "goc")
function baiHopCap(h) {
  const ds = [...N.ZONES.values()].filter((Z) => N.FARM.has(Z.kind) && !Z.goc && Z.m && Z.m.length && (h.lvl | 0) >= N.capVao(Z)).sort((a, b) => b.lo - a.lo || b.hi - a.hi);
  return ds.slice(0, 4);
}
function kn(h, n) { if (!(n > 0)) return ""; h.exp = (h.exp || 0) + n; const len = N.lenCap(h); return `${soVn(n)} kinh nghiệm${len ? ` (lên ${len} cấp)` : ""}`; }
function tien(h, n) { if (!(n > 0)) return ""; h.gold = (+h.gold || 0) + n; return `${soVn(n)} lượng`; }
function xu(h, n) { if (!(n > 0)) return ""; h.xu = (h.xu | 0) + n; return `${n} Xu`; }
function hhl(h, n) { if (!(n > 0)) return ""; try { const S = XHD().tt(h), c = Math.max(0, Math.min(n, XHD().CF.hhlNgay - S.hhlNgay)); S.hhl += c; S.hhlNgay += c; return c ? `${c} Hành Hiệp Lệnh` : "Hành Hiệp Lệnh hôm nay đã đủ"; } catch { return ""; } }
function mon(h, k, n) { try { V().them(h, k, n); return `${n} ${V().ten(k)}`; } catch { const x = N.BY.get(k); if (x) { N.themChong(h, x, n); return `${n} ${x.n || k}`; } return ""; } }
const ghiHd = (h, tin) => { try { tin.push(...XHD().ghi(h)); } catch {} return tin; };
const noi = (a) => a.filter(Boolean).join(", ");

// ---------- điểm đào (Long Mạch / kho báu): chỗ quái từng chết ở bãi đó (chắc chắn đi được) ----------
const DIEM = new Map(); // zone -> [[x, y], …] (tối đa 300, mới đè cũ)
function ghiDiem(z, x, y) { if (!(x > 0 && y > 0)) return; let L = DIEM.get(z); if (!L) DIEM.set(z, (L = [])); if (L.length < 300) L.push([x, y]); else L[Math.floor(Math.random() * 300)] = [x, y]; }
const HUONG = ["Đông", "Đông Nam", "Nam", "Tây Nam", "Tây", "Tây Bắc", "Bắc", "Đông Bắc"];
function huong(dx, dy) { const a = Math.atan2(dy * 2, dx); return HUONG[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]; }
const kc = (ax, ay, bx, by) => Math.hypot(bx - ax, (by - ay) * 2); // như ldist (bản đồ nghiêng 2:1)
// la bàn: D = { z, x?, y? } -> câu báo + gần đủ để đào?
function laBan(D, tk, gan, xa) {
  const p = TG().dangChoi(tk.ten);
  if (!p || (p.zone | 0) !== (D.z | 0)) return { cau: `La bàn không có phản ứng. Hãy tới ${Y(tenBai(D.z))} rồi dùng lại.`, gan: false };
  if (D.x == null) {
    const L = (DIEM.get(D.z | 0) || []).filter(([x, y]) => { const d = kc(p.x, p.y, x, y); return d >= xa[0] && d <= xa[1]; });
    if (L.length) [D.x, D.y] = rnd(L);
    else { const a = Math.random() * Math.PI * 2, r = xa[0] + Math.random() * (xa[1] - xa[0]); D.x = Math.max(32, Math.round(p.x + Math.cos(a) * r)); D.y = Math.max(32, Math.round(p.y + (Math.sin(a) * r) / 2)); D.uoc = 1; }
  }
  const d = kc(p.x, p.y, D.x, D.y);
  if (d <= gan) return { cau: `Kim la bàn rung mạnh — ${Y("ngay dưới chân")}! Có thể đào được rồi.`, gan: true };
  const buoc = Math.round(d / 10) * 10;
  return { cau: `Kim la bàn chỉ về hướng ${Y(huong(D.x - p.x, D.y - p.y))}, cách khoảng ${Y(soVn(buoc))} bước.${D.uoc && d < 400 ? "<enter>(Chỗ này khó đi thì quanh quẩn gần đó rồi dùng lại — la bàn tìm chỗ khác)" : ""}`, gan: false };
}

// ---------- giết quái (do.js gietQuai) ----------
function giet(h, Z, cho) {
  if (!h || !Z) return;
  if (cho) ghiDiem(Z.id | 0, cho.x, cho.y);
  const P = h.ace && h.ace.p5 && h.ace.p5.hnx; if (!P) return;
  const ln = P.ngay === hom() && P.ln;
  if (ln) for (const v of ln.ds) if (!v.xong && v.z === (Z.id | 0)) {
    if (v.loai === "giet" && v.n < v.can) v.n++;
    else if (v.loai === "thu" && v.n < v.can && Math.random() < C().longNhi.tlThu) v.n++;
  }
  const mt = P.mt; if (mt && mt.z === (Z.id | 0) && mt.n < mt.can) mt.n++;
}

// ---------- Long Nhi hằng ngày ----------
const NPC_NOI = [["mtl", "Mặc Thạch Lão Nhân"], ["lmh", "Triều Đình Chiêu Mộ Sứ"], ["ddl", "Hoa Đăng"]];
const VAT_THU = ["Linh Thảo", "Thiết Mộc Chi", "Tử Kim Quáng", "Hàn Băng Tinh", "Hỏa Long Thạch"];
function lnNhan(h) {
  const S = tt(h), c = C().longNhi;
  if ((h.lvl | 0) < c.cap) loi(`Cần đạt cấp ${c.cap} mới nhận được việc của Long Nhi`);
  if (S.ln) loi("Hôm nay đã nhận việc rồi");
  const B = baiHopCap(h); if (!B.length) loi("Chưa có bãi luyện công hợp cấp");
  const z1 = rnd(B).id, z2 = rnd(B).id, [ma, ten] = rnd(NPC_NOI);
  S.ln = { ds: [{ loai: "giet", z: z1, tb: tenBai(z1), can: c.giet, n: 0 }, { loai: "noi", npc: ma, ten, can: 1, n: 0 }, { loai: "thu", z: z2, tb: tenBai(z2), vat: rnd(VAT_THU), can: c.thu, n: 0 }], du: 0 };
  return lnMo(h, ["Đã nhận 3 việc của Long Nhi."]);
}
function lnDong(v) {
  if (v.loai === "giet") return `Trừ hại: hạ ${v.can} quái ở ${tenBai(v.z)} (${Math.min(v.n, v.can)}/${v.can})`;
  if (v.loai === "noi") return `Đưa thư: gặp ${v.ten} ở Hội Quán Võ Lâm (${v.n ? "đã gặp" : "chưa gặp"})`;
  return `Thu thập: ${v.can} ${v.vat} — đánh quái ở ${tenBai(v.z)} (${Math.min(v.n, v.can)}/${v.can})`;
}
function lnMo(h, tin = []) {
  const S = tt(h), c = C().longNhi;
  const o = [];
  if (!S.ln) o.push(["Nhận 3 việc hôm nay", "lnNhan"]);
  else S.ln.ds.forEach((v, i) => { if (!v.xong && v.n >= v.can) o.push([`Giao việc: ${v.loai === "giet" ? "Trừ hại" : v.loai === "noi" ? "Đưa thư" : "Thu thập"}`, "lnGiao", i]); });
  o.push(["Mở Kiếm Hiệp Bảo Điển (hoạt động hằng ngày)", "hdn"], dong);
  const ds = S.ln ? S.ln.ds.map((v) => (v.xong ? "<color=green>✓ " : "• ") + lnDong(v) + (v.xong ? "<color>" : "")).join("<enter>") : `Đại hiệp cấp ${c.cap} trở lên mỗi ngày nhận được 3 việc: trừ hại, đưa thư, thu thập.`;
  return { ...say(`Long Nhi: Hôm nay có việc nhờ đại hiệp đây.<enter>${ds}`, o), tin };
}
function lnGiao(h, i) {
  const S = tt(h), c = C().longNhi, v = S.ln && S.ln.ds[i | 0];
  if (!v || v.xong) loi("Không có việc này"); if (v.n < v.can) loi("Việc chưa xong");
  v.xong = 1;
  const tin = [`Xong việc của Long Nhi: ${noi([kn(h, M.knCap(h, c.kn)), tien(h, c.tien), hhl(h, c.hhl)])}.`];
  if (!S.ln.du && S.ln.ds.every((x) => x.xong)) { S.ln.du = 1; tin.push(`Xong cả 3 việc hôm nay: ${noi([kn(h, M.knCap(h, c.knDu)), xu(h, c.xuDu), hhl(h, c.hhlDu)])}.`); try { P5.phat(h, "hnx", { ln: 1 }); } catch {} }
  return lnMo(h, ghiHd(h, tin));
}
// NPC khác: "Long Nhi nhờ chuyển thư"
function thuLn(h, ma) { const S = tt(h), v = S.ln && S.ln.ds.find((x) => x.loai === "noi" && x.npc === ma && !x.n); return v; }
function nhanThu(h, ma) { const v = thuLn(h, ma); if (!v) loi("Không có thư"); v.n = 1; return { tin: ["Đã đưa thư của Long Nhi. Về gặp Long Nhi để giao việc."] }; }

// ---------- Mặc Thạch Lão Nhân ----------
function mtMo(h, tin = []) {
  const S = tt(h), c = C().macThach, T = S.mt, o = [];
  const vong = Math.floor((S.mtN | 0) / c.vong);
  if (thuLn(h, "mtl")) o.push(["Long Nhi nhờ chuyển thư", "thu"]);
  if (T && T.n >= T.can) o.push(["Giao việc", "mtGiao"]);
  else if (!T && (S.mtN | 0) < c.tuan) o.push(["Nhận việc", "mtNhan"]);
  else if (T) o.push(["Bỏ việc này (nhận việc khác)", "mtBo"]);
  o.push(["Đổi đồ bằng Thần Cơ", "mtShop"], dong);
  const viec = T ? `Việc đang làm: hạ ${T.can} quái ở ${Y(tenBai(T.z))} (${Math.min(T.n, T.can)}/${T.can}).` : "Chưa nhận việc.";
  return { ...say(`Mặc Thạch Lão Nhân: Lão có nhiều việc vặt cần người giúp.<enter>Tuần này đã làm ${Y(`${S.mtN | 0}/${c.tuan}`)} việc (vòng ${vong}/7) · Thần Cơ: ${Y(S.tc)}<enter>${viec}<enter>Mỗi việc +${c.tc} Thần Cơ, mỗi ${c.vong} việc thêm ${c.tcVong}, đủ ${c.tuan} việc thêm ${c.tcHet}.`, o), tin };
}
function mtNhan(h) {
  const S = tt(h), c = C().macThach; if ((h.lvl | 0) < c.cap) loi(`Cần đạt cấp ${c.cap}`);
  if (S.mt) loi("Đang có việc"); if ((S.mtN | 0) >= c.tuan) loi(`Tuần này đã làm đủ ${c.tuan} việc`);
  const B = baiHopCap(h); if (!B.length) loi("Chưa có bãi hợp cấp");
  { const z = rnd(B).id; S.mt = { z, tb: tenBai(z), can: c.giet, n: 0 }; }
  return mtMo(h, [`Nhận việc Mặc Thạch: hạ ${c.giet} quái ở ${tenBai(S.mt.z)}.`]);
}
function mtGiao(h) {
  const S = tt(h), c = C().macThach, T = S.mt; if (!T || T.n < T.can) loi("Việc chưa xong");
  S.mt = null; S.mtN = (S.mtN | 0) + 1; S.mtHom = (S.mtHom | 0) + 1;
  let tc = c.tc; if (S.mtN % c.vong === 0) tc += c.tcVong; if (S.mtN === c.tuan) tc += c.tcHet;
  S.tc += tc;
  return mtMo(h, ghiHd(h, [`Xong việc Mặc Thạch (${S.mtN}/${c.tuan}): +${tc} Thần Cơ, ${kn(h, M.knCap(h, c.kn))}.`]));
}
function mtShop(h) {
  const S = tt(h), c = C().macThach;
  return say(`Đổi đồ bằng Thần Cơ (đang có ${Y(S.tc)}).`, [...c.shop.map(([t, , n, gia], i) => [`${n} ${t} — ${gia} Thần Cơ`, "mtDoi", i]), ["Trở lại", "mtMo"], dong]);
}
function mtDoi(h, i) {
  const S = tt(h), x = C().macThach.shop[i | 0]; if (!x) loi("Món không rõ");
  if (S.tc < x[3]) loi(`Cần ${x[3]} Thần Cơ`);
  const t = mon(h, x[1], x[2]); if (!t) loi("Không đổi được (hành trang đầy?)");
  S.tc -= x[3];
  return { ...mtShop(h), tin: [`Đổi ${x[3]} Thần Cơ lấy ${t}.`] };
}

// ---------- Long Mạch + Tàng Bảo Đồ ----------
function lmMo(h, tk, tin = []) {
  const S = tt(h), c = C().longMach, o = [];
  if (thuLn(h, "lmh")) o.push(["Long Nhi nhờ chuyển thư", "thu"]);
  let cau = "";
  if (S.lm) {
    const r = laBan(S.lm, tk, c.gan, c.xa); cau = `Đang tìm long mạch ở ${Y(tenBai(S.lm.z))}.<enter>${r.cau}`;
    if (r.gan) o.push(["Đào long mạch", "lmDao"]); o.push(["Dùng la bàn lại", "lmMo"], ["Bỏ việc này", "lmBo"]);
  } else if (S.kb) {
    const r = laBan(S.kb, tk, C().khoBau.gan, c.xa); cau = `Tàng Bảo Đồ chỉ tới ${Y(tenBai(S.kb.z))}.<enter>${r.cau}`;
    if (r.gan) o.push(["Đào kho báu", "kbDao"]); o.push(["Xem lại bản đồ", "lmMo"]);
  } else {
    cau = `Triều đình đang tìm long mạch. Mỗi ngày nhận tối đa ${c.ngay} lần (hôm nay ${S.lmN | 0}), xong ${c.du} lần được 1 Tàng Bảo Đồ.`;
    if ((S.lmN | 0) < c.ngay) o.push(["Nhận việc tìm long mạch", "lmNhan"]);
    if (S.tbd > 0) o.push([`Dùng Tàng Bảo Đồ (còn ${S.tbd})`, "kbDung"]);
  }
  if (S.ruong > 0) o.push([`Mở Rương thần bí (còn ${S.ruong}, tốn 1 Xu)`, "moRuong"]);
  o.push(dong);
  return { ...say(`Triều Đình Chiêu Mộ Sứ: ${cau}<enter>Tàng Bảo Đồ: ${Y(S.tbd)} · Long mạch hôm nay: ${S.lmXong | 0}/${c.du}<enter><color=gray>(Đang làm thì bấm dòng nhiệm vụ ở góc trái để dùng la bàn ở bất cứ đâu)<color>`, o), tin };
}
function lmNhan(h, tk) {
  const S = tt(h), c = C().longMach; if ((h.lvl | 0) < c.cap) loi(`Cần đạt cấp ${c.cap}`);
  if (S.lm || S.kb) loi("Đang có việc đào dở"); if ((S.lmN | 0) >= c.ngay) loi(`Hôm nay đã nhận đủ ${c.ngay} lần`);
  const B = baiHopCap(h); if (!B.length) loi("Chưa có bãi hợp cấp");
  S.lmN = (S.lmN | 0) + 1; { const z = rnd(B).id; S.lm = { z, tb: tenBai(z) }; }
  return lmMo(h, tk, [`Nhận việc tìm long mạch ở ${tenBai(S.lm.z)}.`]);
}
function lmDao(h, tk) {
  const S = tt(h), c = C().longMach; if (!S.lm) loi("Chưa nhận việc");
  if (!laBan(S.lm, tk, c.gan, c.xa).gan) loi("Chưa tới chỗ long mạch");
  S.lm = null; S.lmXong = (S.lmXong | 0) + 1;
  const tin = [`Đào được long mạch: ${noi([kn(h, M.knCap(h, c.kn)), tien(h, c.tien)])}.`];
  if (S.lmXong === c.du) { S.tbd++; tin.push("Xong 3 lần long mạch hôm nay: nhận 1 Tàng Bảo Đồ."); }
  if (Math.random() < c.tlRuong) { S.ruong = (S.ruong | 0) + 1; tin.push("Đào ra 1 Rương thần bí! Mở bằng 1 Xu ở Triều Đình Chiêu Mộ Sứ."); }
  try { P5.phat(h, "hnx", { lm: 1 }); } catch {}
  return lmMo(h, tk, ghiHd(h, tin));
}
function moRuong(h, tk) {
  const S = tt(h), r = C().longMach.ruong; if (!(S.ruong > 0)) loi("Không có rương"); if ((h.xu | 0) < 1) loi("Cần 1 Xu");
  h.xu -= 1; S.ruong--;
  return lmMo(h, tk, [`Mở Rương thần bí: ${noi([kn(h, M.knCap(h, r.kn)), tien(h, r.tien), xu(h, r.xu > 1 ? r.xu : 0)])}.`]);
}
function kbDung(h, tk) {
  const S = tt(h); if (!(S.tbd > 0)) loi("Không có Tàng Bảo Đồ"); if (S.lm || S.kb) loi("Đang có việc đào dở");
  const B = baiHopCap(h); if (!B.length) loi("Chưa có bãi hợp cấp");
  S.tbd--; { const z = rnd(B).id; S.kb = { z, tb: tenBai(z) }; }
  return lmMo(h, tk, [`Mở Tàng Bảo Đồ: kho báu ở ${tenBai(S.kb.z)}.`]);
}
function kbDao(h, tk) {
  const S = tt(h), c = C().khoBau; if (!S.kb) loi("Chưa mở Tàng Bảo Đồ");
  if (!laBan(S.kb, tk, c.gan, C().longMach.xa).gan) loi("Chưa tới chỗ kho báu");
  S.kb = null;
  const t = [kn(h, M.knCap(h, c.kn)), tien(h, c.tien)];
  if (Math.random() < c.tlXu) t.push(xu(h, c.xu));
  for (const [k, n] of c.mon || []) t.push(mon(h, k, n));
  try { P5.phat(h, "hnx", { kb: 1 }); } catch {}
  return lmMo(h, tk, [`Đào được kho báu: ${noi(t)}.`]);
}

// ---------- Đoán đèn lồng ----------
const CAU = [
  ["Con gì đầu dê mình ốc?", ["Con dốc", "Con dê", "Con ốc sên"], 0],
  ["Cái gì càng lau càng ướt?", ["Cái khăn lau", "Cái bàn", "Cái chổi"], 0],
  ["Cái gì của bạn nhưng người khác dùng nhiều hơn bạn?", ["Cái tên", "Cái áo", "Cái bát"], 0],
  ["Con gì không có chân mà đi khắp nơi?", ["Con tàu", "Con rắn", "Con cá"], 0],
  ["Cái gì luôn đi lên mà không bao giờ đi xuống?", ["Tuổi tác", "Mặt trời", "Khói bếp"], 0],
  ["Cây gì không lá không hoa, sáng ra mới mọc tối về đã tan?", ["Cây nấm", "Bóng nắng", "Cây nến"], 1],
  ["Cái gì có răng mà không có miệng?", ["Cái lược", "Cái chén", "Cái quạt"], 0],
  ["Cái gì đầy nước mà không ướt?", ["Đám mây", "Quả dừa", "Cái giếng"], 1],
  ["Ngày lẫn đêm đứng một chân, không ăn mà lớn, gió vần vẫn tươi. Là gì?", ["Cái cây", "Cột đèn", "Con cò"], 0],
  ["Vừa bằng hạt đỗ, ăn giỗ cả làng. Là con gì?", ["Con ruồi", "Con kiến", "Con muỗi"], 0],
  ["Thân em xưa ở bụi tre, mùa đông xếp lại mùa hè mở ra. Là gì?", ["Cái quạt nan", "Cái nón", "Cái chiếu"], 0],
  ["Mình tròn mặt trắng, đi đêm không đèn, ai cũng nhìn lên. Là gì?", ["Mặt trăng", "Ngôi sao", "Đèn lồng"], 0],
  ["Không chân mà chạy rất nhanh, không cánh mà vượt muôn ngàn non xanh?", ["Con gió", "Dòng sông", "Đám mây"], 1],
  ["Cái gì càng chia càng nhiều?", ["Niềm vui", "Tiền bạc", "Cơm"], 0],
  ["Cái gì mà đi thì nằm, đứng cũng nằm, nằm cũng nằm?", ["Bàn chân", "Con rắn", "Cái thuyền"], 0],
  ["Võ Lâm Truyền Kỳ có bao nhiêu hệ ngũ hành?", ["5", "4", "6"], 0],
  ["Môn phái nào thuộc hệ Kim?", ["Thiếu Lâm", "Nga My", "Võ Đang"], 0],
  ["Ngũ hành tương sinh: Kim sinh gì?", ["Thủy", "Mộc", "Hỏa"], 0],
  ["Ngũ hành tương khắc: Thủy khắc gì?", ["Hỏa", "Kim", "Thổ"], 0],
  ["Ngũ hành tương sinh: Mộc sinh gì?", ["Hỏa", "Thổ", "Kim"], 0],
  ["Ngũ hành tương khắc: Mộc khắc gì?", ["Thổ", "Thủy", "Kim"], 0],
  ["Đường Môn thuộc hệ ngũ hành nào?", ["Mộc", "Thổ", "Hỏa"], 0],
  ["Côn Lôn thuộc hệ ngũ hành nào?", ["Thổ", "Kim", "Thủy"], 0],
  ["Thiên Nhẫn Giáo thuộc hệ ngũ hành nào?", ["Hỏa", "Mộc", "Kim"], 0],
  ["Nga My thuộc hệ ngũ hành nào?", ["Thủy", "Hỏa", "Thổ"], 0],
  ["Tống Kim là trận chiến giữa hai phe nào?", ["Tống và Kim", "Tống và Liêu", "Kim và Mông Cổ"], 0],
  ["Rằm tháng Giêng còn gọi là tết gì?", ["Tết Nguyên Tiêu", "Tết Đoan Ngọ", "Tết Trùng Cửu"], 0],
  ["Đèn lồng thường treo nhiều nhất vào dịp nào?", ["Trung Thu", "Thanh Minh", "Đông Chí"], 0],
  ["Một năm có mấy mùa?", ["4", "3", "5"], 0],
  ["Con gì ăn lửa uống nước?", ["Con tàu hơi nước", "Con rồng", "Con đom đóm"], 0],
];
const trong = (c) => C().denLong.moMoiLuc || (gioVN() >= c.tu && gioVN() < c.den);
function dlMo(h, tin = []) {
  const S = tt(h), c = C().denLong, D = S.dl, o = [];
  if (thuLn(h, "ddl")) o.push(["Long Nhi nhờ chuyển thư", "thu"]);
  const gioCau = `${Math.floor(c.tu)}:${String(Math.round((c.tu % 1) * 60)).padStart(2, "0")}–${Math.floor(c.den)}:${String(Math.round((c.den % 1) * 60)).padStart(2, "0")}`;
  if (!trong(c)) { o.push(dong); return { ...say(`Hoa Đăng: Đèn lồng chỉ thắp mỗi tối ${Y(gioCau)}. Đại hiệp hãy quay lại lúc đó.`, o), tin }; }
  if (D.xong) { o.push(dong); return { ...say("Hoa Đăng: Hôm nay đại hiệp đã giải đủ câu đố rồi, mai lại tới nhé!", o), tin }; }
  if (D.cho && Date.now() < D.cho) { o.push(dong); return { ...say(`Hoa Đăng: Vừa đoán sai, chờ ${Math.ceil((D.cho - Date.now()) / 1000)} giây rồi đoán lại nhé.`, o), tin }; }
  // câu mới (không lặp câu vừa hỏi); đáp án đảo vị trí
  let q = Math.floor(Math.random() * CAU.length); if (q === D.q) q = (q + 1) % CAU.length;
  const [hoi, da, dung] = CAU[q], thu = da.map((t, i) => [t, i]).sort(() => Math.random() - 0.5);
  D.q = q; D.dung = thu.findIndex(([, i]) => i === dung);
  thu.forEach(([t], i) => o.push([t, "dlDap", i]));
  o.push(dong);
  return { ...say(`Hoa Đăng: Đáp đúng ${Y("3 câu liên tiếp")} sẽ có thưởng (đang đúng ${D.chuoi | 0}/3).<enter><color=yellow>${hoi}<color>`, o), tin };
}
function dlDap(h, n) {
  const S = tt(h), c = C().denLong, D = S.dl;
  if (!trong(c) || D.xong || D.dung == null) loi("Đèn lồng chưa có câu đố");
  const ok = (n | 0) === D.dung; D.dung = null;
  if (!ok) { D.chuoi = 0; D.cho = Date.now() + c.choSai * 1000; return dlMo(h, ["Đoán sai rồi! Phải đoán lại từ đầu."]); }
  D.chuoi = (D.chuoi | 0) + 1;
  if (D.chuoi < 3) return dlMo(h, [`Đúng rồi! (${D.chuoi}/3)`]);
  D.xong = 1;
  try { P5.phat(h, "hnx", { dl: 1 }); } catch {}
  return { ...say("Hoa Đăng: Giỏi lắm! Đây là phần thưởng của đại hiệp.", [dong]), tin: ghiHd(h, [`Đoán đèn lồng đúng 3 câu: ${noi([kn(h, M.knCap(h, c.kn)), tien(h, c.tien), xu(h, c.xu), hhl(h, c.hhl)])}.`]) };
}

// ---------- đăng ký NPC ----------
function K(ten, tde, lam) { M.dangKy({ ten, tde, dang: () => null, lam }); }
K("lnh", "Long Nhi", (h, b, tk) => {
  switch (b.viec) {
    case "mo": return lnMo(h);
    case "lnNhan": return lnNhan(h);
    case "lnGiao": return lnGiao(h, b.n);
    case "hdn": return VDE.lam(h, { hd: "hdn", viec: "mo" }, tk);
    default: loi("Việc không rõ");
  }
});
K("mtl", "Mặc Thạch Lão Nhân", (h, b) => {
  switch (b.viec) {
    case "mo": case "mtMo": return mtMo(h);
    case "thu": return { ...nhanThu(h, "mtl"), ...mtMo(h) };
    case "mtNhan": return mtNhan(h);
    case "mtGiao": return mtGiao(h);
    case "mtBo": { const S = tt(h); S.mt = null; return mtMo(h, ["Đã bỏ việc."]); }
    case "mtShop": return mtShop(h);
    case "mtDoi": return mtDoi(h, b.n);
    default: loi("Việc không rõ");
  }
});
K("lmh", "Triều Đình Chiêu Mộ Sứ", (h, b, tk) => {
  switch (b.viec) {
    case "mo": case "lmMo": return lmMo(h, tk);
    case "thu": return { ...nhanThu(h, "lmh"), ...lmMo(h, tk) };
    case "lmNhan": return lmNhan(h, tk);
    case "lmDao": return lmDao(h, tk);
    case "lmBo": { const S = tt(h); S.lm = null; return lmMo(h, tk, ["Đã bỏ việc tìm long mạch."]); }
    case "moRuong": return moRuong(h, tk);
    case "kbDung": return kbDung(h, tk);
    case "kbDao": return kbDao(h, tk);
    default: loi("Việc không rõ");
  }
});
K("ddl", "Hoa Đăng", (h, b) => {
  switch (b.viec) {
    case "mo": return dlMo(h);
    case "thu": return { ...nhanThu(h, "ddl"), ...dlMo(h) };
    case "dlDap": return dlDap(h, b.n);
    default: loi("Việc không rõ");
  }
});

// ---------- Kiếm Hiệp Bảo Điển (hoat-dong-ngay.js HD): đếm lượt hôm nay ----------
const homNay = (h) => { const P = h.ace && h.ace.p5 && h.ace.p5.hnx; return P && P.ngay === hom() ? P : null; };
const HD_THEM = [
  ["lnh", "Long Nhi hằng ngày", (h) => { const P = homNay(h); return P && P.ln ? P.ln.ds.filter((v) => v.xong).length : 0; }, [[3, 10, 2]], null],
  ["mtl", "Mặc Thạch Lão Nhân", (h) => { const P = homNay(h); return P ? P.mtHom | 0 : 0; }, [[1, 5, 1], [5, 5, 1]], { kn: 1500000, tien: 50000, knHM: 3000000, xu: 1 }],
  ["lmh", "Long Mạch", (h) => { const P = homNay(h); return P ? P.lmXong | 0 : 0; }, [[3, 10, 2]], null],
  ["ddl", "Đoán đèn lồng", (h) => { const P = homNay(h); return P && P.dl ? P.dl.xong | 0 : 0; }, [[1, 5, 1]], null],
];
try { const L = XHD().HD; for (const x of HD_THEM) if (!L.some((y) => y[0] === x[0])) L.push(x); } catch (e) { console.error("[hang-ngay-xoyo] không gắn được vào Kiếm Hiệp Bảo Điển:", e.message); }

module.exports = { giet, tt, C, CAU, _thu: { laBan, DIEM, baiHopCap } };
