// Vẽ nhân vật bằng hình GỐC của client Võ Lâm 1 PC (assets/jxchar/). Định dạng kho + quy tắc + bằng chứng: assets/jxchar/README.md
//
//   const jx = await JxChar.load("assets/jxchar/");
//   const look = jx.look({ sex: "m", helm: 3, armor: 5, weapon: 12, horse: 0, mantle: 0 });
//   await jx.ensure(look, "FightStand");
//   jx.draw(ctx, look, { act: "FightStand", dir: 3, t: 0.4, x: 300, y: 260, scale: 1 });
//
// - id kiểu dáng = số hàng trong bảng client (tính từ 1), trùng id bộ A / B của assets/char/item-looks.json. 0 = không có
//   (ngựa, áo choàng). Mũ -> đầu + tóc; áo -> vai + thân + 2 tay; vũ khí -> 2 vũ khí (+ hiệu ứng); ngựa -> 3 phần ngựa (+ hiệu ứng).
// - Động tác: 14 tên logic của engine (FightStand, NormalStand1, NormalStand2, FightWalk, NormalWalk, FightRun, NormalRun, Wound,
//   Die, Attack1, Attack2, Magic, SitDown, JunpFly — chữ "Junp" ghi sai y như client, nhận cả "JumpFly") được đổi sang tên động tác
//   thật theo bảng ghép của HÀNG vũ khí (đi bộ / cưỡi ngựa). Truyền thẳng tên thật (vd "MeleeWCut") cũng được.
// - Hướng 0..7 theo src/dir.js (0 = nam, theo chiều kim đồng hồ). Khung hướng h = h × (số khung mỗi hướng) + k.
// - Thứ tự vẽ: dòng Line (mốc = số khung trên cả file thân) > Dir của động tác > [DEFAULT]. Bóng vẽ đầu tiên. Hiệu ứng vũ khí /
//   ngựa vẽ ngay sau bộ phận gốc, kiểu CỘNG SÁNG ("lighter"): file hiệu ứng là ảnh tối trên nền đen đục (đen = không thêm sáng);
//   hiệu ứng vũ khí nhuộm theo cột ChangeColor của bảng (màu điểm × màu nhuộm / 255).
// - Nhịp: client ghi nhịp 1 cho hầu hết động tác nhân vật (tốc độ do logic game quyết). Mặc định 1 khung mỗi vòng engine
//   (TICK_MS = 1000/18 ms); game muốn khác thì truyền opt.ms (ms / khung) hoặc opt.duration (giây / lượt) hoặc opt.frame.

import { decodeSpr, buildAtlas, decodeAtlasAsync, buildSelfGlowAsync, anhLoc, closeSheet, TICK_MS } from "../jx/spr.js";
import { layTep } from "../tai-tep.js"; // tải có hạn "khựng 15 giây thì bỏ" (anh 28/10 — thanh tải kẹt)

const RETRY_MS = 2000;
// Hào quang vũ khí / ngựa: hz = nhịp nhấp nháy (lần / giây); sang + nhay*sóng = lớp sáng thêm trùng chỗ; to = độ phóng lớp tỏa,
// toa + toaNhay*sóng = độ đậm lớp tỏa. Đặt sang = nhay = toa = toaNhay = 0 là về y như hình gốc.
const FX_GLOW = { hz: 2.4, sang: 0.18, nhay: 0.32, to: 1.18, toa: 0.12, toaNhay: 0.16 };
// 17/12 (anh Khoai đo Tống Kim 60 bot: PC 1–7 FPS): 320 tấm không đủ cho 120 bot nhiều kiểu đồ -> tấm cũ bị thải rồi phải tải + giải mã + nạp lên card lại
// liên tục (~150 tấm / giây). Nâng trần theo máy (tấm trung bình ~0,3 MB): PC 1.600, iPad 900, điện thoại 600. Đếm số lần giải mã: JxChar.giaiMa
const _ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
const _ipad = /iPad/i.test(_ua) || (typeof navigator !== "undefined" && navigator.maxTouchPoints > 1 && /Mac/i.test(navigator.platform || _ua));
const _phone = !_ipad && /iPhone|iPod|Android.+Mobile|Mobile/i.test(_ua);
const MAX_SHEETS = _phone ? 2000 : _ipad ? 1300 : 2000; // 17/12 tối: iPhone 600 vẫn giải mã lại ~100 tấm/giây ở Tống Kim; anh Khoai chọn iPhone + PC 2000
const MAX_TINT = _phone ? 180 : 260;
const MAX_SELF_GLOW = _phone ? 120 : 180;
export const DEM_SPR = { giai: 0 };
const LOGICAL_ALIAS = { JumpFly: "JunpFly" };
const GROUP_OF = { head: "helm", hair: "helm", shoulder: "armor", body: "armor", lhand: "armor", rhand: "armor", lweapon: "weapon", rweapon: "weapon", horsef: "horse", horsem: "horse", horseb: "horse", mantle: "mantle" };
const LOOP = /Stand|Walk|Run/;
// Kiểu dáng khi KHÔNG mang đồ (nhân vật mới tạo): mũ #19 (Bố Cân), áo #19 (Áo vải thô), tay không (#1 "空手"). Bằng chứng:
// client settings/item/helmres.txt, armorres.txt dòng 1 -> bộ phận 20 (= kiểu #19, vì số bộ phận = số thường + 1),
// meleeres.txt dòng 1 -> 2 (= #1 tay không) — dòng 1 không ứng với món nào (món hàng r ở dòng r + 1); bản 2 js/jxparts.js
// JXLOOK.none = { armor: 19, helm: 19, weapon: 1 }. Mũ / áo #1 là đồ Thiếu Lâm (Sa Di Giới Cô, Sa Di phục) — không phải mặc định.
export const NONE = { helm: 19, armor: 19, weapon: 1 };
// Lễ phục (anh 15/11 — Phi Phong bị đè lên áo có sẵn tà áo): áo kiểu 43–46 là hình liền cả bộ (躯体 ma_lf_00..03 / fm_lf_00..03, không vai / tay
// riêng — Kinh Thiên giáp vẽ sẵn áo choàng đỏ, các bộ khác là áo dài lễ phục) -> không vẽ áo choàng (披风) lên. GIỐNG may-chu/do.js LE_PHUC.
export const LE_PHUC = new Set([43, 44, 45, 46]);

export class JxChar {
  static async load(base) {
    base = base.endsWith("/") ? base : base + "/";
    const r = await fetch(base + "jxchar.json?v=5003");
    if (!r.ok) throw new Error(`Không đọc được ${base}jxchar.json (${r.status})`);
    const meta = await r.json();
    if (meta.format !== "vl-jxchar-pack" || meta.version !== 2) throw new Error("jxchar.json không đúng định dạng vl-jxchar-pack v2");
    // Gói hình ngoại trang XOYO (tab XOYO riêng — mã từ 5000, không đụng mã sẵn có). Thiếu gói thì bỏ qua.
    try { const rx = await fetch(base + "jxchar-xoyo.json?v=5002"); if (rx.ok) JxChar.ghepXoyo(meta, await rx.json()); } catch {}
    // Gói hình 3 môn phái mới (Vũ Hồn, Tiêu Dao, Dương Môn — mã từ 15000, thư mục spr3/, 85 động tác + assoc thật)
    try { const r3 = await fetch(base + "jxchar-3factions.json?v=4101"); if (r3.ok) JxChar.ghepXoyo(meta, await r3.json()); } catch {}
    // Gói hình 7 bậc cao (Diệu Dương → Chiến Thần) cho 11 phái cũ (mã từ 25000, thư mục spr4/, tái dùng base/xoyo/spr3)
    try { const r4 = await fetch(base + "jxchar-high7.json?v=4801"); if (r4.ok) JxChar.ghepXoyo(meta, await r4.json()); } catch {}
    return new JxChar(base, meta);
  }

