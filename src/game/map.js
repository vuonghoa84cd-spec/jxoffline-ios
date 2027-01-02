// Bản đồ trong game: ảnh nền + lưới vật cản của kho bản đồ web (assets/web/map, ×0.75 — xem assets/web/README.md).
//
//   const map = await GameMap.load(MAPS, "140");   // MAPS = assets/web/map/map.json, "140" = khóa ảnh bản đồ
//   map.drawBg(ctx, cam, vw, vh)                      // vẽ nền khung nhìn
// Bản đồ dựng nguyên từ client (assets/web/map/full — tools/build-client-map.mjs, vd Ba Lăng huyện "c53") không có 1 ảnh mà là ô
// ảnh 768×768 (m.tiles): chỉ tải ô quanh khung nhìn (+ 1 vòng ô kề để đi tới không thấy đen), chỉ giữ vừa đủ số ô đó trong bộ nhớ.
// Lớp che (m.objects): nhà / cây / tường / đồ vật là hình riêng — map.objectsIn(cam, vw, vh) trả các vật trong khung nhìn đã xếp theo
// chân vật, map.behind(e, o) = nhân vật / quái e đứng sau vật o (bị che), map.drawObj(ctx, o); world.js vẽ xen với thân người, quái.
//   map.walkable(x, y); map.path(ax, ay, bx, by); map.randomSpot(rand, avoid)
//   map.an(x, y) — ô thuộc khu an toàn (trong thôn / thành: phi chiến đấu như client — jmo.an, cong-cu/dung-khu-an-toan.mjs); map.cong = cổng
//
// Tọa độ = px của ảnh bản đồ web. Góc nhìn nghiêng của Võ Lâm: 1 px màn hình theo trục y = 2 đơn vị "logic" — mọi khoảng
// cách / tốc độ trong game tính theo logic (ldist) như engine client, nên đi dọc chậm hơn đi ngang trên màn hình.
//
// Vùng đi được: giống game idle cũ (js/mapobs.js) — ô trống nối 8 hướng, đi chéo chỉ khi 2 ô kề cạnh cũng trống; chỉ dùng vùng
// liên thông LỚN NHẤT (các vùng lẻ là chỗ kẹt / ngoài thành).

export const ldist = (ax, ay, bx, by) => Math.hypot(bx - ax, (by - ay) * 2);
const OB = 768;       // ô chia vật của lớp che (px)
// tìm đường: giữ mảng nháp giữa các lần chỉ khi lưới ≤ chừng này ô (map.path). Chiến trường Tống Kim 377 (anh 06/11 — 880 × 1504 = 1,32 triệu ô, 40–80 bot
// + ~70 quân tìm đường): giữ (~16 MB) — bản trước 1,2 triệu thì mỗi lần tìm cấp mới 3 mảng cỡ cả lưới, dọn rác liên tục; Biện Kinh (1,9 triệu ô) vẫn không giữ
const A_GIU = 1400000;
// tải có hạn (anh 28/10 "thanh loading kiểm tra kĩ, tránh lỗi dẫn đến không đồng bộ game"): bản đầu mạng / đường hầm khựng 1 yêu cầu là màn chờ
// đổi bản đồ treo mãi. KHUNG_MS: quá chừng đó không nhận thêm byte nào thì bỏ (rồi thử lại — thuLai); O_MS: chờ 1 ô ảnh / hình vật (warm) tối đa
// chừng đó rồi vào luôn — ô chưa có thì vẽ tới tải tiếp
const KHUNG_MS = 20000, O_MS = 15000;

// Ngoại biên 3 lớp theo biome (Phương án A nâng cấp): ảnh vật thể tự nhiên từ kho full/*/o (100% cây/bụi/đá thật, không nhà cửa/bảng hiệu)
const EDGE_PROPS = {
  tree: [
    "full/53/o/335.png",
    "full/53/o/317.png",
    "full/53/o/4.png",
    "full/53/o/53.png",
  ],
  bush: [
    "full/53/o/123.png",
    "full/53/o/204.png",
  ],
  rock: [
    "full/hh14/o/42.png",
    "full/hh14/o/41.png",
  ],
};

// Cấu hình 7 biome cho mọi bản đồ: bật nối gương trên MỌI biome (kể cả hang động) để xóa dứt điểm vết cắt đen cứng;
// hang động không rải đá nổi giả; đường cong sương mờ tăng mượt theo bậc ba từ mép bản đồ ra ngoài
const BIOME_CFG = {
  dong_bang: { bg: [10, 18, 27],   fog: [10, 18, 27],    alpha: 0.96, mirror: true, tint: null,                         packs: [],                             cell: 0,   maxDist: 320, innerFeather: 16, outerSpan: 240 },
  dong:      { bg: [8, 10, 12],    fog: [8, 10, 12],     alpha: 0.96, mirror: true, tint: null,                         packs: [],                             cell: 0,   maxDist: 320, innerFeather: 16, outerSpan: 240 },
  tuyet:     { bg: [130, 148, 165], fog: [148, 168, 188], alpha: 0.62, mirror: true, tint: "rgba(218, 234, 248, 0.48)",  packs: ["tree", "rock"],               cell: 145, maxDist: 400, innerFeather: 16, outerSpan: 260 },
  samac:     { bg: [92, 74, 42],   fog: [76, 60, 34],    alpha: 0.64, mirror: true, tint: "rgba(168, 134, 88, 0.45)",   packs: ["rock"],                       cell: 165, maxDist: 380, innerFeather: 16, outerSpan: 260 },
  nuoc:      { bg: [16, 36, 46],   fog: [14, 30, 40],    alpha: 0.72, mirror: true, tint: null,                         packs: [],                             cell: 0,   maxDist: 340, innerFeather: 16, outerSpan: 250 },
  phuban:    { bg: [14, 16, 20],   fog: [14, 16, 20],    alpha: 0.78, mirror: true, tint: "rgba(18, 22, 28, 0.25)",     packs: ["rock"],                       cell: 175, maxDist: 340, innerFeather: 16, outerSpan: 240 },
  rung:      { bg: [18, 30, 19],   fog: [16, 28, 18],    alpha: 0.68, mirror: true, tint: null,                         packs: ["tree", "tree", "bush", "rock"], cell: 135, maxDist: 420, innerFeather: 16, outerSpan: 270 },
};

const INDOOR_PHUBAN = /(viêm đế|ngũ hành trận|mật|tầng|tháp|tiêu lộ)/i;

export function classifyBiome(zone) {
  if (!zone) return "rung";
  const name = String(zone.n || "").normalize("NFC");
  const kind = String(zone.kind || "").normalize("NFC");
  const mapKey = String(zone.map || "");
  const id = zone.id | 0;
  // Ngoại lệ chính xác dựa trên dữ liệu pixel bản đồ thực tế:
  // 340 Mạc Cao Quật là sa mạc nắng vàng ngoài trời; 7 Tần Lăng & 336/3360 Phong Lăng độ là rừng/đất ngoài trời;
  // 225/226/227 Sa Mạc 1/2/3 là địa đạo hang tối nhiều vách vực.
  if (id === 340) return "samac";
  if (id === 7 || id === 336 || id === 3360) return "rung";
  if (id === 225 || id === 226 || id === 227) return "dong";
  if (id === 145 || id === 201 || /(tuyết báo động|băng hà động)/i.test(name)) return "dong_bang";
  if (id === 1025 || mapKey.startsWith("hh") || /(động|hang|mật thất|địa cung|tần lăng)/i.test(name)) return "dong";
  if (/(trường bạch|tuyết)/i.test(name)) return "tuyet";
  if (/(sa mạc|mạc bắc)/i.test(name)) return "samac";
  if (kind === "đảo" || kind === "thuyền" || /(đảo|bến thuyền)/i.test(name)) return "nuoc";
  if (["ải", "viêm đế", "anh hùng tháp", "ngũ hành trận", "lôi đài", "đua ngựa", "tiêu lộ", "tongkim", "chiến"].includes(kind)) {
    return INDOOR_PHUBAN.test(name) ? "phuban" : "rung";
  }
  return "rung";
}

