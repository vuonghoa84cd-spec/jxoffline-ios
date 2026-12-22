// Viêm Đế Bảo Tàng — phía trình duyệt (anh Khoai 11/12/2026, làm lại theo script JX 9.0 missions/yandibaozang; máy chủ: may-chu/viem-de.js).
// Quái chung cả đội = VdDoi (vadoi.js taoDoi — như Vượt Ải tổ đội). main.js gắn sẵn: VdDoi.api.sinh (quái), ViemDe.api, kênh tức thời "vd" / "vdh" / "vdt",
// hồi sinh (ViemDe.goi chet), nhịp (vdKq -> thuong, vdDi, vdPhong), Bí Bảo (moBao), bảng nhiệm vụ (nhiemVu), "Rời bảo tàng" (bamRoi), công cụ thử (xuLy), tick.
import { Net } from "./net.js";
import { taoDoi } from "./vadoi.js";
import { HdXoyo, BacDau } from "./hdxoyo.js";
import { KiemGia } from "./kiemgia.js"; // Kiếm Gia Mê Cung — vật trong gian, thanh tiến độ (soát lại 5b, 17/12) // khung Mộc Nhân Hạng / Long Môn Tiêu Cục / Hoạt động hằng ngày (anh Khoai 11/12)

// bãi phòng riêng chạy trên bộ máy Viêm Đế: Viêm Đế, Anh Hùng Tháp, Ngũ Hành Trận (anh Khoai 11/12 — may-chu/anh-hung-thap.js, ngu-hanh-tran.js)
const KINDS = new Set(["viêm đế", "anh hùng tháp", "ngũ hành trận", "thiên trì", "kiếm gia mê cung", "nguyệt ca đảo", "ác lang cốc", "võ đài", "tỉ thí", "trường đua", "phù ly", "linh lung tháp"]); // + phó bản JX9 (may-chu/pho-ban-jx9.js — đề xuất 9, 17/12)
export const laVd = (z) => !!z && KINDS.has(z.kind);
export const VdDoi = taoDoi({ vao: "vdVao", dan: "vdd", vt: "vdh", an: "vdAn" });

const TEN = "Bình Bình cô nương";
const LOAI = { de: "đệ tử", boss: "thủ lĩnh", no: "4 boss Nộ", cuoi: "Lương Mi Nhi" };