  static ghepXoyo(meta, px) {
    if (!px || px.format !== "vl-jxchar-xoyo" || !Array.isArray(px.files)) return;
    const off = meta.files.length;
    const pref = px.prefix ? String(px.prefix) : "";
    for (const f of px.files) {
      if (!Array.isArray(f)) { meta.files.push(f); continue; }
      const name = pref && typeof f[0] === "string" && !f[0].startsWith("@") && !f[0].startsWith("^") ? "^" + pref + f[0] : f[0];
      // Phòng vệ: một số SPR JXRUST (Cổ Cầm, Vũ Hồn, Nghĩa Hiệp nữ) ghi header dirs=1 dù chứa 8 hướng xếp nối tiếp
      if (f[2] === 1 && f[1] >= 16 && f[1] % 8 === 0) {
        meta.files.push([name, f[1], 8, f[1] / 8, ...f.slice(4)]);
      } else {
        meta.files.push(name === f[0] ? f : [name, ...f.slice(1)]);
      }
    }
    // Mở rộng danh sách động tác (vd 10 động tác Cung BowW*..RideBowShoot)
    if (Array.isArray(px.extraActs) && px.extraActs.length) {
      for (const a of px.extraActs) {
        if (!meta.acts.includes(a)) meta.acts.push(a);
      }
      for (const sx of ["m", "f"]) {
        const S = meta.sex[sx];
        if (!S) continue;
        if (Array.isArray(S.shadow)) {
          while (S.shadow.length < meta.acts.length) S.shadow.push(0);
          const exSh = px.extraShadow && px.extraShadow[sx];
          if (Array.isArray(exSh)) {
            for (let i = 0; i < px.extraActs.length; i++) {
              const ai = meta.acts.indexOf(px.extraActs[i]);
              if (ai >= 0 && exSh[i]) S.shadow[ai] = exSh[i] + off;
            }
          }
        }
      }
    }
    for (const [sx, S] of Object.entries(px.sex || {})) {
      const targetS = meta.sex[sx];
      const R = targetS && targetS.rows;
      if (!R) continue;
      for (const [part, m] of Object.entries(S.rows || {})) {
        const dst = (R[part] = R[part] || {});
        for (const [id, arr] of Object.entries(m)) if (!dst[id]) dst[id] = arr.map((v) => (v ? v + off : 0));
      }
      if (S.fxColor) {
        const dstFx = (targetS.fxColor = targetS.fxColor || {});
        for (const [fxPart, map] of Object.entries(S.fxColor)) {
          dstFx[fxPart] = { ...(dstFx[fxPart] || {}), ...map };
        }
      }
    }
    // Vá bổ sung tư thế Cổ Cầm / Thuẫn Đao / Cung cho đồ tân thủ #19 (không làm mất hình cũ)
    for (const [sx, pMap] of Object.entries(px.patchRows || {})) {
      const R = meta.sex[sx] && meta.sex[sx].rows;
      if (!R) continue;
      for (const [part, idMap] of Object.entries(pMap || {})) {
        const dst = R[part];
        if (!dst) continue;
        for (const [id, sparse] of Object.entries(idMap || {})) {
          const arr = dst[id];
          if (!arr) continue;
          while (arr.length < meta.acts.length) arr.push(0);
          for (const [aiStr, fi] of Object.entries(sparse)) {
            const ai = +aiStr;
            if (ai >= 0 && ai < arr.length && fi) arr[ai] = fi + off;
          }
        }
      }
    }
    // Hào quang vũ khí 8 bộ Phong Vân XOYO (gốc không có — anh Khoai 13/12): mượn dòng hiệu ứng phát sáng cùng loại vũ khí của Node
    // (45–62) + màu riêng của bộ. Bảng tools/xoyo-pipeline/hao_quang_pv.js
    for (const [sx, m] of Object.entries(px.haoQuang || {})) {
      const S = meta.sex[sx], R = S && S.rows;
      if (!R) continue;
      for (const [xh, [t, mau]] of Object.entries(m)) for (const [w, fx] of [["rweapon", "rweaponFx"], ["lweapon", "lweaponFx"]]) {
        const tpl = R[fx] && R[fx][t];
        if (!tpl || !(R[w] || {})[xh] || (R[fx] || {})[xh]) continue;
        R[fx][xh] = tpl;
        ((S.fxColor = S.fxColor || {})[fx] = S.fxColor[fx] || {})[xh] = mau;
      }
    }
    const prev = meta.xoyo || { off, n: 0, idOffset: px.idOffset || 5000, wAssoc: {}, thay: {}, assocByXh: { m: { walk: {}, ride: {} }, f: { walk: {}, ride: {} } } };
    const mergedThay = { ...(prev.thay || {}) };
    for (const [sx, m] of Object.entries(px.thay || {})) {
      mergedThay[sx] = { ...(mergedThay[sx] || {}), ...m };
    }
    const mergedAssoc = {
      m: { walk: { ...(prev.assocByXh?.m?.walk || {}), ...(px.assocByXh?.m?.walk || {}) }, ride: { ...(prev.assocByXh?.m?.ride || {}), ...(px.assocByXh?.m?.ride || {}) } },
      f: { walk: { ...(prev.assocByXh?.f?.walk || {}), ...(px.assocByXh?.f?.walk || {}) }, ride: { ...(prev.assocByXh?.f?.ride || {}), ...(px.assocByXh?.f?.ride || {}) } },
    };
    meta.xoyo = {
      off: prev.off,
      n: (prev.n || 0) + px.files.length,
      idOffset: prev.idOffset || px.idOffset || 5000,
      wAssoc: { ...(prev.wAssoc || {}), ...(px.wAssoc || {}) },
      thay: mergedThay,
      assocByXh: mergedAssoc,
    };
  }

  constructor(base, meta) {
    this.base = base;
    this.meta = meta;
    this.codePart = Object.fromEntries(Object.entries(meta.parts).map(([p, v]) => [v.code, p]));
    this.fxOf = {};
    for (const [fx, v] of Object.entries(meta.fx)) (this.fxOf[v.of] = this.fxOf[v.of] || []).push(fx);
    this._sheets = new Map(); // chỉ số file -> { canvas, rects }
    this._load = new Map();   // chỉ số file -> { p, failed }
    this._tint = new Map();   // "file|màu" -> tấm hiệu ứng đã nhuộm
    this._selfGlow = new Map(); // "file|màu" -> { canvas, rects } hào quang ôm đúng tâm vũ khí
    this._selfGlowPend = new Set();
    this._backOrderCache = new WeakMap(); // cache thứ tự vẽ hướng lưng (dir=3,4,5) đã đẩy tóc (1) ra sau đầu (0)
  }