const _edgeAssets = new Map();
const _edgeFxCache = new Map();
const _hash2 = (x, y) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const _reflectIdx = (i, n) => {
  if (n <= 1) return { idx: 0, flip: (i & 1) !== 0 };
  const p = 2 * n;
  let m = ((i % p) + p) % p;
  if (m >= n) return { idx: p - 1 - m, flip: true };
  return { idx: m, flip: false };
};
function _getEdgeSprite(base, relPath, tint) {
  const key = base + relPath + "|" + (tint || "");
  let rec = _edgeAssets.get(key);
  if (rec) return rec;
  rec = { im: null, ready: false, tintCv: null };
  _edgeAssets.set(key, rec);
  if (typeof Image === "undefined") return rec;
  const rawKey = base + relPath + "|raw";
  let raw = _edgeAssets.get(rawKey);
  if (!raw) {
    raw = { im: new Image(), ready: false };
    raw.im.onload = () => { raw.ready = !!(raw.im.naturalWidth && raw.im.naturalHeight); };
    raw.im.src = base + relPath;
    _edgeAssets.set(rawKey, raw);
  }
  rec.raw = raw;
  return rec;
}
function _resolveEdgeSprite(rec, tint) {
  if (!rec || !rec.raw || !rec.raw.ready) return null;
  const im = rec.raw.im;
  if (!tint) return im;
  if (rec.tintCv) return rec.tintCv;
  if (typeof document === "undefined") return im;
  const cv = document.createElement("canvas");
  cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const g = cv.getContext("2d");
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = tint;
  g.fillRect(0, 0, cv.width, cv.height);
  rec.tintCv = cv;
  return cv;
}
function _getBiomeFx(biome) {
  let fx = _edgeFxCache.get(biome);
  if (fx) return fx;
  const C = BIOME_CFG[biome] || BIOME_CFG.rung;
  const mk = (w, h, fn) => {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    fn(cv.getContext("2d"), w, h);
    return cv;
  };
  const bg = mk(2, 2, (g) => { g.fillStyle = `rgb(${C.bg.join(",")})`; g.fillRect(0, 0, 2, 2); });
  const fogCol = C.fog.join(","), aMax = C.alpha;
  const stops = (gr) => {
    gr.addColorStop(0, `rgba(${fogCol},0)`);
    gr.addColorStop(0.25, `rgba(${fogCol},${(aMax * 0.12).toFixed(3)})`);
    gr.addColorStop(0.55, `rgba(${fogCol},${(aMax * 0.48).toFixed(3)})`);
    gr.addColorStop(0.82, `rgba(${fogCol},${(aMax * 0.84).toFixed(3)})`);
    gr.addColorStop(1, `rgba(${fogCol},${aMax.toFixed(3)})`);
  };
  const hStrip = (dir) => mk(128, 2, (g, w) => {
    const gr = g.createLinearGradient(dir > 0 ? 0 : w, 0, dir > 0 ? w : 0, 0);
    stops(gr); g.fillStyle = gr; g.fillRect(0, 0, w, 2);
  });
  const vStrip = (dir) => mk(2, 128, (g, _, h) => {
    const gr = g.createLinearGradient(0, dir > 0 ? 0 : h, 0, dir > 0 ? h : 0);
    stops(gr); g.fillStyle = gr; g.fillRect(0, 0, 2, h);
  });
  const solidFog = mk(2, 2, (g) => { g.fillStyle = `rgba(${fogCol},${aMax.toFixed(3)})`; g.fillRect(0, 0, 2, 2); });
  fx = { C, bg, fog: solidFog, left: hStrip(-1), right: hStrip(1), top: vStrip(-1), bottom: vStrip(1) };
  _edgeFxCache.set(biome, fx);
  return fx;
}
// fetch có hạn "không nhận byte nào": trả { r, keo } — keo() gọi lại mỗi khi nhận thêm byte để gia hạn, xong thì keo(true)
function layCoHan(url, cache) {
  const ctl = new AbortController(); let t = 0;
  const keo = (xong) => { clearTimeout(t); if (!xong) t = setTimeout(() => ctl.abort(), KHUNG_MS); };
  keo();
  return fetch(url, { signal: ctl.signal, ...(cache ? { cache } : {}) }).then((r) => ({ r, keo }), (e) => { keo(true); throw e; });
}
// anh 09/11 (người chơi mới báo "Không tải được ảnh bản đồ 140.jpg", kẹt ở màn đen): bản trước chỉ thử lại 1 lần sau 1 giây. Nay thử tới THU_LAI lần, cách 1, 2, 3, 4 giây — qua được
// mạng chớp hoặc máy chủ khởi động lại; lỗi kiểu khựng đã tốn KHUNG_MS mỗi lần nên quá THU_MS thì thôi, màn chờ không kéo dài. f(lần thử: 0, 1, …)
const THU_LAI = 5, THU_MS = 30000;
const thuLai = async (f) => {
  const t0 = performance.now();
  for (let i = 0; ; i++) {
    try { return await f(i); }
    catch (e) { if (i + 1 >= THU_LAI || performance.now() - t0 > THU_MS) throw e; await new Promise((r) => setTimeout(r, (i + 1) * 1000)); }
  }
};

