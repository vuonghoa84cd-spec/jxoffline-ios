// Đồ + tiền rơi trên đất như client (anh muốn 25/10; kho assets/web/roi — cong-cu/dung-vat-roi.mjs từ \settings\obj\ObjData.txt):
// mỗi vật có hình đang rơi (chạy 1 lần) rồi hình nằm trên đất (lặp — vệt sáng lướt qua), điểm (cx, cy) đặt đúng chỗ rơi; khung theo
// mili-giây của file .spr; vẽ × scale như mọi hình kho web. Món -> vật theo bảng đồ client (cột 对应物件索引); tiền -> đống to nhỏ theo
// \settings\obj\MoneyObj.txt (≤ 200, ≤ 1000, ≤ 5000, ≤ 1 vạn, hơn nữa). Màu tên: \settings\obj\ObjNameColor.ini (0 trắng, 3 xanh lam).
//   const R = await RoiPack.load(); const id = R.ofItem(k) | R.ofMoney(lượng); R.draw(ctx, id, t, x, y) -> đỉnh hình; R.sound(id)

const BASE = "assets/web/roi/";

export class RoiPack {
  static async load(base = BASE) {
    const r = await fetch(base + "roi.json");
    if (!r.ok) throw new Error("Không đọc được roi.json");
    return new RoiPack(await r.json(), base);
  }
  constructor(meta, base) { this.M = meta; this.base = base; this.imgs = {}; }
  _pick(id, fb = 377) { return this.M.vat[id] ? id : (this.M.vat[fb] ? fb : null); }
  ofItem(k, itemMeta = null) {
    let id = this.M.mon[k];
    if (id && this.M.vat[id]) return id;
    const raw = typeof k === "string" ? k : "";
    const sub = raw.startsWith("ace:") ? raw.slice(4) : raw;
    if (sub !== raw) {
      id = this.M.mon[sub] || (sub.startsWith("pot:") ? this.M.mon["potion:" + sub.slice(4)] : 0);
      if (id && this.M.vat[id]) return id;
    }
    const m = itemMeta || {};
    const nm = String(m.n || "").toLowerCase();
    const ic = String(m.ic || "").toLowerCase();

    // 1. Trang bị có trường t (0..14) hoặc nhóm gr / g
    if (m.t === 0 || m.g === "weapon") {
      if (m.p === 1 || /đao|blade/.test(nm + " " + ic)) return this._pick(10, 9);
      if (m.p === 2 || /côn|bổng|staff|rod/.test(nm + " " + ic)) return this._pick(11, 9);
      if (m.p === 3 || /thương|spear|lance/.test(nm + " " + ic)) return this._pick(12, 9);
      if (m.p === 4 || /chùy|hammer/.test(nm + " " + ic)) return this._pick(13, 9);
      if (m.p === 5 || /song đao|thích|twin|double/.test(nm + " " + ic)) return this._pick(14, 9);
      return this._pick(9);
    }
    if (m.t === 1) {
      if (/nỗ|cung|bow|crossbow/.test(nm + " " + ic)) return this._pick(16, 15);
      if (/tụ tiễn|châm|đinh|arrow|dart/.test(nm + " " + ic)) return this._pick(17, 15);
      return this._pick(15);
    }
    if (m.t === 2 || m.g === "armor") return this._pick(/giáp|khải|armor/.test(nm) ? 23 : 22);
    if (m.t === 3) return this._pick(37); // Nhẫn
    if (m.t === 4 || m.t === 9 || m.t === 14 || m.gr === "trangsuc") return this._pick(36); // Dây chuyền / Ngọc bội / Trang sức
    if (m.t === 5) return this._pick(26); // Giày
    if (m.t === 6) return this._pick(32); // Đai lưng
    if (m.t === 7 || m.g === "helm") return this._pick(/khôi|mão/.test(nm) ? 29 : 28); // Mũ
    if (m.t === 8) return this._pick(35); // Hộ uyển / Bao tay
    if (m.t === 10 || m.g === "horse" || m.gr === "ngua") return this._pick(40); // Ngựa
    if (m.t === 11 || m.gr === "matna") return this._pick(348, 377); // Mặt nạ
    if (m.t === 12 || m.g === "mantle" || m.gr === "phiphong") return this._pick(338, 377); // Phi phong (đúng sprite Phi Phong)
    if (m.t === 13 || m.gr === "an") return this._pick(352, 377); // Ấn

    // 2. Tiền đồng / Kim nguyên bảo
    if (sub === "qk:417" || /tiền đồng|nguyên bảo/.test(nm)) return this._pick(269, 267);

    // 3. Thuốc, đan, hoàn, lộ, tửu
    if (sub.startsWith("pot:") || sub.startsWith("potion:") || m.thuoc || m.g === 1) {
      if (/tái tạo|ngũ hoa|thừa tiên|càn khôn/.test(nm) || m.d === 2) return this._pick(311, 19);
      if (/ngưng thần|đại bổ|ô đầu|nội lực/.test(nm) || m.d === 1) return this._pick(309, 20);
      if (/kim sáng|hồi thiên|cửu chuyển|sinh lực/.test(nm) || m.d === 0) return this._pick(307, 18);
      return this._pick(19, 18);
    }
    if (/thảo lộ|bảo lộ|duyên lộ|quả lộ|ngũ hoa lộ/.test(nm)) return this._pick(370, 19);
    if (/tửu|rượu/.test(nm)) return this._pick(376, 19);
    if (/hoàn|đan|tán|thuốc/.test(nm) || ic.includes("medecine/")) return this._pick(19, 18);

    // 4. Vật phẩm tiêu hao / nguyên liệu / lễ bao / sách / lệnh bài / đá quý
    if (/mã bài/.test(nm)) return this._pick(385, 40);
    if (/thủy tinh|bảo thạch/.test(nm)) return this._pick(333, 425);
    if (/huyền tinh|kim loại|khoáng|thạch|văn cương|tinh ngọc|bảo châu|ngọc/.test(nm)) return this._pick(425, 333);
    if (/bí kíp|mật tịch|tẩy tủy|tâm kinh|quyển|sách|cẩm nang|đồ chí/.test(nm) || ic.includes("lection")) return this._pick(/cẩm nang/.test(nm) ? 448 : /đại thành/.test(nm) ? 368 : 341);
    if (/mật đồ|bản đồ|sơn hà|mảnh/.test(nm)) return this._pick(/mật đồ/.test(nm) ? 368 : 351);
    if (/sát thủ/.test(nm)) return this._pick(336, 352);
    if (/lệnh|bài|tín vật|ấn/.test(nm) || ic.includes("token")) return this._pick(352, 336);
    if (/phù|truyền tống/.test(nm)) return this._pick(38, 352);
    if (/hương bao/.test(nm)) return this._pick(348, 377);
    if (/bảo hạp|cẩm hạp|rương/.test(nm)) return this._pick(/phú quý/.test(nm) ? 433 : 367);
    if (/lễ bao|lễ hộp|hộp|túi quà|túi/.test(nm)) return this._pick(377, 344);
    if (/pháo hoa/.test(nm)) return this._pick(334, 377);
    if (/hoa|thảo|liên|lan|hồng|tơ|chỉ/.test(nm)) return this._pick(330, 377);

    // Fallback gọn là hộp vật phẩm (377), không dùng 41 (áo lễ phục)
    return this._pick(377, 19);
  }
  ofMoney(g) { const t = this.M.tien.find(([max]) => g <= max) || this.M.tien[this.M.tien.length - 1]; return t && this.M.vat[t[1]] ? t[1] : null; }
  // màu tên của vật: 0 trắng (đồ trắng, thuốc, tiền), 3 xanh lam (đồ xanh)
  color(i) { const c = this.M.mau[i] || [255, 255, 255]; return `rgb(${c.join(",")})`; }
  sound(id) { const v = this.M.vat[id]; return v && v.sound ? "../roi/" + v.sound : null; } // GameAudio.play tính từ assets/web/sound/
  // thời gian hình đang rơi (giây); vật không có hình rơi: nằm ngay
  fallTime(id) { const v = this.M.vat[id], f = v && v.roi; return f ? (f.n * f.ms) / 1000 : 0; }
  _img(f) { let im = this.imgs[f.file]; if (!im) { im = this.imgs[f.file] = new Image(); im.src = this.base + f.file; } return im.complete && im.naturalWidth ? im : null; }
  // t = giây từ lúc rơi; (x, y) = chỗ rơi trên bản đồ. Trả về y đỉnh hình (đặt tên vật), null nếu chưa có hình.
  draw(ctx, id, t, x, y) {
    const v = this.M.vat[id]; if (!v) return null;
    const ft = this.fallTime(id), f = t < ft ? v.roi : v.nam, im = f && this._img(f);
    if (!im) return null;
    const k = t < ft ? Math.min(f.n - 1, Math.floor((t * 1000) / f.ms)) : Math.floor(((t - ft) * 1000) / f.ms) % f.n;
    const s = this.M.scale, top = Math.round(y - v.nam.cy * s);
    ctx.drawImage(im, k * f.w, 0, f.w, f.h, Math.round(x - f.cx * s), Math.round(y - f.cy * s), Math.round(f.w * s), Math.round(f.h * s));
    return top;
  }
}