  // ---------- kiểu dáng ----------
  // req: { sex: "m" | "f", helm, armor, weapon, horse, mantle }; nhóm bỏ trống / 0 = không mang món đó (kiểu NONE).
  // Bộ phận không có hàng trong kho thì không vẽ (ghi vào notes).
  look(req) {
    const sex = req.sex === "f" ? "f" : "m", S = this.meta.sex[sex];
    const ids = { helm: req.helm || NONE.helm, armor: req.armor || NONE.armor, weapon: req.weapon || NONE.weapon, horse: req.horse || 0, mantle: req.mantle || 0 };
    // nón / áo hình XOYO (Hoàng Kim) mà giới tính này không có hình (XOYO chỉ vẽ cho đúng giới của phái) -> hình bản Node của món (13/12)
    const th = this.meta.xoyo && this.meta.xoyo.thay && this.meta.xoyo.thay[sex];
    if (th) for (const [g, p] of [["helm", "head"], ["armor", "body"]]) { const v = th[g] && th[g][ids[g]]; if (v && !(S.rows[p] || {})[ids[g]]) ids[g] = v; }
    if (LE_PHUC.has(ids.armor)) ids.mantle = 0; // lễ phục: không khoác áo choàng (anh 15/11)
    // Vũ khí XOYO khác giới tính (vd nam cầm kiếm/đao Nga My, Thúy Yên; nữ cầm côn/đao Thiếu Lâm): rơi về vũ khí phát sáng HKMP cùng loại (45–62)
    // thay vì vũ khí trắng cấp 1 (wAssoc 1/2/5/8/11/14/17)
    const xo0 = this.meta.xoyo, wa0 = (xo0 && xo0.wAssoc) || {};
    if (ids.weapon >= 5000 && !(S.rows.rweapon || {})[ids.weapon]) {
      const w0 = wa0[ids.weapon];
      const GF = { 1: sex === "f" ? 46 : 45, 2: 58, 5: sex === "f" ? 55 : 53, 8: 51, 11: 49, 14: 62, 17: 61, 20: 20 };
      const fb = (w0 && GF[w0]) || w0;
      if (fb && (S.rows.rweapon || {})[fb]) ids.weapon = fb;
    }
    const parts = {}, notes = [];
    // Các mã vũ khí ACEV5 thiếu bộ động tác chiến đấu/khinh công -> ánh xạ sang mã vũ khí đầy đủ cùng nhóm động tác
    // Rà soát 13/12: chỉ còn 2 mã NAM mà client gốc (ACE lẫn XOYO) không có hình -> mượn hình CÙNG LOẠI (bảng XOYO trỏ sang hình nữ).
    // 35/40/42 có hình đủ, 49–52/61/62 đã bổ sung hình XOYO (tools/xoyo-pipeline/vk_bosung2.py) — không ánh xạ nữa (trước: Thương 51/52
    // hiện thành Côn 41 / Song Chùy 44, Song Đao 62 thành Song Chùy 44, Song Kiếm 43 thành Kiếm 22).
    const FIX_W = sex === "m" ? { 34: 33, 37: 38, 43: 30 } : {};
    const isWeaponPart = (p) => p === "rweapon" || p === "lweapon" || p === "rweaponFx" || p === "lweaponFx";
    const xo = this.meta.xoyo, wAssoc = (xo && xo.wAssoc) || {};
    const add = (part, id) => {
      if (!id) return;
      if (isWeaponPart(part) && FIX_W[id]) id = FIX_W[id];
      const rowMap = S.rows[part] || {};
      if (rowMap[id]) { parts[part] = id; return; }
      // Không có hàng: hiệu ứng sáng / tay trái / vũ khí tay trái là phần PHỤ -> không vẽ. Trước 13/12 phần này cũng "mượn hàng gần nhất"
      // nên mọi vũ khí bị gắn hiệu ứng sáng của vũ khí khác (từ khi gói XOYO có hàng hiệu ứng 5045+ thì mượn luôn hiệu ứng Hoàng Kim XOYO).
      // vũ khí hình XOYO (bộ Hoàng Kim) mà giới tính này không có hình (vd. đao Thúy Yên cho nam) -> vũ khí bản Node cùng loại
      if (id >= 5000 && (part === "rweapon" || part === "lweapon") && !(S.rows.rweapon || {})[id]) { const w = wAssoc[id]; if (w && rowMap[w]) parts[part] = w; return; }
      if (/Fx$/.test(part) || part === "lweapon" || part === "lhand") return;
      // Dự phòng cho ngựa, phi phong, áo & vũ khí có mã hình ngoài gói -> mã hợp lệ CÙNG KHO (mã < 5000 không bao giờ mượn hình XOYO 5000+)
      if (part === "horsef" || part === "horsem" || part === "horseb" || part === "mantle" || part === "rhand" || part === "rweapon") {
        const avail = Object.keys(rowMap).map(Number).filter((n) => n > 0 && (id >= 5000) === (n >= 5000)).sort((a, b) => a - b);
        if (avail.length) { parts[part] = avail[(Math.abs(id | 0) - 1) % avail.length]; return; }
      }
      const names = (S.names && S.names[part]) || {};
      if (((S.skipped || {})[part] || []).includes(id)) notes.push(`${part} #${id} (${names[id] || id}): chưa đóng gói`);
      else if (names[id] && !/Fx$|^(shoulder|hair|lweapon)$/.test(part)) notes.push(`${part} #${id} (${names[id]}): client không có file nào`);
    };
    for (const [part, g] of Object.entries(GROUP_OF)) add(part, ids[g]);
    for (const [fx, v] of Object.entries(this.meta.fx)) add(fx, ids[GROUP_OF[v.of]]);
    // Đồng bộ ids.weapon theo rweapon đã chuẩn hóa để bảng assoc (Attack/Magic/Run) luôn khớp bộ hình vũ khí đang vẽ
    if (parts.rweapon) ids.weapon = parts.rweapon;
    // cưỡi ngựa khi có ít nhất 1 phần ngựa (nữ ngựa #18: client không có file phần giữa nhưng có phần trước / sau)
    const riding = !!(parts.horsef || parts.horsem || parts.horseb);
    return { sex, ids, parts, riding, notes, key: `${sex}|${JSON.stringify(parts)}` };
  }

  // ---------- động tác ----------
  logicalNames(sex = "m") { return this.meta.sex[sex].assoc.logical; }
  // Tên động tác thật (chỉ số trong meta.acts) cho 1 tên logic hoặc tên thật; -1 nếu vũ khí / trạng thái này không có động tác đó
  actIndex(look, want) {
    const A = this.meta.sex[look.sex].assoc;
    const j = A.logical.indexOf(LOGICAL_ALIAS[want] || want);
    if (j >= 0) {
      const ab = this.meta.xoyo && this.meta.xoyo.assocByXh && this.meta.xoyo.assocByXh[look.sex];
      const byXh = ab && (look.riding ? ab.ride : ab.walk);
      const custom = byXh && byXh[look.ids.weapon];
      if (custom && custom[j] >= 0) return custom[j];
      const tbl = look.riding ? A.ride : A.walk;
      const wa = this.meta.xoyo && this.meta.xoyo.wAssoc && this.meta.xoyo.wAssoc[look.ids.weapon]; // vũ khí hình XOYO: động tác theo mã vũ khí Node cũ của món
      const row = tbl[(wa || look.ids.weapon) - 1] || tbl[0];
      return row[j];
    }
    return this.meta.acts.indexOf(want);
  }
  actName(look, want) { const ai = this.actIndex(look, want); return ai >= 0 ? this.meta.acts[ai] : null; }