export class GameMap {
  // onp(daTai, tong): tiến độ tải ảnh bản đồ theo byte (thanh tải màn chờ — src/game/loading.js)
  static async load(meta, key, base = "assets/web/map/", onp = null) {
    const m = meta.maps[key];
    if (!m) throw new Error(`Không có bản đồ ${key}`);
    if (m.tiles) {
      const map = new GameMap(key, m, m.jmo ? meta.jmo[m.jmo] : null, null, meta, base);
      if (m.objects) {
        const j = await thuLai(async () => { const { r, keo } = await layCoHan(base + m.objects); try { if (!r.ok) throw new Error("Không tải được lớp vật " + m.objects); return await r.json(); } finally { keo(true); } });
        map.setObjects(j, base + m.tiles.dir);
      }
      if (onp) onp(1); // ô ảnh: tải theo khung nhìn (warm)
      return map;
    }
    const img = new Image(), url = base + "z/" + m.img;
    // tải bằng fetch để đếm byte (máy chủ gửi Content-Length); trình duyệt không đọc được dòng byte thì gán thẳng như cũ. Cả tải lẫn đọc ảnh đều được thử lại; từ lần 2 đi thẳng máy chủ
    // (service worker không đụng file có "?", no-store bỏ qua đệm trình duyệt) và xóa bản đã cất — bản lưu trong máy hỏng thì lần sau không vấp lại. Thông báo ghi mã HTTP / "không đọc được" để biết lỗi ở đâu
    await thuLai(async (lan) => {
      if (lan === 1 && self.caches) caches.open("vl-tn-20").then((c) => c.delete(new URL(url, location.href).pathname)).catch(() => {}); // KHO của src/sw.js
      const u = lan ? `${url}?l=${Date.now()}` : url;
      const blob = onp ? await layCoHan(u, lan ? "no-store" : "").then(async ({ r, keo }) => {
        try {
          if (!r.ok) throw new Error(`Không tải được ảnh bản đồ ${m.img} (mã ${r.status})`);
          const tot = +r.headers.get("content-length") || 0;
          if (!r.body || !tot) return await r.blob();
          const rd = r.body.getReader(), parts = []; let got = 0;
          for (;;) { const { done, value } = await rd.read(); if (done) break; keo(); parts.push(value); got += value.length; onp(got, tot); }
          return new Blob(parts, { type: r.headers.get("content-type") || "image/jpeg" });
        } finally { keo(true); }
      }) : null;
      const src = blob ? URL.createObjectURL(blob) : u;
      try {
        await new Promise((ok, bad) => { img.onload = ok; img.onerror = () => bad(new Error(`Không đọc được ảnh bản đồ ${m.img}`)); img.src = src; });
        // giải mã trước để khung đầu không giật; decode() có lúc không bao giờ trả về (gặp khi nạp trang) -> chờ tối đa 2 giây
        await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 2000))]);
      } finally { if (blob) URL.revokeObjectURL(src); } // ảnh đã nạp xong, giữ trong thẻ img
    });
    return new GameMap(key, m, m.jmo ? meta.jmo[m.jmo] : null, img, meta);
  }

  // bản đồ ô ảnh: tải sẵn các ô + hình vật trong khung nhìn (cam, vw × vh) — màn chờ đợi xong mới mở, vào là thấy nền ngay, không đen.
  // Trả [promise, …] (lỗi tải cũng coi là xong)
  warm(cam, vw, vh) {
    if (!this.tiles) return [];
    const T = this.tiles, S = T.size, out = [];
    const wait = (im) => (im.complete ? Promise.resolve() : new Promise((r) => { im.addEventListener("load", r, { once: true }); im.addEventListener("error", r, { once: true }); setTimeout(r, O_MS); }));
    for (let ty = Math.floor(cam.y / S); ty <= Math.floor((cam.y + vh) / S); ty++) for (let tx = Math.floor(cam.x / S); tx <= Math.floor((cam.x + vw) / S); tx++) {
      if (tx < 0 || ty < 0 || tx >= T.nx || ty >= T.ny) continue;
      const k = tx + "_" + ty; let im = T.cache.get(k);
      if (!im) { im = new Image(); im.src = T.base + T.dir + k + (T.ext || ".jpg"); T.cache.set(k, im); }
      out.push(wait(im));
    }
    for (const o of this.objectsIn(cam, vw, vh)) { const I = this.oImgs[o.i]; if (!I.im) { I.im = new Image(); I.im.src = I.src; } out.push(wait(I.im)); }
    return out;
  }

  constructor(key, m, j, img, meta, base = "assets/web/map/") {
    this.key = key;
    this.info = m;
    this.img = img;
    this.base = base;
    this.tiles = m.tiles ? { ...m.tiles, base, cache: new Map() } : null;
    this.w = m.w;
    this.h = m.h;
    this.biome = "rung";
    if (!j) { // không có vật cản: đi tự do trong khung ảnh (chừa mép)
      this.grid = null;
      return;
    }
    this.gw = j.gw; this.gh = j.gh; this.cw = j.cw; this.ch = j.ch;
    // khu an toàn của thôn / thành (anh 02/11 — trap đổi trạng thái chiến đấu ở cổng của client): bit ô cùng lưới vật cản; cổng { ten, trong, ngoai }
    this.anBits = j.an ? Uint8Array.from(atob(j.an), (c) => c.charCodeAt(0)) : null;
    this.cong = j.cong || [];
    // ô vật cản nhảy qua được (khinh công — client Obstacle_Jump / JumpFly, cong-cu/dung-khinh-cong.mjs): chỉ bản đồ dựng nguyên từ client có
    this.nhayBits = j.nhay ? Uint8Array.from(atob(j.nhay), (c) => c.charCodeAt(0)) : null;
    const b = Uint8Array.from(atob(j.obs), (c) => c.charCodeAt(0));
    const n = j.gw * j.gh, free = new Uint8Array(n);
    for (let i = 0; i < n; i++) free[i] = (b[i >> 3] >> (i & 7)) & 1 ? 0 : 1;
    // thành phần liên thông (8 hướng, chéo khi 2 ô kề cạnh trống) — viết trực tiếp không cấp mảng tạm mỗi ô (Biện Kinh ~1,9 triệu ô)
    const comp = new Int32Array(n).fill(-1), sizes = [];
    const q = new Int32Array(n), W = j.gw, H = j.gh;
    for (let s = 0; s < n; s++) {
      if (!free[s] || comp[s] >= 0) continue;
      const c = sizes.length; let head = 0, tail = 0; q[tail++] = s; comp[s] = c;
      while (head < tail) {
        const i = q[head++], x = i % W, y = (i / W) | 0;
        const l = x > 0 && free[i - 1], r = x + 1 < W && free[i + 1], u = y > 0 && free[i - W], d = y + 1 < H && free[i + W];
        if (l && comp[i - 1] < 0) { comp[i - 1] = c; q[tail++] = i - 1; }
        if (r && comp[i + 1] < 0) { comp[i + 1] = c; q[tail++] = i + 1; }
        if (u && comp[i - W] < 0) { comp[i - W] = c; q[tail++] = i - W; }
        if (d && comp[i + W] < 0) { comp[i + W] = c; q[tail++] = i + W; }
        if (l && u && free[i - W - 1] && comp[i - W - 1] < 0) { comp[i - W - 1] = c; q[tail++] = i - W - 1; }
        if (r && u && free[i - W + 1] && comp[i - W + 1] < 0) { comp[i - W + 1] = c; q[tail++] = i - W + 1; }
        if (l && d && free[i + W - 1] && comp[i + W - 1] < 0) { comp[i + W - 1] = c; q[tail++] = i + W - 1; }
        if (r && d && free[i + W + 1] && comp[i + W + 1] < 0) { comp[i + W + 1] = c; q[tail++] = i + W + 1; }
      }
      sizes.push(tail);
    }
    // giữ vùng lớn nhất; bản đồ cần nhiều vùng tách rời (Phong Lăng Độ 2 bờ sông; thuyền: điểm sinh Thủy tặc nằm ở vùng nhỏ hơn — anh 27/10)
    // khai m.giu = [[x, y]…] (cong-cu/dung-phong-lang-do.mjs): giữ mọi vùng chứa các điểm đó (điểm trên ô chặn: ô trống gần nhất trong 12 ô)
    let giu = new Set([sizes.indexOf(Math.max(...sizes))]);
    if (m.giu && m.giu.length) {
      const k = new Set();
      for (const [x, y] of m.giu) {
        const cx = Math.floor(x / this.cw), cy = Math.floor(y / this.ch); let c = -1, bd = Infinity;
        for (let dy = -24; dy <= 24; dy++) for (let dx = -12; dx <= 12; dx++) {
          const X = cx + dx, Y = cy + dy, d = Math.hypot(dx * this.cw, dy * this.ch * 2);
          if (X >= 0 && Y >= 0 && X < j.gw && Y < j.gh && free[Y * j.gw + X] && d < bd) { bd = d; c = comp[Y * j.gw + X]; }
        }
        if (c >= 0) k.add(c);
      }
      if (k.size) giu = k;
    }
    this.grid = new Uint8Array(n);
    for (let i = 0; i < n; i++) this.grid[i] = free[i] && giu.has(comp[i]) ? 1 : 0;
    this.comp = comp;
    this.cells = [];
    for (let i = 0; i < n; i++) if (this.grid[i]) this.cells.push(i);
  }

  // ô kề đi được của ô i (8 hướng; chéo khi 2 ô kề cạnh cũng đi được)
  _nb(i, g = this.grid) {
    const W = this.gw, H = this.gh, x = i % W, y = (i / W) | 0, out = [];
    const ok = (X, Y) => X >= 0 && Y >= 0 && X < W && Y < H && g[Y * W + X];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const X = x + dx, Y = y + dy;
      if (!ok(X, Y)) continue;
      if (dx && dy && !(ok(x + dx, y) && ok(x, y + dy))) continue;
      out.push(Y * W + X);
    }
    return out;
  }

  setZone(zone) {
    this.zone = zone || null;
    this.biome = classifyBiome(zone);
  }

  // lớp che: J = objects.json { imgs: [[file, w, h]], objs: [[ảnh, x, y, ax, ay(, bx, by)]] }; chia ô OB px theo góc trên-trái
  setObjects(J, dir) {
    this.oImgs = J.imgs.map(([file, w, h]) => ({ src: dir + file, w, h, im: null }));
    this.objs = J.objs.map(([i, x, y, ax, ay, bx, by]) => {
      const line = bx != null;
      return { i, x, y, w: J.imgs[i][1], h: J.imgs[i][2], ax, ay, bx, by, line, key: line ? (ay + by) / 2 : ay };
    });
    this.oCell = {};
    for (const o of this.objs) { const k = Math.floor(o.x / OB) + "_" + Math.floor(o.y / OB); (this.oCell[k] = this.oCell[k] || []).push(o); }
  }
  // vật chạm khung nhìn, xếp theo chân vật (vật lớn nhất ~ 530 px < OB: tìm thêm 1 ô về trái / lên trên)
  objectsIn(cam, vw, vh) {
    if (!this.objs) return [];
    const rx = Math.round(cam.x), ry = Math.round(cam.y), key = `${rx}|${ry}|${vw}|${vh}`;
    if (this._objKey === key) return this._objCache;
    const out = [], x0 = Math.floor(cam.x / OB) - 1, y0 = Math.floor(cam.y / OB) - 1, x1 = Math.floor((cam.x + vw) / OB), y1 = Math.floor((cam.y + vh) / OB);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) for (const o of this.oCell[cx + "_" + cy] || [])
      if (o.x < cam.x + vw && o.x + o.w > cam.x && o.y < cam.y + vh && o.y + o.h > cam.y) out.push(o);
    this._objKey = key;
    return (this._objCache = out.sort((a, b) => a.key - b.key));
  }
  // e (người / quái, chân tại e.x, e.y) đứng sau vật o -> vẽ e trước, vật che lên. Vật điểm: so với điểm chân; vật đoạn thẳng (tường,
  // hàng rào, đá): so với điểm trên đoạn chân ở cùng x (ngoài 2 đầu đoạn thì lấy đầu gần nhất) — như cách xếp của client
  behind(e, o) {
    if (e.truoc) return false; // NPC đứng sát mép nhà / tường (mapnpcs truoc: 1 — Kim Câu Thánh Hội Quán): luôn vẽ trước vật che để thấy đủ hình
    if (!o.line) return e.y < o.ay;
    const dx = o.bx - o.ax, t = dx ? Math.max(0, Math.min(1, (e.x - o.ax) / dx)) : 0.5;
    return e.y < o.ay + (o.by - o.ay) * t;
  }
  drawObj(ctx, o) {
    const I = this.oImgs[o.i];
    if (!I.im) { I.im = new Image(); I.im.src = I.src; }
    if (I.im.complete && I.im.naturalWidth) ctx.drawImage(I.im, o.x, o.y);
  }
  // Quét pixel 1 lần duy nhất mỗi sprite vật bản đồ khi ảnh tải xong để nhận diện đèn/đuốc/lồng đèn và đỉnh ống khói nhà
  objMeta(o) {
    const I = this.oImgs && this.oImgs[o.i];
    if (!I || !I.im || !I.im.complete || !I.im.naturalWidth) return null;
    if (I._meta !== undefined) return I._meta;
    const w = I.im.naturalWidth, h = I.im.naturalHeight;
    if (!w || !h) return (I._meta = { lights: [], chimneys: [] });
    let cv = this._scanCv;
    if (!cv) cv = this._scanCv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const g = cv.getContext("2d", { willReadFrequently: true });
    g.clearRect(0, 0, w, h);
    g.drawImage(I.im, 0, 0);
    let data;
    try { data = g.getImageData(0, 0, w, h).data; } catch { return (I._meta = { lights: [], chimneys: [] }); }

    // 1. Tìm cụm điểm sáng đèn / đuốc / lồng đèn / tinh thể phát sáng (gom theo ô 28px)
    const buckets = new Map();
    const step = w * h > 40000 ? 2 : 1;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const idx = (y * w + x) * 4;
        const a = data[idx + 3];
        if (a < 130) continue;
        const r = data[idx], gr = data[idx + 1], b = data[idx + 2];
        const isFlame = r >= 200 && gr >= 105 && b <= 115 && (r - b) >= 90;
        const isRedLantern = r >= 205 && gr >= 40 && gr <= 140 && b <= 75 && (r - b) >= 130;
        const isCrystal = b >= 205 && gr >= 165 && r <= 125 && (b - r) >= 85;
        if (!isFlame && !isRedLantern && !isCrystal) continue;
        const bk = `${Math.floor(x / 28)},${Math.floor(y / 28)}`;
        let c = buckets.get(bk);
        if (!c) { c = { sx: 0, sy: 0, sr: 0, sg: 0, sb: 0, n: 0 }; buckets.set(bk, c); }
        c.sx += x; c.sy += y; c.sr += r; c.sg += gr; c.sb += b; c.n++;
      }
    }
    const minPx = step === 2 ? 4 : 9;
    const lights = [];
    for (const c of buckets.values()) {
      if (c.n < minPx) continue;
      // Bỏ qua mái ngói/tường lớn có quá nhiều pixel đỏ-cam (đèn/đuốc thật là cụm gọn)
      if (c.n > (step === 2 ? 95 : 260)) continue;
      const lr = Math.min(255, Math.round((c.sr / c.n) * 1.08));
      const lg = Math.min(255, Math.round((c.sg / c.n) * 1.08));
      const lb = Math.min(255, Math.round((c.sb / c.n) * 1.08));
      lights.push({
        dx: Math.round(c.sx / c.n),
        dy: Math.round(c.sy / c.n),
        r: Math.min(160, 96 + Math.round(Math.sqrt(c.n) * 4)),
        col: [lr, lg, lb],
      });
    }

    // 2. Tìm đỉnh ống khói trên các sprite nhà lớn (w >= 120, h >= 100): phần nhô hẹp (6..26px) ở 35% đỉnh trên, hai bên trong suốt
    const chimneys = [];
    if (w >= 120 && h >= 100) {
      const yLim = Math.floor(h * 0.36);
      const foundX = [];
      for (let y = 3; y < yLim; y += 3) {
        let runStart = -1;
        for (let x = 2; x < w - 2; x++) {
          const a = data[(y * w + x) * 4 + 3];
          if (a >= 160) {
            if (runStart < 0) runStart = x;
          } else if (runStart >= 0) {
            const rw = x - runStart;
            if (rw >= 6 && rw <= 26) {
              const cx = Math.floor((runStart + x) / 2);
              // Kiểm tra phía trên (y - 3) trống và phía dưới (y + 8) đặc (đúng dạng miệng ống khói đứng)
              const aUp = data[(Math.max(0, y - 3) * w + cx) * 4 + 3];
              const aDn = data[(Math.min(h - 1, y + 8) * w + cx) * 4 + 3];
              const r = data[(y * w + cx) * 4], gr = data[(y * w + cx) * 4 + 1], b = data[(y * w + cx) * 4 + 2];
              const isLeaf = gr > r + 14 && gr > b + 10; // loại bỏ ngọn cây xanh
              if (aUp < 40 && aDn >= 160 && !isLeaf && !foundX.some((px) => Math.abs(px - cx) < 38)) {
                foundX.push(cx);
                chimneys.push({ dx: cx, dy: y + 2 });
                if (chimneys.length >= 2) break;
              }
            }
            runStart = -1;
          }
        }
        if (chimneys.length >= 2) break;
      }
    }

    return (I._meta = { lights, chimneys });
  }

  // Quét đèn / đuốc / chậu lửa / tinh thể nướng sẵn trong nền bản đồ (tiles hoặc ảnh đơn — cực quan trọng cho hang động không có objects.json)
  _scanImgLights(im, scaleX = 1, scaleY = 1, isCave = false) {
    const w = im.naturalWidth, h = im.naturalHeight;
    if (!w || !h) return [];
    let cv = this._scanCv;
    if (!cv) cv = this._scanCv = document.createElement("canvas");
    // Giữ độ phân giải đủ cao (tối đa 1024px) để ngọn đuốc nhỏ 10–16px trong hang không bị thu nhỏ mất dấu
    const ds = Math.max(1, Math.ceil(Math.max(w, h) / 1024));
    const sw = Math.max(1, Math.floor(w / ds)), sh = Math.max(1, Math.floor(h / ds));
    cv.width = sw; cv.height = sh;
    const g = cv.getContext("2d", { willReadFrequently: true });
    g.clearRect(0, 0, sw, sh);
    g.drawImage(im, 0, 0, sw, sh);
    let data;
    try { data = g.getImageData(0, 0, sw, sh).data; } catch { return []; }

    const buckets = new Map();
    const cell = Math.max(12, Math.round(40 / ds));
    const step = 2;
    for (let y = 0; y < sh; y += step) {
      for (let x = 0; x < sw; x += step) {
        const idx = (y * sw + x) * 4;
        const r = data[idx], gr = data[idx + 1], b = data[idx + 2];
        const isFlame = r >= (isCave ? 175 : 210) && gr >= (isCave ? 85 : 115) && b <= (isCave ? 105 : 105) && (r - b) >= (isCave ? 75 : 105);
        const isRedLantern = r >= 195 && gr >= 30 && gr <= 125 && b <= 68 && (r - b) >= 130;
        const isCrystal = isCave && b >= 180 && gr >= 150 && r <= 120 && (b - r) >= 70;
        if (!isFlame && !isRedLantern && !isCrystal) continue;
        const bk = `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
        let c = buckets.get(bk);
        if (!c) { c = { sx: 0, sy: 0, sr: 0, sg: 0, sb: 0, n: 0 }; buckets.set(bk, c); }
        c.sx += x; c.sy += y; c.sr += r; c.sg += gr; c.sb += b; c.n++;
      }
    }
    const out = [];
    for (const c of buckets.values()) {
      // Lọc đúng cụm lửa đuốc/đèn gọn (tránh nền cát/đất rộng)
      if (c.n < 2 || c.n > 90) continue;
      let lr = c.sr / c.n, lg = c.sg / c.n, lb = c.sb / c.n;
      const mn = Math.min(lr, lg, lb);
      lr = Math.max(0, lr - mn * 0.35); lg = Math.max(0, lg - mn * 0.35); lb = Math.max(0, lb - mn * 0.35);
      const mx = Math.max(lr, lg, lb, 1), sc = 255 / mx;
      out.push({
        dx: Math.round((c.sx / c.n) * ds * scaleX),
        dy: Math.round((c.sy / c.n) * ds * scaleY),
        r: Math.min(200, 130 + Math.round(Math.sqrt(c.n) * 9)),
        col: [Math.min(255, Math.round(lr * sc)), Math.min(255, Math.round(lg * sc)), Math.min(255, Math.round(lb * sc))],
      });
    }
    return out;
  }

  bgLightsIn(cam, vw, vh, isCave = false) {
    const out = [];
    if (!this.tiles) {
      if (!this.img || !this.img.complete || !this.img.naturalWidth) return out;
      if (this._imgLights === undefined) {
        const sx = this.w / this.img.naturalWidth, sy = this.h / this.img.naturalHeight;
        this._imgLights = this._scanImgLights(this.img, sx, sy, isCave);
      }
      for (let i = 0; i < this._imgLights.length; i++) {
        const L = this._imgLights[i];
        if (L.dx >= cam.x - 180 && L.dx <= cam.x + vw + 180 && L.dy >= cam.y - 180 && L.dy <= cam.y + vh + 180) {
          out.push(L);
        }
      }
      return out;
    }
    const T = this.tiles, S = T.size, C = T.cache;
    const tx0 = Math.max(0, Math.floor(cam.x / S)), ty0 = Math.max(0, Math.floor(cam.y / S));
    const tx1 = Math.min(T.nx - 1, Math.floor((cam.x + vw) / S)), ty1 = Math.min(T.ny - 1, Math.floor((cam.y + vh) / S));
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const im = C.get(tx + "_" + ty);
        if (!im || !im.complete || !im.naturalWidth) continue;
        if (im._bgLights === undefined) im._bgLights = this._scanImgLights(im, 1, 1, isCave);
        const ox = tx * S, oy = ty * S;
        for (let i = 0; i < im._bgLights.length; i++) {
          const L = im._bgLights[i];
          out.push({ dx: ox + L.dx, dy: oy + L.dy, r: L.r, col: L.col });
        }
      }
    }
    return out;
  }

  // Quét viền đen thuần (#000) nướng sẵn trong các ô ảnh rìa ngoài bản đồ tiles (chạy đúng 1 lần khi ô tải xong)
  _scanTileBox(im) {
    if (im._tbox !== undefined) return im._tbox;
    const tw = im.naturalWidth || 0, th = im.naturalHeight || 0;
    const def = { x0: 0, y0: 0, x1: tw, y1: th, empty: false };
    if (!tw || !th || typeof document === "undefined") return (im._tbox = def);
    try {
      const N = 48;
      let cv = this._tileScanCv;
      if (!cv) { cv = this._tileScanCv = document.createElement("canvas"); cv.width = N; cv.height = N; }
      const g = cv.getContext("2d", { willReadFrequently: true });
      g.clearRect(0, 0, N, N);
      g.drawImage(im, 0, 0, N, N);
      const data = g.getImageData(0, 0, N, N).data;
      const sx = tw / N, sy = th / N;
      const colOk = (x) => {
        let hits = 0;
        for (let y = 0; y < N; y += 3) {
          const i = (y * N + x) * 4;
          if (data[i] + data[i + 1] + data[i + 2] > 14) { if (++hits >= 5) return true; }
        }
        return false;
      };
      const rowOk = (y) => {
        let hits = 0;
        for (let x = 0; x < N; x += 3) {
          const i = (y * N + x) * 4;
          if (data[i] + data[i + 1] + data[i + 2] > 14) { if (++hits >= 5) return true; }
        }
        return false;
      };
      let c0 = 0; while (c0 < N && !colOk(c0)) c0++;
      if (c0 >= N) return (im._tbox = { x0: tw, y0: th, x1: 0, y1: 0, empty: true });
      let c1 = N - 1; while (c1 > c0 && !colOk(c1)) c1--;
      let r0 = 0; while (r0 < N && !rowOk(r0)) r0++;
      let r1 = N - 1; while (r1 > r0 && !rowOk(r1)) r1--;
      const x0 = c0 >= 2 ? Math.min(tw - 16, Math.round(c0 * sx) + 4) : 0;
      const x1 = c1 <= N - 3 ? Math.max(x0 + 16, Math.round((c1 + 1) * sx) - 4) : tw;
      const y0 = r0 >= 2 ? Math.min(th - 16, Math.round(r0 * sy) + 4) : 0;
      const y1 = r1 <= N - 3 ? Math.max(y0 + 16, Math.round((r1 + 1) * sy) - 4) : th;
      return (im._tbox = { x0, y0, x1, y1, empty: false });
    } catch {
      return (im._tbox = def);
    }
  }

  // Nền trong khung nhìn + Ngoại biên 3 lớp theo biome (Phương án A nâng cấp):
  // Mọi nét vẽ dùng ctx.drawImage(...) để giữ đúng thứ tự lớp WebGL2 nằm DƯỚI toàn bộ nhân vật / quái / hiệu ứng.
  drawBg(ctx, cam, vw, vh) {
    let bx0 = 0, by0 = 0, bx1 = this.w, by1 = this.h;
    const biome = this.biome || "rung";
    const C0 = BIOME_CFG[biome] || BIOME_CFG.rung;

    if (!this.tiles) {
      const outX0 = cam.x < bx0, outX1 = cam.x + vw > bx1, outY0 = cam.y < by0, outY1 = cam.y + vh > by1;
      const fx = (outX0 || outX1 || outY0 || outY1) ? _getBiomeFx(biome) : null;
      if (fx) ctx.drawImage(fx.bg, 0, 0, vw, vh);
      const im = this.img;
      if (im && im.complete && im.naturalWidth) {
        const iw = im.naturalWidth, ih = im.naturalHeight;
        const rx = iw / this.w, ry = ih / this.h;
        if (fx && C0.mirror) this._drawJpgOuterMirror(ctx, im, iw, ih, rx, ry, cam, vw, vh);
        const cx0 = Math.max(0, cam.x), cy0 = Math.max(0, cam.y);
        const cx1 = Math.min(this.w, cam.x + vw), cy1 = Math.min(this.h, cam.y + vh);
        const sw = cx1 - cx0, sh = cy1 - cy0;
        if (sw > 0 && sh > 0) {
          ctx.drawImage(im, cx0 * rx, cy0 * ry, sw * rx, sh * ry, cx0 - cam.x, cy0 - cam.y, sw, sh);
        }
      }
      if (fx) {
        if (C0.packs && C0.packs.length && C0.cell > 0) this._drawEdgeProps(ctx, cam, vw, vh, C0, bx0, by0, bx1, by1);
        this._drawEdgeFade(ctx, cam, vw, vh, fx, bx0, by0, bx1, by1);
      }
      return;
    }

    const T = this.tiles, S = T.size, tc = T.cache;
    const get = (tx, ty) => {
      if (tx < 0 || ty < 0 || tx >= T.nx || ty >= T.ny) return null;
      const k = tx + "_" + ty; let im = tc.get(k);
      if (im) tc.delete(k); else { im = new Image(); im.src = T.base + T.dir + k + (T.ext || ".jpg"); }
      tc.set(k, im);
      return im;
    };
    const vtx0 = Math.floor(cam.x / S), vty0 = Math.floor(cam.y / S);
    const vtx1 = Math.floor((cam.x + vw) / S), vty1 = Math.floor((cam.y + vh) / S);
    const tx0 = Math.max(0, vtx0), ty0 = Math.max(0, vty0);
    const tx1 = Math.min(T.nx - 1, vtx1), ty1 = Math.min(T.ny - 1, vty1);

    // Tải trước & đo khung ảnh thực của các ô thuộc vùng nhìn + vòng kề để biết phần rìa bị nướng viền đen (như Phong Lăng Độ / Ba Lăng / Biện Kinh)
    let x0Min = null, x1Max = null, y0Min = null, y1Max = null;
    let x0In = null, x1In = null, y0In = null, y1In = null;
    let sawX0 = false, sawX1 = false, sawY0 = false, sawY1 = false;
    for (let ty = Math.max(0, ty0 - 1); ty <= Math.min(T.ny - 1, ty1 + 1); ty++) {
      for (let tx = Math.max(0, tx0 - 1); tx <= Math.min(T.nx - 1, tx1 + 1); tx++) {
        const im = get(tx, ty);
        if (!im || !im.complete || !im.naturalWidth) continue;
        if (tx <= 1 || tx >= T.nx - 2 || ty <= 1 || ty >= T.ny - 2) {
          const tb = this._scanTileBox(im);
          if (tx === 0) sawX0 = true;
          if (tx === T.nx - 1) sawX1 = true;
          if (ty === 0) sawY0 = true;
          if (ty === T.ny - 1) sawY1 = true;
          if (!tb.empty) {
            if (tx === 0) x0Min = x0Min == null ? tb.x0 : Math.max(x0Min, tb.x0);
            else if (tx === 1) x0In = x0In == null ? S + tb.x0 : Math.max(x0In, S + tb.x0);
            if (tx === T.nx - 1) x1Max = x1Max == null ? tx * S + tb.x1 : Math.min(x1Max, tx * S + tb.x1);
            else if (tx === T.nx - 2) x1In = x1In == null ? tx * S + tb.x1 : Math.min(x1In, tx * S + tb.x1);
            if (ty === 0) y0Min = y0Min == null ? tb.y0 : Math.max(y0Min, tb.y0);
            else if (ty === 1) y0In = y0In == null ? S + tb.y0 : Math.max(y0In, S + tb.y0);
            if (ty === T.ny - 1) y1Max = y1Max == null ? ty * S + tb.y1 : Math.min(y1Max, ty * S + tb.y1);
            else if (ty === T.ny - 2) y1In = y1In == null ? ty * S + tb.y1 : Math.min(y1In, ty * S + tb.y1);
          }
        }
      }
    }
    const vx0 = x0Min != null ? x0Min : (sawX0 && x0In != null ? x0In : 0);
    const vx1 = x1Max != null ? x1Max : (sawX1 && x1In != null ? x1In : this.w);
    const vy0 = y0Min != null ? y0Min : (sawY0 && y0In != null ? y0In : 0);
    const vy1 = y1Max != null ? y1Max : (sawY1 && y1In != null ? y1In : this.h);
    if (vx0 > 0 && vx0 < this.w - 512) bx0 = vx0;
    if (vx1 < this.w && vx1 > bx0 + 512) bx1 = vx1;
    if (vy0 > 0 && vy0 < this.h - 512) by0 = vy0;
    if (vy1 < this.h && vy1 > by0 + 512) by1 = vy1;

    const outX0 = cam.x < bx0, outX1 = cam.x + vw > bx1, outY0 = cam.y < by0, outY1 = cam.y + vh > by1;
    const fx = (outX0 || outX1 || outY0 || outY1) ? _getBiomeFx(biome) : null;
    if (fx) ctx.drawImage(fx.bg, 0, 0, vw, vh);

    // Lớp 1A: Nối gương dải rìa ngoài [bx0..bx1, by0..by1] từ các ô thật đã nạp
    if (fx && C0.mirror) this._drawTiledOuterMirror(ctx, cam, vw, vh, T, get, bx0, by0, bx1, by1);

    // Lớp 1B: Vẽ phần ảnh thật bên trong [bx0..bx1, by0..by1] (cắt bỏ phần đen nướng ở rìa từng ô để không đè lên lớp gương)
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const im = get(tx, ty);
        if (!im || !im.complete || !im.naturalWidth) continue;
        const tb = (tx <= 1 || tx >= T.nx - 2 || ty <= 1 || ty >= T.ny - 2) ? this._scanTileBox(im) : { x0: 0, y0: 0, x1: im.naturalWidth, y1: im.naturalHeight, empty: false };
        if (tb.empty) continue;
        const wx0 = Math.max(bx0, tx * S + tb.x0), wy0 = Math.max(by0, ty * S + tb.y0);
        const wx1 = Math.min(bx1, tx * S + tb.x1), wy1 = Math.min(by1, ty * S + tb.y1);
        const sw = wx1 - wx0, sh = wy1 - wy0;
        if (sw <= 0 || sh <= 0) continue;
        ctx.drawImage(im, wx0 - tx * S, wy0 - ty * S, sw, sh, Math.round(wx0 - cam.x), Math.round(wy0 - cam.y), sw, sh);
      }
    }
    const keep = (tx1 - tx0 + 4) * (ty1 - ty0 + 4) + 12;
    while (tc.size > keep) tc.delete(tc.keys().next().value);

    if (!fx) return;
    if (C0.packs && C0.packs.length && C0.cell > 0) this._drawEdgeProps(ctx, cam, vw, vh, C0, bx0, by0, bx1, by1);
    this._drawEdgeFade(ctx, cam, vw, vh, fx, bx0, by0, bx1, by1);
  }

  _drawTiledOuterMirror(ctx, cam, vw, vh, T, get, bx0, by0, bx1, by1) {
    const B = 256, S = T.size;
    const xSegs = [], ySegs = [];
    const pushSegs = (segs, c0, c1, b0, b1) => {
      const span = b1 - b0, strip = Math.min(B, span);
      if (strip <= 4) return;
      if (c0 < b0) {
        const kMax = Math.ceil((b0 - c0) / strip) - 1;
        for (let k = kMax; k >= 0; k--) {
          segs.push({ dx: b0 - (k + 1) * strip, dw: strip, s0: b0, sw: strip, flip: (k & 1) === 0, out: true });
        }
      }
      const ix0 = Math.max(b0, c0), ix1 = Math.min(b1, c1);
      if (ix1 > ix0) segs.push({ dx: ix0, dw: ix1 - ix0, s0: ix0, sw: ix1 - ix0, flip: false, out: false });
      if (c1 > b1) {
        const kMax = Math.ceil((c1 - b1) / strip) - 1;
        for (let k = 0; k <= kMax; k++) {
          segs.push({ dx: b1 + k * strip, dw: strip, s0: b1 - strip, sw: strip, flip: (k & 1) === 0, out: true });
        }
      }
    };
    pushSegs(xSegs, cam.x, cam.x + vw, bx0, bx1);
    pushSegs(ySegs, cam.y, cam.y + vh, by0, by1);
    for (let yi = 0; yi < ySegs.length; yi++) {
      const ys = ySegs[yi];
      for (let xi = 0; xi < xSegs.length; xi++) {
        const xs = xSegs[xi];
        if (!xs.out && !ys.out) continue;
        const dx = Math.round(xs.dx - cam.x), dy = Math.round(ys.dx - cam.y);
        const dw = Math.round(xs.dw), dh = Math.round(ys.dw);
        const sx0 = xs.s0, sx1 = xs.s0 + xs.sw, sy0 = ys.s0, sy1 = ys.s0 + ys.sw;
        const tsx0 = Math.max(0, Math.floor(sx0 / S)), tsx1 = Math.min(T.nx - 1, Math.floor((sx1 - 0.01) / S));
        const tsy0 = Math.max(0, Math.floor(sy0 / S)), tsy1 = Math.min(T.ny - 1, Math.floor((sy1 - 0.01) / S));
        ctx.save();
        ctx.translate(dx + (xs.flip ? dw : 0), dy + (ys.flip ? dh : 0));
        ctx.scale(xs.flip ? -1 : 1, ys.flip ? -1 : 1);
        for (let ty = tsy0; ty <= tsy1; ty++) {
          for (let tx = tsx0; tx <= tsx1; tx++) {
            const im = get(tx, ty);
            if (!im || !im.complete || !im.naturalWidth) continue;
            const px0 = Math.max(sx0, tx * S), py0 = Math.max(sy0, ty * S);
            const px1 = Math.min(sx1, tx * S + im.naturalWidth), py1 = Math.min(sy1, ty * S + im.naturalHeight);
            const pw = px1 - px0, ph = py1 - py0;
            if (pw <= 0 || ph <= 0) continue;
            ctx.drawImage(im, px0 - tx * S, py0 - ty * S, pw, ph, px0 - sx0, py0 - sy0, pw, ph);
          }
        }
        ctx.restore();
      }
    }
  }

  _drawJpgOuterMirror(ctx, im, iw, ih, rx, ry, cam, vw, vh) {
    const B = 256;
    const xSegs = [], ySegs = [];
    const pushSegs = (segs, c0, c1, max) => {
      const strip = Math.min(B, max);
      if (strip <= 2) return;
      if (c0 < 0) {
        const kMax = Math.ceil(-c0 / strip) - 1;
        for (let k = kMax; k >= 0; k--) {
          const x0 = -(k + 1) * strip;
          segs.push({ dx: x0, dw: strip, s0: 0, sw: strip, flip: (k & 1) === 0, out: true });
        }
      }
      const ix0 = Math.max(0, c0), ix1 = Math.min(max, c1);
      if (ix1 > ix0) segs.push({ dx: ix0, dw: ix1 - ix0, s0: ix0, sw: ix1 - ix0, flip: false, out: false });
      if (c1 > max) {
        const kMax = Math.ceil((c1 - max) / strip) - 1;
        for (let k = 0; k <= kMax; k++) {
          const x0 = max + k * strip;
          segs.push({ dx: x0, dw: strip, s0: max - strip, sw: strip, flip: (k & 1) === 0, out: true });
        }
      }
    };
    pushSegs(xSegs, cam.x, cam.x + vw, this.w);
    pushSegs(ySegs, cam.y, cam.y + vh, this.h);
    for (let yi = 0; yi < ySegs.length; yi++) {
      const ys = ySegs[yi];
      for (let xi = 0; xi < xSegs.length; xi++) {
        const xs = xSegs[xi];
        if (!xs.out && !ys.out) continue; // vùng trong bản đồ chính sẽ vẽ ngay sau
        const dx = Math.round(xs.dx - cam.x), dy = Math.round(ys.dx - cam.y);
        const dw = Math.round(xs.dw), dh = Math.round(ys.dw);
        const sx = Math.max(0, Math.min(iw - 1, xs.s0 * rx)), sy = Math.max(0, Math.min(ih - 1, ys.s0 * ry));
        const sw = Math.max(1, Math.min(iw - sx, xs.sw * rx)), sh = Math.max(1, Math.min(ih - sy, ys.sw * ry));
        ctx.save();
        ctx.translate(dx + (xs.flip ? dw : 0), dy + (ys.flip ? dh : 0));
        ctx.scale(xs.flip ? -1 : 1, ys.flip ? -1 : 1);
        ctx.drawImage(im, sx, sy, sw, sh, 0, 0, dw, dh);
        ctx.restore();
      }
    }
  }

  _drawEdgeProps(ctx, cam, vw, vh, C, bx0 = 0, by0 = 0, bx1 = this.w, by1 = this.h) {
    const cell = C.cell, base = this.base || "assets/web/map/";
    const x0 = Math.floor((cam.x - 160) / cell), y0 = Math.floor((cam.y - 120) / cell);
    const x1 = Math.floor((cam.x + vw + 160) / cell), y1 = Math.floor((cam.y + vh + 280) / cell);
    const list = [];
    for (let gy = y0; gy <= y1; gy++) {
      for (let gx = x0; gx <= x1; gx++) {
        const h1 = _hash2(gx, gy);
        if (h1 < 0.22) continue;
        const wx = gx * cell + (_hash2(gx + 11, gy - 7) * 0.72 + 0.14) * cell;
        const wy = gy * cell + (_hash2(gx - 5, gy + 19) * 0.72 + 0.14) * cell;
        if (wx > bx0 - 12 && wx < bx1 + 12 && wy > by0 - 12 && wy < by1 + 12) continue;
        const dxOut = wx < bx0 ? bx0 - wx : wx > bx1 ? wx - bx1 : 0;
        const dyOut = wy < by0 ? by0 - wy : wy > by1 ? wy - by1 : 0;
        const dist = Math.hypot(dxOut, dyOut);
        if (dist > C.maxDist) continue;
        const pack = C.packs[Math.floor(_hash2(gx * 3 + 1, gy * 5 + 2) * C.packs.length)];
        const arr = EDGE_PROPS[pack];
        if (!arr || !arr.length) continue;
        const rel = arr[Math.floor(_hash2(gx * 7 - 3, gy * 11 + 4) * arr.length)];
        const rec = _getEdgeSprite(base, rel, C.tint);
        const img = _resolveEdgeSprite(rec, C.tint);
        if (!img) continue;
        const sc = 0.84 + _hash2(gx + 31, gy + 43) * 0.28;
        const flip = _hash2(gx - 17, gy + 29) > 0.5;
        const fade = Math.max(0.28, Math.min(1, 1.05 - (dist / C.maxDist) * 0.65));
        list.push({ wy, wx, img, sc, flip, fade });
      }
    }
    if (!list.length) return;
    list.sort((a, b) => a.wy - b.wy);
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const w = Math.round((p.img.width || p.img.naturalWidth) * p.sc);
      const h = Math.round((p.img.height || p.img.naturalHeight) * p.sc);
      const dx = Math.round(p.wx - cam.x - w / 2);
      const dy = Math.round(p.wy - cam.y - h + 14);
      ctx.save();
      ctx.globalAlpha = p.fade;
      if (p.flip) {
        ctx.translate(dx + w, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(p.img, 0, 0, w, h);
      } else {
        ctx.drawImage(p.img, dx, dy, w, h);
      }
      ctx.restore();
    }
  }

  _drawEdgeFade(ctx, cam, vw, vh, fx, bx0 = 0, by0 = 0, bx1 = this.w, by1 = this.h) {
    const C = fx.C, inF = C.innerFeather, outF = C.outerSpan, tot = inF + outF;
    const xL = Math.round(bx0 - cam.x), xR = Math.round(bx1 - cam.x);
    const yT = Math.round(by0 - cam.y), yB = Math.round(by1 - cam.y);
    // Dải mờ mép trái (từ xL + inF lan ra trái tới xL - outF) + phủ tiếp nếu vượt xa hơn outF
    if (xL > -inF) {
      const gX0 = xL - outF;
      ctx.drawImage(fx.left, gX0, 0, tot, vh);
      if (gX0 > 0) ctx.drawImage(fx.fog, 0, 0, gX0, vh);
    }
    // Dải mờ mép phải
    if (xR < vw + inF) {
      const gX0 = xR - inF;
      ctx.drawImage(fx.right, gX0, 0, tot, vh);
      const rem = vw - (gX0 + tot);
      if (rem > 0) ctx.drawImage(fx.fog, gX0 + tot, 0, rem, vh);
    }
    // Dải mờ mép trên
    if (yT > -inF) {
      const gY0 = yT - outF;
      ctx.drawImage(fx.top, 0, gY0, vw, tot);
      if (gY0 > 0) ctx.drawImage(fx.fog, 0, 0, vw, gY0);
    }
    // Dải mờ mép dưới
    if (yB < vh + inF) {
      const gY0 = yB - inF;
      ctx.drawImage(fx.bottom, 0, gY0, vw, tot);
      const rem = vh - (gY0 + tot);
      if (rem > 0) ctx.drawImage(fx.fog, 0, gY0 + tot, vw, rem);
    }
  }

  cellOf(x, y) {
    const cx = Math.floor(x / this.cw), cy = Math.floor(y / this.ch);
    return cx < 0 || cy < 0 || cx >= this.gw || cy >= this.gh ? -1 : cy * this.gw + cx;
  }
  // (x, y) trong khu an toàn của thôn / thành; bản đồ không khai khu an toàn: false (cả bản đồ đánh được như cũ)
  an(x, y) { if (!this.anBits) return false; const i = this.cellOf(x, y); return i >= 0 && ((this.anBits[i >> 3] >> (i & 7)) & 1) === 1; }
  // số vùng đi được của điểm (x, y) — 2 điểm khác số = không đi bộ tới nhau được (vd 2 bờ Phong Lăng Độ); -1 nếu ô chặn / ngoài bản đồ
  vung(x, y) { const i = this.grid ? this.cellOf(x, y) : -1; return i >= 0 && this.grid[i] ? this.comp[i] : -1; }
  center(i) { return [((i % this.gw) + 0.5) * this.cw, (((i / this.gw) | 0) + 0.5) * this.ch]; }

  walkable(x, y) {
    if (!this.grid) return x >= 20 && y >= 20 && x <= this.w - 20 && y <= this.h - 20;
    const i = this.cellOf(x, y);
    return i >= 0 && this.grid[i] === 1;
  }

  // khinh công bay qua được điểm (x, y): ô đi được hoặc vật cản loại nhảy (engine KNpc::NewJump chỉ dừng ở vật cản thường / bay)
  nhayQua(x, y) {
    if (!this.grid) return this.walkable(x, y);
    const i = this.cellOf(x, y);
    return i >= 0 && (this.grid[i] === 1 || (!!this.nhayBits && ((this.nhayBits[i >> 3] >> (i & 7)) & 1) === 1));
  }

  // Đường thẳng a -> b có đi được không: duyệt ĐÚNG mọi ô đoạn thẳng đi qua (Amanatides–Woo); đi chéo qua đúng góc ô thì 2 ô kề
  // cũng phải đi được (cùng luật với tìm đường). Trước đây chỉ lấy mẫu từng nửa ô nên có đoạn cắt qua góc vật cản -> nhân vật
  // chạy tới góc thì bị chặn, bỏ đường, tìm lại đúng đường cũ -> đứng khựng (tools/verify/stuck-check.js bắt được ở 12 / 20 bãi).
  clear(ax, ay, bx, by) {
    if (!this.grid) return this.walkable(ax, ay) && this.walkable(bx, by);
    const W = this.gw, H = this.gh, g = this.grid, cw = this.cw, ch = this.ch;
    const ok = (x, y) => x >= 0 && y >= 0 && x < W && y < H && g[y * W + x] === 1;
    let x = Math.floor(ax / cw), y = Math.floor(ay / ch);
    const x1 = Math.floor(bx / cw), y1 = Math.floor(by / ch), dx = bx - ax, dy = by - ay, sx = Math.sign(dx), sy = Math.sign(dy);
    if (!ok(x, y) || !ok(x1, y1)) return false;
    const tdx = dx ? Math.abs(cw / dx) : Infinity, tdy = dy ? Math.abs(ch / dy) : Infinity;
    let tx = dx ? (sx > 0 ? (x + 1) * cw - ax : ax - x * cw) / Math.abs(dx) : Infinity;
    let ty = dy ? (sy > 0 ? (y + 1) * ch - ay : ay - y * ch) / Math.abs(dy) : Infinity;
    for (let guard = W + H + 4; (x !== x1 || y !== y1) && guard > 0; guard--) {
      if (Math.abs(tx - ty) < 1e-9) { // qua đúng góc ô
        if (!ok(x + sx, y) || !ok(x, y + sy)) return false;
        x += sx; y += sy; tx += tdx; ty += tdy;
      } else if (tx < ty) { x += sx; tx += tdx; } else { y += sy; ty += tdy; }
      if (!ok(x, y)) return false;
    }
    return true;
  }

  // Ô đi được gần (x, y) nhất (tìm loang tối đa r ô)
  nearestCell(x, y, r = 12) {
    let i = this.cellOf(x, y);
    if (i >= 0 && this.grid[i]) return i;
    const cx = Math.floor(x / this.cw), cy = Math.floor(y / this.ch);
    let best = -1, bd = Infinity;
    for (let dy = -r * 2; dy <= r * 2; dy++) for (let dx = -r; dx <= r; dx++) {
      const X = cx + dx, Y = cy + dy;
      if (X < 0 || Y < 0 || X >= this.gw || Y >= this.gh || !this.grid[Y * this.gw + X]) continue;
      const d = Math.hypot(dx * this.cw, dy * this.ch * 2);
      if (d < bd) { bd = d; best = Y * this.gw + X; }
    }
    return best;
  }

  // A* trên lưới (chi phí theo logic: ô vuông cw × 2ch), rồi rút gọn điểm bằng clear(). Trả về [[x,y], …] (không gồm điểm đầu)
  // hoặc null nếu không tới được. maxNodes giới hạn công sức cho quái. nang > 1: A* nặng heuristic (đường có thể dài hơn chút, mở ít nút hơn nhiều — bấm NPC
  // ở xa: World.clickNpc tìm lại khi lần thường hết ngân sách)
  path(ax, ay, bx, by, maxNodes = 20000, nang = 1) {
    if (!this.grid) return [[bx, by]];
    if (this.clear(ax, ay, bx, by)) return [[bx, by]];
    const s = this.nearestCell(ax, ay), t = this.nearestCell(bx, by);
    if (s < 0 || t < 0) return null;
    // khác vùng liền (đảo, hậu doanh Tống Kim chỉ nối bằng bẫy dịch chuyển…): không bao giờ tới được — trả null ngay, khỏi tìm hết ngân sách (dựng lưới giữ nguyên cả
    // vùng liền: comp đúng với _nb trên lưới). Soát 13/11: Trợ Thủ "Theo sau" người đang ở hậu doanh -> walkTo tìm lại 150000 nút mỗi bước
    if (this.comp && this.comp[s] !== this.comp[t]) return null;
    const W = this.gw, n = W * this.gh, CW = this.cw, CH = this.ch * 2;
    // mảng nháp dùng lại giữa các lần tìm (Tống Kim bãi thử anh 05/11: 40–80 bot tìm đường — bản trước mỗi lần cấp mới 3 mảng cỡ cả lưới, bản đồ
    // Ba Lăng ~3 MB / lần, Biện Kinh ~17 MB / lần -> dọn rác liên tục, giật). Ô chỉ có giá trị khi dấu = lượt hiện tại (gen): không phải xóa cả lưới
    const S = n <= A_GIU ? (this._aStar && this._aStar.n === n ? this._aStar : (this._aStar = { n, g: new Float32Array(n), from: new Int32Array(n), dau: new Uint32Array(n), gen: 0 }))
      : { n, g: new Float32Array(n), from: new Int32Array(n), dau: new Uint32Array(n), gen: 0 };
    if (++S.gen >= 0x7ffffff0) { S.dau.fill(0); S.gen = 1; }
    const gen = S.gen * 2, g = S.g, from = S.from, dau = S.dau; // dau[i] = gen: đã thấy (g / from đúng), gen + 1: đã đóng
    const gOf = (i) => ((dau[i] | 1) === (gen | 1) ? g[i] : Infinity);
    const tx = t % W, ty = (t / W) | 0;
    const hh = (i) => Math.hypot(((i % W) - tx) * CW, (((i / W) | 0) - ty) * CH);
    const heap = new Heap();
    dau[s] = gen; g[s] = 0; from[s] = -1; heap.push(s, nang * hh(s));
    let seen = 0;
    while (heap.size) {
      const i = heap.pop();
      if (i === t) break;
      if (dau[i] === gen + 1) continue;
      dau[i] = gen + 1;
      if (++seen > maxNodes) return null;
      const x = i % W, y = (i / W) | 0, gi = g[i];
      for (const k of this._nb(i)) {
        const c = gi + Math.hypot(((k % W) - x) * CW, (((k / W) | 0) - y) * CH);
        if (c < gOf(k)) { if (dau[k] !== gen + 1) dau[k] = gen; g[k] = c; from[k] = i; heap.push(k, c + nang * hh(k)); } // nút đã đóng giữ dấu đóng (như bản cũ: closed riêng)
      }
    }
    const thay = (i) => (dau[i] | 1) === (gen | 1);
    if (s !== t && (!thay(t) || from[t] < 0)) return null;
    const cells = [];
    for (let i = t; i !== s && i >= 0; i = thay(i) ? from[i] : -1) cells.push(i);
    cells.reverse();
    const pts = cells.map((i) => this.center(i));
    pts[pts.length - 1] = this.walkable(bx, by) ? [bx, by] : pts[pts.length - 1];
    // rút gọn: từ điểm hiện tại nhảy tới điểm xa nhất còn đi thẳng được
    const out = [];
    let cx = ax, cy = ay, k = 0;
    while (k < pts.length) {
      let j = pts.length - 1;
      while (j > k && !this.clear(cx, cy, pts[j][0], pts[j][1])) j--;
      out.push(pts[j]); [cx, cy] = pts[j]; k = j + 1;
    }
    return out;
  }

  // Điểm đi được ngẫu nhiên; avoid(x, y) trả true thì bỏ (vd quá gần người chơi / quái khác)
  randomSpot(rand, avoid, tries = 200) {
    for (let k = 0; k < tries; k++) {
      let x, y;
      if (this.grid) { [x, y] = this.center(this.cells[Math.floor(rand() * this.cells.length)]); }
      else { x = 150 + rand() * (this.w - 300); y = 150 + rand() * (this.h - 300); }
      if (!avoid || !avoid(x, y)) return [x, y];
    }
    return null;
  }
}

// Hàng đợi ưu tiên nhỏ nhất (đống nhị phân) cho A*
class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, pri) {
    const K = this.k, V = this.v; let i = K.length; K.push(key); V.push(pri);
    while (i > 0) { const p = (i - 1) >> 1; if (V[p] <= V[i]) break; [K[p], K[i]] = [K[i], K[p]]; [V[p], V[i]] = [V[i], V[p]]; i = p; }
  }
  pop() {
    const K = this.k, V = this.v, top = K[0], lk = K.pop(), lv = V.pop();
    if (K.length) {
      K[0] = lk; V[0] = lv; let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1; let m = i;
        if (l < K.length && V[l] < V[m]) m = l;
        if (r < K.length && V[r] < V[m]) m = r;
        if (m === i) break;
        [K[m], K[i]] = [K[i], K[m]]; [V[m], V[i]] = [V[i], V[m]]; i = m;
      }
    }
    return top;
  }
}