export const ViemDe = {
  api: null,
  S: { ra: -1e9, phut: -1, ket: 0, dot: 0, pha: "" },

  // chỗ đứng máy chủ gửi (px bản đồ web) -> điểm đi được gần nhất
  diem(w, x, y) {
    if (!w || !w.map || !w.map.walkable || w.map.walkable(x, y)) return [x, y];
    for (let r = 16; r <= 160; r += 16) for (let a = 0; a < 8; a++) {
      const tx = x + Math.cos((a * Math.PI) / 4) * r, ty = y + Math.sin((a * Math.PI) / 4) * r * 0.5;
      if (w.map.walkable(tx, ty)) return [tx, ty];
    }
    return [x, y];
  },

  goi(b) {
    const A = this.api, h = A && A.hero(); if (!h) return;
    return Net.viemDe(h.slot | 0, b).then((j) => this.xuLy(j)).catch((e) => { if (e.ma !== "het-phien") A.P.hud.msg(e.message); });
  },
  // phản hồi máy chủ (NPC / công cụ thử): khung Say / Talk của game, câu báo, đi
  xuLy(j) {
    const A = this.api; if (!A || !j) return j;
    A.applyServer(j);
    for (const t of j.tin || []) A.P.hud.msg(String(t).replace(/<color=?\w*>/g, ""));
    const GW = A.GW(), NPCD = A.NPCD(), h = A.hero();
    if (GW) GW.refresh(true);
    if (j.resetTs && h && A.resetTs) A.resetTs(j.resetTs); // Trùng Sinh 6 – 7 (may-chu/trung-sinh-p5.js — như Hội Quán goiHQ)
    if (j.bacDau) BacDau.goi(A, j.bacDau);
    if (j.bacDauNoi) BacDau.noi(A, j.bacDauNoi);
    const HD_TEN = {
      aht: "Anh Hùng Tháp Sứ Giả", nht: "Ngũ Hành Trận Sứ", mnh: "Hoàng Thành Ty Đề Điểm Quan", lmtc: "Lục Tam Cân",
      mtl: "Mặc Thạch Lão Nhân", lmh: "Triều Đình Chiêu Mộ Sứ", ddl: "Hoa Đăng Sứ",
      ttmc: "Người tiếp dẫn Thiên Trì Mật Cảnh", kgmc: "Tiểu Châu Châu",
      ncd: "Thuyền Phu Nguyệt Ca Đảo", alc: "Dẫn Giả Ác Lang Cốc",
      ldx: "Công Bình Tử", tth: "Võ Lâm Tỉ Thí Quan", dnx: "Truy Phong Sứ Giả",
      plh: "Phù Ly Tiếp Dẫn Nhân", llt: "Nhạc Xung",
    };
    const ten = j.ten ? j.ten : j.hd ? (HD_TEN[j.hd] || "") : TEN;
    if (j.say && NPCD) NPCD.choose("msgsel", "InfoText", A.richText(j.say.text, h.name, ten), j.say.opts.map(([nhan, viec, n]) => [nhan, viec ? () => this.goi({ viec, ...(n != null ? { n } : {}), ...(j.hd ? { hd: j.hd } : {}) }) : null]));
    if (j.talk && NPCD) NPCD.talk(j.talk.map((t) => A.richText(t, h.name, ten)), 0, null);
    if (j.di) A.diPld(j.di);
    if (j.ttKc != null || j.ttRuong || j.ttRb || j.ttDi) HdXoyo.thienTri(j); // Thiên Trì Mật Cảnh (thientri.js)
    if (j.kgBar) KiemGia.nhan(A, j); // Kiếm Gia Mê Cung (kiemgia.js)
    if (j.tatDen) HdXoyo.tatDen(j.tatDen); // hoa đăng vừa bấm tắt ngay (hdxoyo.js HoaDang)
    if (j.moUi) HdXoyo.moUi(A, j);
    if (j.hoiTen) { const t = window.prompt(j.hoiTen.tieuDe || "Nhập tên", ""); if (t) this.goi({ hd: j.hoiTen.hd, viec: j.hoiTen.viec, t }); } // đổi tên Bạn Đồng Hành
    return j;
  },
  // thưởng kèm nhịp (máy chủ nhanPhong): kinh nghiệm, câu báo, đồ rơi nằm đất (riêng mình)
  thuong(r) {
    const A = this.api; if (!A || !r) return;
    const P = A.P, w = A.world();
    if (r.kn > 0) P.hud.msg(`Bạn nhận được ${Math.round(r.kn).toLocaleString("vi-VN")} điểm kinh nghiệm.`, A.MAU_KN, true);
    for (const t of r.tin || []) P.hud.msg(String(t).replace(/<color=?\w*>/g, ""), [255, 213, 74], true);
    if (w) for (const m of r.nhan || []) if (w.zone.id === m.z) w.drop(m.x, m.y, { g: m.g, item: m });
  },
  // Viêm Đế Bí Bảo (item\yandimibao.lua): hỏi dùng chìa nào
  moBao(v, b) {
    const A = this.api, NPCD = A && A.NPCD(); if (!NPCD || !v) return;
    const opts = [];
    if (v.nhuY > 0) opts.push([`Sử dụng ${v.tenNhuY || "Chìa Khóa Như Ý"} (${v.nhuY})`, () => A.dungVat(b, { chon: "nhuY" })]);
    if (v.vang > 0) opts.push([`Sử dụng ${v.tenVang || "Chìa khóa vàng"} (${v.vang})`, () => A.dungVat(b, { chon: "vang" })]);
    opts.push(["Đóng", null]);
    NPCD.choose("msgsel", "InfoText", "Sử dụng chìa khóa để mở rương:", opts);
  },
  // trạng thái phòng của mình (kênh tức thời) | null
  phong() { const h = this.api && this.api.hero(), D = h && h.vd && h.vd.dang; const p = VdDoi.p; return D && p && p.id === D.phong ? p : null; },
  // bảng nhiệm vụ góc trái: đang trong bảo tàng
  nhiemVu(ngay, CAM, XAM, XANH) {
    if (this.api) HdXoyo.nhiemVu(this.api, ngay, CAM, XAM, XANH); // Long Môn Tiêu Cục đang áp + dòng Hoạt động hằng ngày (hdxoyo.js)
    const A = this.api, h = A && A.hero(), w = A && A.world(), V = h && h.vd; if (!V || !w) return;
    const p = this.phong();
    if (V.dang && !V.dang.ket && laVd(w.zone) && V.dang.kb && V.dang.kb !== "vd") {
      const con = p ? Math.max(0, p.han - (Date.now() + VdDoi.lech - p.bd) / 1000) : 0, song = p ? p.hp.filter((x) => x[1] > 0).length : 0, td = V.dang.tde || "Phó bản";
      const dong = p ? [[[p.nhan || "", CAM], [` · còn ${song}`], [` · ${A.giayMs(con)}`]], [["Rời " + td, XANH, "vd:ra"]]] : [[["Đang nối máy chủ…", XAM]], [["Rời " + td, XANH, "vd:ra"]]];
      ngay.push({ k: "vd", ten: td, phu: V.dang.kb === "aht" ? "1 người" : "tổ đội", dong, icon: V.dang.kb === "aht" ? "ms:1604" : "ms:2805", hom: null, td: p ? [Math.max(0, p.ai - 1), p.tong | 0] : null, trang: "lam" });
      return;
    }
    if (V.dang && !V.dang.ket && laVd(w.zone)) {
      const con = p ? Math.max(0, p.han - (Date.now() + VdDoi.lech - p.bd) / 1000) : 0, song = p ? p.hp.filter((x) => x[1] > 0).length : 0;
      const dong = p ? [[[`Ải ${Math.min(p.ai, 10)}/10`, CAM], [` · ${LOAI[p.loai] || ""} còn ${song}`], [` · ${A.giayMs(con)}`]], [[`Hình nhân ${V.hn | 0}`, XAM], [" · "], ["Rời bảo tàng", XANH, "vd:ra"]]]
        : [[["Đang nối máy chủ…", XAM]], [["Rời bảo tàng", XANH, "vd:ra"]]];
      ngay.push({ k: "vd", ten: "Viêm Đế Bảo Tàng", phu: V.dang.lenh ? "Viêm Đế Lệnh ×2" : "tổ đội", dong, icon: "ms:2805", hom: [V.luot | 0, V.toiDa | 0], td: p ? [Math.min(10, p.ai - (p.loai === "de" || p.loai === "boss" ? 1 : 0)), 10] : null, trang: "lam" });
    }
  },
  // liên kết bảng nhiệm vụ "vd:hd" (Hoạt động hằng ngày) / "vd:lm" (xe tiêu Long Môn) — main.js bamNhiemVu
  link(a) { if (a === "vd") return this.goi({ viec: "mo" }); if (a === "lmb" || a === "lmk") return this.goi({ hd: "lmh", viec: a === "lmb" ? "laBan" : "laBanKb" }); if (a === "tc" || a === "mk" || a === "pp" || a === "kmr" || a === "lb" || a === "hbk" || a === "nl" || a === "dh" || a === "gmt" || a === "aht" || a === "nht" || a === "mnh" || a === "mtl" || a === "lmh" || a === "ddl" || a === "ttmc" || a === "kgmc" || a === "ncd" || a === "alc" || a === "ldx" || a === "tth" || a === "dnx" || a === "plh" || a === "llt") return this.goi({ hd: a, viec: "mo" }); return this.api ? HdXoyo.link(this.api, a) : null; }, // "vd:tc" Bạn Đồng Hành (phần 5)
  // NPC dựng ở trình duyệt: xe tiêu / Tiêu sư Long Môn (main.js — cờ lmXe / lmDich)
  noiNpc(n) { return HdXoyo.noiNpc(n); },
  bamRoi() {
    const A = this.api, GW = A && A.GW(); if (!GW) return this.goi({ viec: "ra" });
    const D = A.hero() && A.hero().vd && A.hero().vd.dang;
    if (D && D.kb && D.kb !== "vd") return GW.hoi(`Rời <color=yellow>${D.tde || "phó bản"}<color>?${D.kb === "aht" ? "<enter>Đang khiêu chiến dở tầng thì tính là <color=red>thất bại<color>." : "<enter>Rời đi thì không vào lại được lượt này."}`, "Rời đi", "Ở lại").then((ok) => { if (ok) this.goi({ viec: "ra" }); });
    GW.hoi("Rời <color=yellow>bảo tàng Viêm Đế<color>?<enter>Rời đi thì không vào lại được lượt này, mọi <color=red>Hình nhân<color> trong hành trang sẽ mất.", "Rời đi", "Ở lại").then((ok) => { if (ok) this.goi({ viec: "ra" }); });
  },

  // Anh Hùng Tháp / Ngũ Hành Trận: chữ trên thanh theo máy chủ (p.tde, p.nhan, p.xongTin, p.thuaTin)
  tickKb(p, now, con, song, hoiRa, bay) {
    const A = this.api, P = A.P, S = this.S, td = p.tde || "Phó bản";
    if (p.ket && p.ket.xong) {
      S.ket = S.ket || bay;
      const sau = 15 - (bay - S.ket) / 1000;
      P.hud.setThuyen(`${p.xongTin || td + " — thành công!"} Rời đi sau ${Math.max(0, Math.ceil(sau))} giây`);
      if (sau <= 0) hoiRa();
      return;
    }
    S.ket = 0;
    if (p.ket || con <= 0) { P.hud.setThuyen(`${p.thuaTin || td + " thất bại"}`); return hoiRa(); }
    if (now < p.bd) return P.hud.setThuyen(`${td}  ·  ${p.nhan || ""}  ·  bắt đầu sau ${A.giayMs((p.bd - now) / 1000)}`);
    if (now < p.sinh) return P.hud.setThuyen(`${td}  ·  ${p.nhan || ""} xuất hiện sau ${Math.ceil((p.sinh - now) / 1000)} giây  ·  ${A.giayMs(con)}`);
    if (S.dot !== p.dot) { S.dot = p.dot; if (!p.khongQuai) P.hud.msg(`${td}: ${p.nhan || ""} — xuất hiện ${song} quái!`); } // khongQuai: đua ngựa (vo-dai-dua-ngua.js)
    P.hud.setThuyen(`${td}  ·  ${p.nhan || ""}  ·  ${p.khongQuai ? "" : `còn ${song}  ·  `}${A.giayMs(con)}`);
  },

  // mỗi khung hình
  step(dt) { if (this.api) HdXoyo.step(this.api, dt); },
  tick() {
    const A = this.api; if (!A) return;
    KiemGia.tick(A); // Kiếm Gia Mê Cung (kiemgia.js)
    HdXoyo.tick(A); // Long Môn Tiêu Cục: xe tiêu theo người (mọi bãi — hdxoyo.js LongMon)
    const w = A.world(), h = A.hero(), P = A.P;
    if (!w || !h || !laVd(w.zone) || A.zoneLoad()) { this.S.dot = 0; this.S.phut = -1; this.S.ket = 0; return; }
    const S = this.S, bay = performance.now(), D = h.vd && h.vd.dang;
    const hoiRa = () => { if (bay - S.ra > 5000 && !A.pulsing()) { S.ra = bay; this.goi({ viec: "ra" }); } };
    VdDoi.tick();
    const td = D && D.kb && D.kb !== "vd" ? D.tde || "Phó bản" : "Bảo tàng Viêm Đế";
    if (!D) { P.hud.setThuyen("Phó bản đã kết thúc"); return hoiRa(); }
    const p = VdDoi.p && VdDoi.p.id === D.phong && VdDoi.p.bai === w.zone.id ? VdDoi.p : null;
    if (!p) {
      if (D.ket || VdDoi.het) { P.hud.setThuyen(`${td} đã kết thúc`); return hoiRa(); }
      VdDoi.xin();
      return P.hud.setThuyen(`${td} — đang nối máy chủ…`);
    }
    const now = Date.now() + VdDoi.lech, con = p.han - (now - p.bd) / 1000, song = p.hp.filter((x) => x[1] > 0).length;
    if (p.kb && p.kb !== "vd") return this.tickKb(p, now, con, song, hoiRa, bay);
    const ten = `Bảo tàng Viêm Đế · tổ đội ${p.tv.filter((x) => x[1]).length} người`;
    if (p.ket && p.ket.xong) {
      S.ket = S.ket || bay;
      const sau = 20 - (bay - S.ket) / 1000;
      P.hud.setThuyen(`Đã hạ Lương Mi Nhi — vượt ải Viêm Đế thành công! Về Biện Kinh sau ${Math.max(0, Math.ceil(sau))} giây`);
      if (sau <= 0) hoiRa();
      return;
    }
    S.ket = 0;
    if (p.ket || con <= 0) { P.hud.setThuyen("Hết giờ — vượt ải Viêm Đế thất bại"); return hoiRa(); }
    if (now < p.bd) return P.hud.setThuyen(`${ten}  ·  Chuẩn bị — quái xuất hiện sau ${A.giayMs((p.bd - now) / 1000)}`);
    const nhan = p.loai === "no" ? "4 boss Nộ trung tâm" : p.loai === "cuoi" ? "Lương Mi Nhi" : `Ải ${p.ai}/10 · ${p.loai === "boss" ? "thủ lĩnh" : `đệ tử ${p.ten || ""}`}`;
    if (now < p.sinh) return P.hud.setThuyen(`${ten}  ·  ${nhan} xuất hiện sau ${Math.ceil((p.sinh - now) / 1000)} giây  ·  ${A.giayMs(con)}`);
    if (S.dot !== p.dot) { S.dot = p.dot; P.hud.msg(p.loai === "de" ? `Ải ${p.ai}: xuất hiện ${song} đệ tử ${p.ten || ""}!` : p.loai === "boss" ? `Ải ${p.ai}: thủ lĩnh xuất hiện!` : p.loai === "no" ? "4 boss Nộ khí trấn giữ trung tâm đã xuất hiện!" : "Lương Mi Nhi đã xuất hiện!"); }
    const phut = Math.floor((p.han - con) / 60);
    if (phut > S.phut) { if (S.phut >= 0 && phut % 5 === 0) P.hud.msg(`Bảo tàng Viêm Đế: đã qua ${phut} phút, còn ${A.giayMs(con)}.`); S.phut = phut; }
    P.hud.setThuyen(`${ten}  ·  ${nhan}  ·  còn ${song}  ·  ${A.giayMs(con)}`);
  },
};

HdXoyo.xuLy = (j) => ViemDe.xuLy(j);
KiemGia.VdDoi = VdDoi; KiemGia.xuLy = (j) => ViemDe.xuLy(j); // khung Long Môn dùng hội thoại chung