  // ---------- file ----------
  file(fi) { return fi ? this.meta.files[fi - 1] : null; }
  fileUrl(fi) {
    const p = this.meta.files[fi - 1][0];
    if (p[0] === "@") return this.base + "spr/" + p.slice(1) + ".spr";
    if (p[0] === "^") return this.base + p.slice(1) + ".spr";
    return this.base + this.meta.prefix + p + ".spr";
  }
  _laLienThan(look, ai) {
    const bd = look.parts.body && (this.meta.sex[look.sex].rows.body || {})[look.parts.body];
    const f = bd && bd[ai];
    if (!f) return false;
    const F = this.meta.files[f - 1];
    return !!F && /(^|\/)(ma|fm)_lf_/.test(F[0]);
  }
  _isPlaceholder3F(look, arr, part, fi, actName = "") {
    if (!fi || !/^(head|hair|body|lhand|rhand)$/.test(part)) return false;
    if (look.parts[part] === 19 && /^(GuqinW|SwordShieldW|ShieldSwordW)/.test(actName)) return false;
    const fn = (this.meta.files[fi - 1] && this.meta.files[fi - 1][0]) || "";
    const m = (part === "hair" || part === "head")
      ? fn.match(/_(?:hd|hr)_(141|144|160|120)_/i)
      : fn.match(/_(?:bd|lh|rh)_(141|144|160)_/i);
    if (!m) return false;
    const fam = m[1];
    const famRe = new RegExp(`_(?:bd|hd|hr|lh|rh)_${fam}_`, "i");
    const free1 = this.meta.acts.indexOf("FreeStand1");
    const free2 = this.meta.acts.indexOf("FreeStand2");
    const bodyArr = look.parts.body ? (this.meta.sex[look.sex].rows.body || {})[look.parts.body] : null;
    const bdF1 = (bodyArr && free1 >= 0 && bodyArr[free1] && this.meta.files[bodyArr[free1] - 1] && this.meta.files[bodyArr[free1] - 1][0]) || "";
    const bdF2 = (bodyArr && free2 >= 0 && bodyArr[free2] && this.meta.files[bodyArr[free2] - 1] && this.meta.files[bodyArr[free2] - 1][0]) || "";
    const f1Fn = (free1 >= 0 && arr[free1] && this.meta.files[arr[free1] - 1] && this.meta.files[arr[free1] - 1][0]) || "";
    const f2Fn = (free2 >= 0 && arr[free2] && this.meta.files[arr[free2] - 1] && this.meta.files[arr[free2] - 1][0]) || "";
    if (fam === "120") {
      // Giữ lại tóc ma_hr_120_* cho bộ 15258 (thân là ma_bd_120_*) dù đầu đã thay bằng ma_hd_209_*
      if (part === "hair" && (famRe.test(f1Fn) || famRe.test(f2Fn) || famRe.test(bdF1) || famRe.test(bdF2))) return false;
      if (part === "head" && (famRe.test(bdF1) || famRe.test(bdF2))) return false;
      if (!bdF1 && !bdF2 && !f1Fn && !f2Fn) return false;
      return true;
    }
    const refF1 = (part === "hair" && !f1Fn && !f2Fn) ? bdF1 : f1Fn;
    const refF2 = (part === "hair" && !f1Fn && !f2Fn) ? bdF2 : f2Fn;
    if (!refF1 && !refF2) return false;
    return !famRe.test(refF1) && !famRe.test(refF2);
  }
  partFileAct(look, part, ai) {
    const id = look.parts[part];
    if (!id) return { fi: 0, actAi: ai };
    const arr = (this.meta.sex[look.sex].rows[part] || {})[id];
    if (!arr) return { fi: 0, actAi: ai };
    // Áo liền thân lễ phục (43–46, file thân "ma_lf_.. / fm_lf_..") ở thế đứng / chạy / ngồi: hình đã vẽ sẵn cả người (đầu, mũ, tay) và
    // không cầm vũ khí -> không chồng nón / tóc / tay / vũ khí (+ hào quang) lên (anh Khoai 13/12 "hiển thị thêm cả trang phục khác").
    // Các động tác còn lại bảng gốc dùng thân áo 19 + đủ bộ phận như thường.
    if (part !== "body" && !/^horse|^mantle/.test(part) && this._laLienThan(look, ai)) return { fi: 0, actAi: ai };
    const actName = this.meta.acts[ai] || "";
    if (arr[ai] && !this._isPlaceholder3F(look, arr, part, arr[ai], actName)) return { fi: arr[ai], actAi: ai };
    // Tóc chỉ mượn trong cùng nhóm tư thế (không bao giờ trộn cưỡi ngựa ↔ đi bộ, chạy ↔ đứng)
    if (part === "hair") {
      let hc;
      if (/^Ride(Run|Walk)/.test(actName)) hc = ["RideRun", "RideWalk"];
      else if (/^Ride/.test(actName)) hc = ["RideStand", "RideStand1", "RideStand2", "RideCut", "RideMagic"];
      else if (/Run|Walk/.test(actName)) hc = /Walk/.test(actName)
        ? ["RangeWWalk", "MeleeWWalk", "NormalWalk", "FreeWalk", "RangeWRun", "MeleeWRun", "NormalRun", "FreeRun", "DoubleWRun"]
        : ["RangeWRun", "MeleeWRun", "NormalRun", "FreeRun", "DoubleWRun", "RangeWWalk", "MeleeWWalk", "NormalWalk"];
      else if (/Stand/.test(actName)) hc = ["RangeWStand", "MeleeWStand", "FreeStand2", "FreeStand1", "DoubleWStand", "FreeStand3"];
      else if (/Attack|Cut|Puncture|Chop|Pull|Pound|Throw|Magic|Shoot/.test(actName)) hc = ["RangeWCut", "MeleeWCut", "RangeWMagic", "MeleeWMagic", "FreeAttack", "FreeMagic"];
      else return { fi: 0, actAi: ai };
      for (const cn of hc) {
        const ci = this.meta.acts.indexOf(cn);
        if (ci >= 0 && arr[ci] && !this._isPlaceholder3F(look, arr, part, arr[ci], cn)) return { fi: arr[ci], actAi: ci };
      }
      return { fi: 0, actAi: ai };
    }
    // Tay / vai đi theo thân áo: thân có động tác này mà tay / vai không có thì là cố ý (áo liền thân lễ phục 43–46 "ma_lf / fm_lf" vẽ sẵn
    // cả tay ở thế đứng / chạy / ngồi) -> không mượn tay áo 19 (tay áo xanh chồng lên — anh Khoai 13/12)
    if (part === "lhand" || part === "rhand" || part === "shoulder") {
      const bd = look.parts.body && (this.meta.sex[look.sex].rows.body || {})[look.parts.body];
      if (bd && bd[ai] && !/^(GuqinW|SwordShieldW|ShieldSwordW)/.test(actName)) return { fi: 0, actAi: ai };
    }
    // Dự phòng khi bộ phận ngoại trang (áo, vai, vũ khí, phi phong, ngựa...) thiếu riêng động tác nhảy / xuất chiêu
    let cands;
    if (actName === "Jump") {
      cands = look.riding
        ? ["RideRun", "RideStand", "FightRun", "MeleeWRun", "FreeRun", "NormalRun", "FreeStand2", "FreeStand1"]
        : ["MeleeWRun", "RangeWRun", "DoubleWRun", "FreeRun", "NormalRun", "MeleeWStand", "FreeStand2", "FreeStand1", "FreeStand3"];
    } else if (/^RideBow/.test(actName)) {
      cands = ["RideCut", "RideMagic", "RidePuncture", "RideStand", "RideRun"];
    } else if (/^Ride(Run|Walk)/.test(actName)) {
      cands = ["RideRun", "RideWalk", "RangeWRun", "MeleeWRun", "SwordShieldWRun", "ShieldSwordWRun", "GuqinWRun", "BowWRun", "FreeRun", "NormalRun", "RideStand", "RideStand1", "RideStand2"];
    } else if (/^Ride/.test(actName)) {
      cands = ["RideStand", "RideRun", "RideStand1", "RideStand2", "RideCut", "RideMagic"];
    } else if (/^(BowW|GuqinW|SwordShieldW|ShieldSwordW).*(Run|Walk)/.test(actName)) {
      cands = /Walk/.test(actName)
        ? ["RangeWWalk", "MeleeWWalk", "SwordShieldWWalk", "ShieldSwordWWalk", "GuqinWWalk", "BowWWalk", "FreeWalk", "NormalWalk"]
        : ["RangeWRun", "MeleeWRun", "SwordShieldWRun", "ShieldSwordWRun", "GuqinWRun", "BowWRun", "FreeRun", "NormalRun"];
    } else if (/^(BowW|GuqinW|SwordShieldW|ShieldSwordW).*(Magic)/.test(actName)) {
      cands = ["RangeWMagic", "MeleeWMagic", "FreeMagic", "SwordShieldWMagic", "ShieldSwordWMagic", "GuqinWMagic", "BowWMagic", "RangeWStand", "MeleeWStand", "FreeStand2"];
    } else if (/^(BowW|GuqinW|SwordShieldW|ShieldSwordW).*(Cut|Puncture|Chop)/.test(actName)) {
      cands = ["RangeWCut", "MeleeWCut", "RangeWPuncture", "MeleeWPuncture", "FreeAttack", "SwordShieldWChop", "ShieldSwordWChop", "GuqinWCut", "BowWCut", "RangeWStand", "MeleeWStand"];
    } else if (/^(BowW|GuqinW|SwordShieldW|ShieldSwordW).*(Stand)/.test(actName)) {
      cands = ["RangeWStand", "MeleeWStand", "FreeStand3", "FreeStand2", "FreeStand1"];
    } else if (/Attack|Cut|Puncture|Pull|Pound|Chop|Throw|Magic/.test(actName)) {
      cands = ["RangeWCut", "MeleeWCut", "FreeAttack", "RangeWMagic", "MeleeWMagic", "FreeMagic", "SwordShieldWChop", "ShieldSwordWChop", "GuqinWCut", "BowWCut", "SwordShieldWMagic", "GuqinWMagic", "BowWMagic", "MeleeWStand", "RangeWStand", "DoubleWStand", "FreeStand2", "FreeStand1", "FreeStand3"];
    } else if (/Run|Walk/.test(actName)) {
      cands = /Walk/.test(actName)
        ? ["RangeWWalk", "MeleeWWalk", "SwordShieldWWalk", "ShieldSwordWWalk", "GuqinWWalk", "BowWWalk", "FreeWalk", "NormalWalk", "RideWalk", "MeleeWRun", "FreeRun", "MeleeWStand", "FreeStand2", "FreeStand1"]
        : ["RangeWRun", "MeleeWRun", "SwordShieldWRun", "ShieldSwordWRun", "GuqinWRun", "BowWRun", "FreeRun", "NormalRun", "RideRun", "MeleeWStand", "FreeStand2", "FreeStand1"];
    } else {
      cands = ["MeleeWStand", "FreeStand2", "FreeStand1", "FreeStand3", "RideStand"];
    }
    for (const cn of cands) {
      const ci = this.meta.acts.indexOf(cn);
      if (ci >= 0 && arr[ci] && !this._isPlaceholder3F(look, arr, part, arr[ci], cn)) return { fi: arr[ci], actAi: ci };
    }
    // Cuối cùng: giữ nguyên bất kỳ khung đứng hợp lệ nào của chính bộ phận đó để không bị mất ngoại trang
    for (let i = 0; i < arr.length; i++) if (arr[i] && !this._isPlaceholder3F(look, arr, part, arr[i], this.meta.acts[i] || "")) return { fi: arr[i], actAi: i };
    return { fi: 0, actAi: ai };
  }
  partFile(look, part, ai) { return this.partFileAct(look, part, ai).fi; }
  _effActs(look, ai) {
    const bodyRes = look.parts.body ? this.partFileAct(look, "body", ai) : { fi: 0, actAi: ai };
    const effAi = bodyRes.fi ? bodyRes.actAi : ai;
    const horseRes = look.parts.horsem ? this.partFileAct(look, "horsem", ai) : { fi: 0, actAi: ai };
    const horseAi = horseRes.fi ? horseRes.actAi : ai;
    return { effAi, horseAi };
  }
  _actForPart(part, ai, effAi, horseAi) {
    if (/^(head|hair|shoulder|body|lhand|rhand)$/.test(part)) return effAi;
    if (/^(horsef|horsem|horseb|horsefFx|horsemFx|horsebFx)$/.test(part)) return horseAi;
    return ai;
  }
  shadowFile(look, ai) { return this.meta.sex[look.sex].shadow[ai] || 0; }
  // Bộ phận chuẩn quyết định số khung của động tác: thân, không có thì ngựa giữa, không có nữa thì bộ phận đầu tiên có file
  mainPart(look, ai) {
    const { effAi, horseAi } = this._effActs(look, ai);
    for (const p of ["body", "horsem", ...Object.keys(this.meta.parts)]) {
      if (this.partFile(look, p, this._actForPart(p, ai, effAi, horseAi))) return p;
    }
    return null;
  }
  // Mọi file cần để vẽ 1 động tác
  filesFor(look, ai) {
    const out = new Set();
    const { effAi, horseAi } = this._effActs(look, ai);
    for (const part of Object.keys(look.parts)) {
      const fi = this.partFile(look, part, this._actForPart(part, ai, effAi, horseAi));
      if (fi) out.add(fi);
    }
    const sh = this.shadowFile(look, effAi); if (sh) out.add(sh);
    return [...out];
  }

  // ---------- tải ----------
  _sheet(fi) {
    const c = this._load.get(fi);
    if (c && (!c.failed || performance.now() - c.failed < RETRY_MS)) return c.p;
    const e = { p: null, failed: 0 };
    e.p = layTep(this.fileUrl(fi))
      .then((ab) => decodeAtlasAsync(ab, this.file(fi)[3]))
      .then((s) => {
        DEM_SPR.giai++;
        this._sheets.set(fi, s);
        if (this._sheets.size > MAX_SHEETS) this._evict();
        return s;
      })
      .catch(() => { e.failed = performance.now(); return null; });
    this._load.set(fi, e);
    return e.p;
  }
  _evict() {
    while (this._sheets.size > MAX_SHEETS) {
      const oldFi = this._sheets.keys().next().value;
      const oldS = this._sheets.get(oldFi);
      this._sheets.delete(oldFi);
      this._load.delete(oldFi);
      closeSheet(oldS);
      const pref = oldFi + "|";
      for (const [k, c] of this._tint) if (k.startsWith(pref)) { if (c && typeof c.close === "function") try { c.close(); } catch {} this._tint.delete(k); }
      for (const [k, sg] of this._selfGlow) if (k.startsWith(pref)) { if (sg && sg.canvas && typeof sg.canvas.close === "function") try { sg.canvas.close(); } catch {} this._selfGlow.delete(k); }
    }
  }
  // Hào quang tự sinh từ đúng bóng vũ khí (đệm PAD px 4 phía + blur 2 tầng): vũ khí luôn nằm chính giữa tâm hào quang
  // cho các vũ khí mượn vệt sáng cổ điển (_rf_002..007_) vốn lệch tâm/lệch góc.
  _selfGlowSheet(fi, S, color) {
    const col = color == null ? 0xeaf4ff : color;
    const key = fi + "|" + col;
    const cached = this._selfGlow.get(key);
    if (cached) {
      if (this._selfGlow.size > MAX_SELF_GLOW * 0.75) { this._selfGlow.delete(key); this._selfGlow.set(key, cached); }
      return cached;
    }
    if (this._selfGlowPend.has(key)) return null;
    this._selfGlowPend.add(key);
    buildSelfGlowAsync(S.canvas, S.rects, col).then((res) => {
      this._selfGlowPend.delete(key);
      if (this._sheets.get(fi) !== S) {
        if (res && res.canvas && typeof res.canvas.close === "function") try { res.canvas.close(); } catch {}
        return;
      }
      this._selfGlow.set(key, res);
      while (this._selfGlow.size > MAX_SELF_GLOW) {
        const oldK = this._selfGlow.keys().next().value;
        const oldSg = this._selfGlow.get(oldK);
        this._selfGlow.delete(oldK);
        if (oldSg && oldSg.canvas && typeof oldSg.canvas.close === "function") try { oldSg.canvas.close(); } catch {}
      }
    }).catch(() => {
      this._selfGlowPend.delete(key);
      if (this._sheets.get(fi) === S && !this._selfGlow.has(key)) {
        try { this._selfGlowSheetSync(fi, S, col); } catch {}
      }
    });
    return null;
  }
  _selfGlowSheetSync(fi, S, color) {
    const col = color == null ? 0xeaf4ff : color;
    const key = fi + "|" + col;
    let out = this._selfGlow.get(key);
    if (out) return out;
    const PAD = 6, MAX_W = 2048;
    let px = 0, py = 0, shelf = 0, W = 1;
    const paddedRects = S.rects.map((r) => {
      if (!r || !r.w || !r.h) return { x: 0, y: 0, w: 0, h: 0, ox: 0, oy: 0 };
      const pw = r.w + PAD * 2, ph = r.h + PAD * 2;
      if (px > 0 && px + pw > MAX_W) { py += shelf; px = 0; shelf = 0; }
      const pr = { x: px, y: py, w: pw, h: ph, ox: r.ox - PAD, oy: r.oy - PAD };
      px += pw; shelf = Math.max(shelf, ph); W = Math.max(W, px);
      return pr;
    });
    const H = Math.max(1, py + shelf);
    const makeCanvas = (w, h) => (typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h }));
    const sc = makeCanvas(S.canvas.width, S.canvas.height);
    const sg = sc.getContext("2d", { willReadFrequently: true });
    sg.drawImage(S.canvas, 0, 0);
    const srcW = S.canvas.width, srcData = sg.getImageData(0, 0, srcW, S.canvas.height).data;
    const dst = makeCanvas(W, H);
    const dg = dst.getContext("2d");
    const outImg = dg.createImageData(W, H), od = outImg.data;
    const cr = (col >> 16) & 255, cg = (col >> 8) & 255, cb = col & 255;

    const blur1D = (src, w, h, rad, horiz, dstArr) => {
      const span = rad * 2 + 1;
      if (horiz) {
        for (let y = 0; y < h; y++) {
          const row = y * w;
          let sum = 0;
          for (let dx = -rad; dx <= rad; dx++) {
            const x = dx < 0 ? 0 : dx >= w ? w - 1 : dx;
            sum += src[row + x];
          }
          for (let x = 0; x < w; x++) {
            dstArr[row + x] = sum / span;
            const xAdd = x + rad + 1, xSub = x - rad;
            sum += src[row + (xAdd >= w ? w - 1 : xAdd)] - src[row + (xSub < 0 ? 0 : xSub)];
          }
        }
      } else {
        for (let x = 0; x < w; x++) {
          let sum = 0;
          for (let dy = -rad; dy <= rad; dy++) {
            const y = dy < 0 ? 0 : dy >= h ? h - 1 : dy;
            sum += src[y * w + x];
          }
          for (let y = 0; y < h; y++) {
            dstArr[y * w + x] = sum / span;
            const yAdd = y + rad + 1, ySub = y - rad;
            sum += src[(yAdd >= h ? h - 1 : yAdd) * w + x] - src[(ySub < 0 ? 0 : ySub) * w + x];
          }
        }
      }
    };

    for (let i = 0; i < S.rects.length; i++) {
      const r = S.rects[i], pr = paddedRects[i];
      if (!r || !r.w || !r.h) continue;
      const pw = pr.w, ph = pr.h, sz = pw * ph;
      const m0 = new Float32Array(sz), tmp = new Float32Array(sz), b2 = new Float32Array(sz), b5 = new Float32Array(sz);
      for (let y = 0; y < r.h; y++) {
        const sRow = ((r.y + y) * srcW + r.x) * 4;
        const dRow = (y + PAD) * pw + PAD;
        for (let x = 0; x < r.w; x++) m0[dRow + x] = srcData[sRow + x * 4 + 3] / 255;
      }
      blur1D(m0, pw, ph, 2, true, tmp);
      blur1D(tmp, pw, ph, 2, false, b2);
      blur1D(m0, pw, ph, 5, true, tmp);
      blur1D(tmp, pw, ph, 5, false, b5);
      blur1D(b5, pw, ph, 5, true, tmp);
      blur1D(tmp, pw, ph, 5, false, b5);
      for (let y = 0; y < ph; y++) {
        const dRow = ((pr.y + y) * W + pr.x) * 4;
        const mRow = y * pw;
        for (let x = 0; x < pw; x++) {
          const idx = mRow + x;
          const outer = b5[idx], inner = b2[idx], orig = m0[idx];
          const glow = Math.min(1, outer * 1.15 + inner * 0.75);
          if (glow < 0.01) continue;
          const a = orig > 0.5 ? Math.min(1, glow * 0.20) : Math.min(1, glow * 0.88);
          const hot = Math.min(0.24, inner * 0.24);
          const o = dRow + x * 4;
          od[o] = Math.min(255, Math.round(cr * (1 - hot) + 255 * hot));
          od[o + 1] = Math.min(255, Math.round(cg * (1 - hot) + 255 * hot));
          od[o + 2] = Math.min(255, Math.round(cb * (1 - hot) + 255 * hot));
          od[o + 3] = Math.round(a * 255);
        }
      }
    }
    dg.putImageData(outImg, 0, 0);
    out = { canvas: dst.transferToImageBitmap ? dst.transferToImageBitmap() : dst, rects: paddedRects };
    this._selfGlow.set(key, out);
    while (this._selfGlow.size > MAX_SELF_GLOW) {
      const oldK = this._selfGlow.keys().next().value;
      const oldSg = this._selfGlow.get(oldK);
      this._selfGlow.delete(oldK);
      if (oldSg && oldSg.canvas && typeof oldSg.canvas.close === "function") try { oldSg.canvas.close(); } catch {}
    }
    return out;
  }
  purge(keep = 120) {
    for (const c of this._tint.values()) if (c && typeof c.close === "function") try { c.close(); } catch {}
    this._tint.clear();
    for (const sg of this._selfGlow.values()) if (sg && sg.canvas && typeof sg.canvas.close === "function") try { sg.canvas.close(); } catch {}
    this._selfGlow.clear();
    this._selfGlowPend.clear();
    while (this._sheets.size > keep) {
      const oldFi = this._sheets.keys().next().value;
      const oldS = this._sheets.get(oldFi);
      this._sheets.delete(oldFi);
      this._load.delete(oldFi);
      closeSheet(oldS);
    }
  }
  async ensure(look, want) {
    const ai = this.actIndex(look, want);
    if (ai < 0) return false;
    const r = await Promise.all(this.filesFor(look, ai).map((fi) => this._sheet(fi)));
    return r.every(Boolean);
  }

  // ---------- khung + thứ tự ----------
  // Số khung mỗi hướng của động tác (theo bộ phận chuẩn)
  frameCount(look, want) {
    const ai = this.actIndex(look, want);
    if (ai < 0) return 0;
    const p = this.mainPart(look, ai);
    if (!p) return 0;
    const { effAi, horseAi } = this._effActs(look, ai);
    return this.file(this.partFile(look, p, this._actForPart(p, ai, effAi, horseAi)))[3];
  }
  loops(name) { return LOOP.test(name); }
  // Khung k (0..n-1) tại thời điểm t giây. ms = ms mỗi khung (mặc định 1 vòng engine); duration (giây / lượt) thì chia đều.
  frameAt(n, name, t, ms, duration) {
    if (!n) return 0;
    const step = duration > 0 ? (duration * 1000) / n : Math.max(ms || TICK_MS, 1);
    const j = Math.floor(((t || 0) * 1000) / step);
    return this.loops(name) ? ((j % n) + n) % n : Math.max(0, Math.min(j, n - 1));
  }
  // Hàng (hướng trong file) cho hướng 0..7
  row(F, dir) { const ud = F[2]; return ud >= 8 ? dir * (ud / 8) : Math.floor((dir * ud) / 8); }
  // Khung của 1 file khi bộ phận chuẩn ở khung k / n. Cùng số khung -> k. File 1 hướng / hiệu ứng có số khung khác -> vòng riêng.
  // Còn lại (vài file khác số khung thân, xem README) -> chia tỉ lệ.
  partFrame(F, dir, k, n, t, own) {
    const per = F[3];
    let kk;
    if (per === n) kk = k;
    else if (own) kk = t == null ? k % per : Math.floor((t * 1000) / TICK_MS) % per;
    else kk = Math.min(per - 1, Math.floor((k * per) / n));
    return this.row(F, dir) * per + kk;
  }
  // Thứ tự vẽ (mã bộ phận) cho động tác ai, hướng dir, khung trên cả file thân g
  order(sex, ai, dir, g) {
    const O = this.meta.sex[sex].order, a = O.act[ai];
    const base = (a && a.line && a.line[g]) || (a && a.dir && a.dir[dir]) || O.def[dir];
    // Hướng lưng (3=NW, 4=N, 5=NE): bảng gốc vẽ tóc (1) TRƯỚC đầu (0) nên đầu che mất đuôi tóc (chỉ lộ gáy).
    // Đẩy tóc (1) lên ngay sau đầu (0) và sau thân (5)/vai (4)/áo choàng (16) khi bị vẽ sau chúng.
    if ((dir === 3 || dir === 4 || dir === 5) && base) {
      const i0 = base.indexOf(0), i1 = base.indexOf(1);
      const i5 = base.indexOf(5), i4 = base.indexOf(4), i16 = base.indexOf(16);
      const needAfter = Math.max(i0, i5, i4, i16);
      if (i1 >= 0 && i0 >= 0 && i1 < needAfter) {
        let fixed = this._backOrderCache.get(base);
        if (!fixed) {
          fixed = base.filter((c) => c !== 1);
          const pos = Math.max(fixed.indexOf(0), fixed.indexOf(5), fixed.indexOf(4), fixed.indexOf(16));
          fixed.splice(pos + 1, 0, 1);
          this._backOrderCache.set(base, fixed);
        }
        return fixed;
      }
    }
    return base;
  }
  // Màu nhuộm hiệu ứng (cột ChangeColor, 0xRRGGBB) hoặc null (vẽ nguyên màu)
  fxColor(look, fx) { const c = ((this.meta.sex[look.sex].fxColor || {})[fx] || {})[look.parts[fx]]; return c == null ? null : c; }
  // Tấm hiệu ứng (hào quang vũ khí / ngựa) đã đổi "nền đen" thành trong suốt, nhớ đệm theo file + màu.
  // File hiệu ứng là ảnh tối trên nền đen đục, vốn chỉ đúng khi cộng sáng lên nền đục (bản đồ). Vẽ lên khung trong suốt
  // (xem trước Cẩm Tú Nương / XOYO / tủ đồ) thì nền đen hiện thành quầng đen. Ở đây lấy độ sáng làm alpha:
  // alpha = max(r,g,b), màu = màu / alpha. Bản premultiplied trùng đúng ảnh gốc nên cộng sáng lên bản đồ không đổi,
  // còn chỗ đen thành trong suốt. Có màu nhuộm (cột ChangeColor) thì nhân màu trước: màu điểm × màu nhuộm / 255.
  _fxSheet(fi, S, color) {
    const key = fi + "|" + (color == null ? "fx" : color);
    let c = this._tint.get(key);
    if (c) return c;
    const W = S.canvas.width, H = S.canvas.height;
    c = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(W, H) : Object.assign(document.createElement("canvas"), { width: W, height: H });
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(S.canvas, 0, 0);
    try {
      const img = g.getImageData(0, 0, W, H), d = img.data;
      const cr = color == null ? 255 : (color >> 16) & 255, cg = color == null ? 255 : (color >> 8) & 255, cb = color == null ? 255 : color & 255;
      for (let i = 0; i < d.length; i += 4) {
        const A = d[i + 3];
        if (!A) continue;
        let r = d[i], gg = d[i + 1], b = d[i + 2];
        if (color != null) { r = (r * cr + 127) / 255; gg = (gg * cg + 127) / 255; b = (b * cb + 127) / 255; }
        const m = r > gg ? (r > b ? r : b) : gg > b ? gg : b;
        if (m < 1) { d[i + 3] = 0; continue; }
        const k = 255 / m;
        d[i] = r * k; d[i + 1] = gg * k; d[i + 2] = b * k; d[i + 3] = (m * A) / 255;
      }
      g.putImageData(img, 0, 0);
    } catch {}
    const bmp = c.transferToImageBitmap ? c.transferToImageBitmap() : c;
    this._tint.set(key, bmp);
    while (this._tint.size > MAX_TINT) {
      const oldK = this._tint.keys().next().value;
      const oldC = this._tint.get(oldK);
      this._tint.delete(oldK);
      if (oldC && typeof oldC.close === "function") try { oldC.close(); } catch {}
    }
    return bmp;
  }
  // Thứ tự trên lấy từ đâu: "line" | "dir" | "default"
  orderSource(sex, ai, dir, g) {
    const a = this.meta.sex[sex].order.act[ai];
    return a && a.line && a.line[g] ? "line" : a && a.dir && a.dir[dir] ? "dir" : "default";
  }

  // ---------- vẽ ----------
  // opt: { act, dir 0..7, t (giây) | frame, ms, duration, x, y (điểm chân), scale, alpha, shadow (mặc định true),
  //        orderFn(sex, ai, dir, g, k) -> [mã] (chỉ để trang xem so cách đọc khác; game không dùng) }
  // Trả về { act, frame, n, top, missing } hoặc null nếu chưa tải xong bộ phận chuẩn.
  draw(ctx, look, opt) {
    const ai = this.actIndex(look, opt.act);
    if (ai < 0) return null;
    const { effAi, horseAi } = this._effActs(look, ai);
    const name = this.meta.acts[effAi] || this.meta.acts[ai], main = this.mainPart(look, ai);
    if (!main) return null;
    const mainAi = this._actForPart(main, ai, effAi, horseAi);
    const MF = this.file(this.partFile(look, main, mainAi)), n = MF[3];
    const dir = (((opt.dir | 0) % 8) + 8) % 8, sc = opt.scale || 1;
    const k = opt.frame != null ? Math.max(0, Math.min(n - 1, opt.frame | 0)) : this.frameAt(n, name, opt.t, opt.ms, opt.duration);
    const g = this.row(MF, dir) * n + k;
    const tOwn = opt.frame != null ? null : opt.t || 0;
    const pa = ctx.globalAlpha, ps = ctx.imageSmoothingEnabled;
    ctx.globalAlpha = opt.alpha == null ? 1 : opt.alpha;
    ctx.imageSmoothingEnabled = sc !== 1;
    let top = 0, pending = false, drewMain = false;
    const missing = [];
    // fx = null (bộ phận thường) | { color } (hiệu ứng: nhuộm màu nếu có rồi vẽ cộng sáng)
    const blit = (fi, own, fx) => {
      const F = this.file(fi), S = this._sheets.get(fi);
      if (!S) { pending = true; this._sheet(fi); return false; }
      if (this._sheets.size > MAX_SHEETS * 0.75) { this._sheets.delete(fi); this._sheets.set(fi, S); }
      const r = S.rects[this.partFrame(F, dir, k, n, tOwn, own)];
      if (!r) return false;
      const ax = F.length > 4 ? F[4] : this.meta.anchor[0], ay = F.length > 4 ? F[5] : this.meta.anchor[1];
      const fsc = sc * (F.length > 6 ? F[6] : 1);
      if (r.w && r.h) {
        // opt.loc: tô màu choáng / chậm / độc cả người (bản giữ sẵn — spr.js anhLoc; bộ phận hiệu ứng cộng sáng giữ nguyên)
        const src = fx ? this._fxSheet(fi, S, fx.color) : opt.loc ? anhLoc(S, opt.loc) : S.canvas;
        if (fx) {
          const prevComp = ctx.globalCompositeOperation;
          ctx.globalCompositeOperation = "lighter";
          const dx = Math.round(opt.x + (r.ox - ax) * fsc), dy = Math.round(opt.y + (r.oy - ay) * fsc), dw = r.w * fsc, dh = r.h * fsc;
          ctx.drawImage(src, r.x, r.y, r.w, r.h, dx, dy, dw, dh);
          // Hào quang nhấp nháy + tỏa rộng (anh Khoai 13/12 "tăng nhịp nhấp nháy và phát hào quang lên 1 chút"): khung hiệu ứng phải khớp
          // khung thân (bám theo vũ khí) nên không tăng tốc khung, mà vẽ thêm 2 lớp cộng sáng có độ đậm dao động theo đồng hồ:
          // lớp 1 trùng chỗ (sáng hơn), lớp 2 phóng to quanh tâm khung (quầng tỏa ra). Chỉnh FX_GLOW ở đầu file.
          const a0 = ctx.globalAlpha, G = FX_GLOW;
          const song = 0.5 + 0.5 * Math.sin((performance.now() / 1000) * Math.PI * 2 * G.hz);
          ctx.globalAlpha = a0 * (G.sang + G.nhay * song);
          ctx.drawImage(src, r.x, r.y, r.w, r.h, dx, dy, dw, dh);
          const k = G.to, cx = dx + dw / 2, cy = dy + dh / 2;
          ctx.globalAlpha = a0 * (G.toa + G.toaNhay * song);
          const sm = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = true; // lớp tỏa phóng to: nội suy mịn cho quầng mềm
          ctx.drawImage(src, r.x, r.y, r.w, r.h, cx - (dw * k) / 2, cy - (dh * k) / 2, dw * k, dh * k);
          ctx.imageSmoothingEnabled = sm;
          ctx.globalAlpha = a0;
          ctx.globalCompositeOperation = prevComp;
        } else {
          ctx.drawImage(src, r.x, r.y, r.w, r.h, Math.round(opt.x + (r.ox - ax) * fsc), Math.round(opt.y + (r.oy - ay) * fsc), r.w * fsc, r.h * fsc);
        }
      }
      return r;
    };
    if (opt.shadow !== false) { const sh = this.shadowFile(look, effAi); if (sh) blit(sh, false); }
    for (const code of opt.orderFn ? opt.orderFn(look.sex, effAi, dir, g, k) : this.order(look.sex, effAi, dir, g)) {
      const part = this.codePart[code];
      if (!part || !look.parts[part]) continue;
      const pAi = this._actForPart(part, ai, effAi, horseAi);
      const fi = this.partFile(look, part, pAi);
      if (!fi) { missing.push(part); continue; }
      const F = this.file(fi);
      const r = blit(fi, F[2] === 1 && F[3] !== n);
      if (r && (part === "body" || part === "head" || part === "horsem") && r.h) {
        const ay0 = F.length > 4 ? F[5] : this.meta.anchor[1], fsc0 = sc * (F.length > 6 ? F[6] : 1);
        top = Math.min(top, (r.oy - ay0) * fsc0);
      }
      if (r && part === main) drewMain = true;
      for (const fx of this.fxOf[part] || []) {
        const ff = this.partFile(look, fx, pAi);
        if (!ff) continue;
        const fxCol = this.fxColor(look, fx);
        const FF = this.file(ff);
        const useSelfGlow =
          (part === "rweapon" || part === "lweapon") &&
          look.parts[part] >= 5000 &&
          /_(rf|lf)_00[2-7]_/.test(FF[0]) &&
          !/_(rw|lw)_000_/.test(F[0]) &&
          r && r.w >= 6 && r.h >= 6 &&
          this._sheets.get(fi);
        if (useSelfGlow) {
          const sg = this._selfGlowSheet(fi, this._sheets.get(fi), fxCol);
          const pr = sg && sg.rects[this.partFrame(F, dir, k, n, tOwn, F[2] === 1 && F[3] !== n)];
          if (pr && pr.w && pr.h) {
            const ax = F.length > 4 ? F[4] : this.meta.anchor[0], ay = F.length > 4 ? F[5] : this.meta.anchor[1];
            const fsc = sc * (F.length > 6 ? F[6] : 1);
            const dx = Math.round(opt.x + (pr.ox - ax) * fsc), dy = Math.round(opt.y + (pr.oy - ay) * fsc), dw = pr.w * fsc, dh = pr.h * fsc;
            const prevComp = ctx.globalCompositeOperation, a0 = ctx.globalAlpha, G = FX_GLOW;
            const song = 0.5 + 0.5 * Math.sin((performance.now() / 1000) * Math.PI * 2 * G.hz);
            ctx.globalCompositeOperation = "lighter";
            ctx.drawImage(sg.canvas, pr.x, pr.y, pr.w, pr.h, dx, dy, dw, dh);
            ctx.globalAlpha = a0 * (G.sang + G.nhay * song);
            ctx.drawImage(sg.canvas, pr.x, pr.y, pr.w, pr.h, dx, dy, dw, dh);
            ctx.globalAlpha = a0;
            ctx.globalCompositeOperation = prevComp;
          }
        } else {
          blit(ff, true, { color: fxCol });
        }
      }
    }
    ctx.globalAlpha = pa;
    ctx.imageSmoothingEnabled = ps;
    if (pending) this.ensure(look, opt.act);
    return drewMain ? { act: name, ai, frame: k, n, g, top, missing } : null;
  }
}
