// WebGL2 Multi-Texture Sprite Batcher cho JXOFFLINE (PC & Safari iOS/iPadOS)
// - Gom tới 4.096 sprite / 8 texture unit mỗi draw call GPU (giảm từ hàng trăm lệnh Canvas 2D xuống vài draw call).
// - Hỗ trợ đầy đủ alpha blending chuẩn + additive blending ("lighter" cho vòng sáng/chiêu thức).
// - Quản lý LRU WebGLTexture (tối đa 256 texture VRAM) chống tràn RAM GPU trên iPhone/iPad.
// - Tự động fallback sang Canvas 2D nếu thiết bị không hỗ trợ WebGL2 hoặc mất ngữ cảnh (webglcontextlost).

const MAX_QUADS = 4096;
const MAX_TEX_SLOTS = 8;
// PC đủ VRAM để giữ cả tile map + NPC/bóng + hàng trăm khung skill 15x; iPad 640 / iPhone 384 chống tràn RAM WebKit
const _ua = typeof navigator !== "undefined" ? (navigator.userAgent || "") : "";
const _plat = typeof navigator !== "undefined" ? (navigator.platform || "") : "";
const _tp = typeof navigator !== "undefined" ? (navigator.maxTouchPoints || 0) : 0;
const IS_IPAD = /iPad/i.test(_ua) || (_tp > 1 && /Mac/i.test(_plat || _ua));
const IS_PHONE = !IS_IPAD && (/iPhone|iPod|Android.+Mobile|Mobile/i.test(_ua) ||
  (typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches && typeof screen !== "undefined" && Math.min(screen.width, screen.height) < 600));
const MAX_VRAM_TEX = IS_PHONE ? 2048 : IS_IPAD ? 2048 : 4096; // 17/12: trần chính giờ là dung lượng (BYTE_MAX); trần số tấm cũ 384/640/1536 làm Tống Kim nạp / xóa ~1.500 tấm / giây
const FLOATS_PER_VERT = 6; // x, y, u, v, alpha, texIdx
// TRANG ẢNH (anh Khoai 17/12 — đo Tống Kim 60 bot: PC giữ > 1.500 tấm ảnh, iPhone nạp lại ~1.000 tấm / giây vì mỗi tệp SPR là 1 tấm riêng chứa
// đủ 8 hướng × mọi khung, mà mỗi lúc chỉ vẽ 1 khung): khung nhỏ cắt từ tấm lớn được chép vào vài TRANG 2048×2048 dùng chung trên card, mỗi khung
// chép 1 lần rồi dùng mãi; trang đầy thì làm trống trang lâu không dùng nhất. Ảnh vẽ gần trọn tấm (nền bản đồ, ảnh lẻ) vẫn đi đường cũ (1 tấm 1 ảnh)
// Công tắc so sánh trước/sau: localStorage "vl-trang-anh" = "0" thì tắt gộp ảnh (bật lại: xóa hoặc "1").
const TRANG_BAT = (() => { try { return localStorage.getItem("vl-trang-anh") !== "0"; } catch { return true; } })();
const IS_IOS_APP = typeof window !== "undefined" && !!window.__JX_IOS_APP__;
const TRANG_W = 2048, TRANG_N = IS_IOS_APP ? 6 : IS_PHONE ? 6 : IS_IPAD ? 8 : 16, KHUNG_MAX = 512;
// Trần DUNG LƯỢNG ảnh trên card (17/12, PC anh Khoai Intel UHD: Tống Kim 1.500 tấm SPR — mỗi tấm tới vài MB — vượt bộ nhớ card dùng chung, FPS
// còn 1–5 dù vẽ chỉ 30–60 ms). Trước chỉ giới hạn SỐ tấm. Tấm SPR chỉ dùng để chép khung sang trang thì bị thải trước nhất.
const BYTE_MAX = (IS_IOS_APP ? 224 : IS_PHONE ? 256 : IS_IPAD ? 320 : 512) * 1024 * 1024; // 17/12 18:45: iPhone 320 MB làm Safari tải lại trang -> về 256 (iPad 320); PC 512; app iOS chạy kèm NodeMobile -> 224 MB

// BƯỚC 2 (17/12): shader nhẹ — bỏ "discard" (với hòa màu premultiplied ONE / ONE_MINUS_SRC_ALPHA, điểm ảnh trong suốt ra (0,0,0,0) thì
// không đổi gì trên màn hình, giống hệt discard, mà iPhone/iPad (GPU xếp ô) không phải tắt tối ưu vẽ sớm), chỉ số ảnh "flat" (không nội suy
// từng điểm ảnh). Công tắc so sánh: localStorage "vl-shader-nhe" = "0" thì dùng shader cũ.
const SHADER_NHE = (() => { try { return localStorage.getItem("vl-shader-nhe") !== "0"; } catch { return true; } })();

const VS_SRC = SHADER_NHE ? `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aUv;
layout(location = 2) in float aAlpha;
layout(location = 3) in float aTex;
uniform vec2 uRes;
out vec2 vUv;
out float vAlpha;
flat out int vTex;
void main() {
  vec2 clip = (aPos / uRes) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vUv = aUv;
  vAlpha = aAlpha;
  vTex = int(aTex + 0.5);
}` : `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aUv;
layout(location = 2) in float aAlpha;
layout(location = 3) in float aTex;
uniform vec2 uRes;
out vec2 vUv;
out float vAlpha;
out float vTex;
void main() {
  vec2 clip = (aPos / uRes) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vUv = aUv;
  vAlpha = aAlpha;
  vTex = aTex;
}`;

const FS_SRC = SHADER_NHE ? `#version 300 es
precision mediump float;
uniform sampler2D uTex[8];
uniform mat3 uCM;
uniform float uCO;
uniform float uSharp;
in vec2 vUv;
in float vAlpha;
flat in int vTex;
out vec4 outColor;
vec4 sampleT(int t, vec2 uv) {
  switch (t) {
    case 0: return texture(uTex[0], uv);
    case 1: return texture(uTex[1], uv);
    case 2: return texture(uTex[2], uv);
    case 3: return texture(uTex[3], uv);
    case 4: return texture(uTex[4], uv);
    case 5: return texture(uTex[5], uv);
    case 6: return texture(uTex[6], uv);
    default: return texture(uTex[7], uv);
  }
}
ivec2 sizeT(int t) {
  switch (t) {
    case 0: return textureSize(uTex[0], 0);
    case 1: return textureSize(uTex[1], 0);
    case 2: return textureSize(uTex[2], 0);
    case 3: return textureSize(uTex[3], 0);
    case 4: return textureSize(uTex[4], 0);
    case 5: return textureSize(uTex[5], 0);
    case 6: return textureSize(uTex[6], 0);
    default: return textureSize(uTex[7], 0);
  }
}
void main() {
  vec4 c = sampleT(vTex, vUv);
  // a <= 0.004 -> 0 (giống ngưỡng discard cũ); max() tránh chia 0
  float a = c.a * vAlpha * step(0.0045, c.a);
  a *= step(0.0045, a);
  vec3 cRgb = c.rgb / max(c.a, 0.0045);
  if (uSharp > 0.001 && a > 0.0045) {
    vec2 ts = 1.0 / max(vec2(sizeT(vTex)), vec2(1.0));
    vec4 tN = sampleT(vTex, vUv + vec2(0.0, -ts.y));
    vec4 tS = sampleT(vTex, vUv + vec2(0.0, ts.y));
    vec4 tE = sampleT(vTex, vUv + vec2(ts.x, 0.0));
    vec4 tW = sampleT(vTex, vUv + vec2(-ts.x, 0.0));
    float wN = step(0.1, tN.a) * tN.a;
    float wS = step(0.1, tS.a) * tS.a;
    float wE = step(0.1, tE.a) * tE.a;
    float wW = step(0.1, tW.a) * tW.a;
    float wSum = wN + wS + wE + wW;
    if (wSum > 0.25) {
      vec3 rN = tN.rgb / max(tN.a, 0.0045);
      vec3 rS = tS.rgb / max(tS.a, 0.0045);
      vec3 rE = tE.rgb / max(tE.a, 0.0045);
      vec3 rW = tW.rgb / max(tW.a, 0.0045);
      vec3 avg = (rN * wN + rS * wS + rE * wE + rW * wW) / wSum;
      vec3 mn = min(cRgb, min(min(rN, rS), min(rE, rW)));
      vec3 mx = max(cRgb, max(max(rN, rS), max(rE, rW)));
      float edgeK = clamp(wSum * 0.25, 0.0, 1.0);
      vec3 diff = cRgb - avg;
      float lumaDiff = abs(dot(diff, vec3(0.299, 0.587, 0.114)));
      float core = smoothstep(0.045, 0.14, lumaDiff);
      float casK = uSharp * edgeK * core * (1.0 - smoothstep(0.28, 0.65, lumaDiff) * 0.50);
      cRgb = clamp(cRgb + diff * casK, mn * 0.94, min(vec3(1.0), mx * 1.06));
    }
  }
  vec3 rgb = clamp(uCM * cRgb + uCO, 0.0, 1.0);
  outColor = vec4(rgb * a, a);
}` : `#version 300 es
precision mediump float;
uniform sampler2D uTex[8];
uniform mat3 uCM; // sáng*tương phản*bão hoà gộp thành 1 ma trận (ra-soat-1312: cùng công thức, ít phép tính hơn mỗi điểm ảnh)
uniform float uCO;
uniform float uSharp;
in vec2 vUv;
in float vAlpha;
in float vTex;
out vec4 outColor;
vec4 sampleT(int t, vec2 uv) {
  switch (t) {
    case 0: return texture(uTex[0], uv);
    case 1: return texture(uTex[1], uv);
    case 2: return texture(uTex[2], uv);
    case 3: return texture(uTex[3], uv);
    case 4: return texture(uTex[4], uv);
    case 5: return texture(uTex[5], uv);
    case 6: return texture(uTex[6], uv);
    default: return texture(uTex[7], uv);
  }
}
ivec2 sizeT(int t) {
  switch (t) {
    case 0: return textureSize(uTex[0], 0);
    case 1: return textureSize(uTex[1], 0);
    case 2: return textureSize(uTex[2], 0);
    case 3: return textureSize(uTex[3], 0);
    case 4: return textureSize(uTex[4], 0);
    case 5: return textureSize(uTex[5], 0);
    case 6: return textureSize(uTex[6], 0);
    default: return textureSize(uTex[7], 0);
  }
}
void main() {
  int idx = int(vTex + 0.5);
  vec4 c = sampleT(idx, vUv);
  if (c.a <= 0.004) discard;
  // Toàn bộ texture (kể cả ImageBitmap) đều là premultiplied alpha -> tách về straight RGB trước khi chỉnh màu, rồi premult lại 1 lần chuẩn Canvas 2D
  vec3 cRgb = c.rgb / c.a;
  float a = c.a * vAlpha;
  if (a <= 0.004) discard;
  if (uSharp > 0.001) {
    vec2 ts = 1.0 / max(vec2(sizeT(idx)), vec2(1.0));
    vec4 tN = sampleT(idx, vUv + vec2(0.0, -ts.y));
    vec4 tS = sampleT(idx, vUv + vec2(0.0, ts.y));
    vec4 tE = sampleT(idx, vUv + vec2(ts.x, 0.0));
    vec4 tW = sampleT(idx, vUv + vec2(-ts.x, 0.0));
    float wN = step(0.1, tN.a) * tN.a;
    float wS = step(0.1, tS.a) * tS.a;
    float wE = step(0.1, tE.a) * tE.a;
    float wW = step(0.1, tW.a) * tW.a;
    float wSum = wN + wS + wE + wW;
    if (wSum > 0.25) {
      vec3 rN = tN.rgb / max(tN.a, 0.0045);
      vec3 rS = tS.rgb / max(tS.a, 0.0045);
      vec3 rE = tE.rgb / max(tE.a, 0.0045);
      vec3 rW = tW.rgb / max(tW.a, 0.0045);
      vec3 avg = (rN * wN + rS * wS + rE * wE + rW * wW) / wSum;
      vec3 mn = min(cRgb, min(min(rN, rS), min(rE, rW)));
      vec3 mx = max(cRgb, max(max(rN, rS), max(rE, rW)));
      float edgeK = clamp(wSum * 0.25, 0.0, 1.0);
      vec3 diff = cRgb - avg;
      float lumaDiff = abs(dot(diff, vec3(0.299, 0.587, 0.114)));
      float core = smoothstep(0.045, 0.14, lumaDiff);
      float casK = uSharp * edgeK * core * (1.0 - smoothstep(0.28, 0.65, lumaDiff) * 0.50);
      cRgb = clamp(cRgb + diff * casK, mn * 0.94, min(vec3(1.0), mx * 1.06));
    }
  }
  vec3 rgb = clamp(uCM * cRgb + uCO, 0.0, 1.0);
  outColor = vec4(rgb * a, a);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const err = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error("GL2 shader: " + err);
  }
  return s;
}

export class GL2SpriteBatcher {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = null;
    this.ok = false;
    this.lost = false;
    this.w = 1;
    this.h = 1;
    this.stats = { sprites: 0, drawCalls: 0, textures: 0, napTong: 0, xoaTong: 0, tran: MAX_VRAM_TEX, trang: 0 }; // napTong / xoaTong: tổng số lần nạp ảnh lên card / xóa khỏi card (Đo hiệu năng — 17/12)
    this._texMap = new Map(); // source -> { tex, w, h, usedAt, bytes, veLuc }
    this._bytes = 0; // tổng dung lượng ảnh trong _texMap
    this._trang = []; // trang ảnh: { tex, gen, usedAt, x, y, ke (cao kệ đang xếp) }
    this._khung = new WeakMap(); // source -> Map(sy * 65536 + sx -> { t (trang), gen, x, y, w, h })
    this._trangCho = 0; // trang đang xếp tiếp
    this._fbo = null; // khung đọc (framebuffer) để chép khung từ tấm SPR sang trang trên card
    this._tick = 0;
    this._count = 0;
    this._slotCount = 0;
    this._slots = new Array(MAX_TEX_SLOTS);
    this._blend = "normal"; // normal | add
    this._verts = new Float32Array(MAX_QUADS * 4 * FLOATS_PER_VERT);

    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    if (!gl) return;
    this.gl = gl;

    this._colorAdj = [1.05, 1.06, 1.24];
    this._cmArr = new Float32Array(9);
    this._sharp = 0.22;
    this._sharpEnabled = true;
    this._mauDirty = true;
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.lost = true;
      this.ok = false;
      try { canvas.style.visibility = "hidden"; } catch {}
    });
    canvas.addEventListener("webglcontextrestored", () => {
      this.lost = false;
      this._texMap.clear(); this._bytes = 0;
      this._trang = []; this._khung = new WeakMap(); this._trangCho = 0; this._fbo = null;
      this._setupGL();
      try { canvas.style.visibility = ""; } catch {}
    });
    this._setupGL();
  }

  _setupGL() {
    const gl = this.gl;
    if (!gl) return;
    try {
      const vs = compile(gl, gl.VERTEX_SHADER, VS_SRC);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FS_SRC);
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      this._prog = prog;
      this._uRes = gl.getUniformLocation(prog, "uRes");
      this._uCM = gl.getUniformLocation(prog, "uCM");
      this._uCO = gl.getUniformLocation(prog, "uCO");
      this._uSharp = gl.getUniformLocation(prog, "uSharp");
      this._uColorAdj = this._uCM;

      gl.useProgram(prog);
      const uTex = gl.getUniformLocation(prog, "uTex");
      gl.uniform1iv(uTex, [0, 1, 2, 3, 4, 5, 6, 7]);
      this._napMau();

      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      this._vao = vao;

      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, this._verts.byteLength, gl.DYNAMIC_DRAW);
      this._vbo = vbo;

      const stride = FLOATS_PER_VERT * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 8);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, stride, 16);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 20);

      const indices = new Uint16Array(MAX_QUADS * 6);
      for (let i = 0, v = 0; i < MAX_QUADS; i++, v += 4) {
        const o = i * 6;
        indices[o] = v; indices[o + 1] = v + 1; indices[o + 2] = v + 2;
        indices[o + 3] = v; indices[o + 4] = v + 2; indices[o + 5] = v + 3;
      }
      const ibo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      this._ibo = ibo;

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      if (this.w > 1 && this.h > 1) gl.viewport(0, 0, this.w, this.h);
      this.ok = true;
    } catch (e) {
      console.warn("[GL2] Không khởi tạo được WebGL2, dùng Canvas 2D:", e.message);
      this.ok = false;
    }
  }

  resize(w, h) {
    if (!this.ok) return;
    const nw = Math.max(1, w | 0), nh = Math.max(1, h | 0);
    if (this.canvas.width !== nw || this.canvas.height !== nh) {
      this.canvas.width = nw;
      this.canvas.height = nh;
    }
    this.w = nw;
    this.h = nh;
    this.gl.viewport(0, 0, nw, nh);
  }

  setColorAdj(bright = 1.05, contrast = 1.06, sat = 1.24) {
    this._colorAdj = [bright, contrast, sat];
    this._mauDirty = true;
    if (this.ok && !this.lost && this._uColorAdj) {
      this.gl.useProgram(this._prog);
      this._napMau();
    }
  }

  setSharp(val = 0) {
    const v = Number.isFinite(val) ? Math.max(0, Math.min(2.0, val)) : 0;
    this._sharp = v;
    if (this.ok && !this.lost && this._uSharp) {
      this.gl.useProgram(this._prog);
      this.gl.uniform1f(this._uSharp, this._sharpEnabled ? v : 0);
    }
  }

  setSharpEnabled(on) {
    const b = !!on;
    if (this._sharpEnabled === b) return;
    this._sharpEnabled = b;
    if (!this.ok || this.lost || !this._uSharp || !(this._sharp > 0.001)) return;
    this.flush();
    this.gl.uniform1f(this._uSharp, b ? this._sharp : 0);
  }

  // rgb' = mix(lum, (rgb*b - 0.5)*c + 0.5, s)  ==  M*rgb + o  (affine, tổng hệ số lum = 1)
  _napMau() {
    const [b, c, s] = this._colorAdj || [1.05, 1.06, 1.24], k = b * c, w = [0.299, 0.587, 0.114], m = this._cmArr;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) m[j * 3 + i] = k * ((i === j ? s : 0) + (1 - s) * w[j]);
    this.gl.uniformMatrix3fv(this._uCM, false, m);
    this.gl.uniform1f(this._uCO, 0.5 * (1 - c));
    if (this._uSharp) this.gl.uniform1f(this._uSharp, this._sharpEnabled ? (this._sharp || 0) : 0);
    this._mauDirty = false;
  }

  beginFrame(logicalW, logicalH) {
    if (!this.ok || this.lost) return;
    const gl = this.gl;
    this._tick++;
    this._count = 0;
    this._slotCount = 0;
    this._blend = "normal";
    this.stats.sprites = 0;
    this.stats.drawCalls = 0;
    gl.useProgram(this._prog);
    gl.bindVertexArray(this._vao);
    gl.uniform2f(this._uRes, logicalW, logicalH);
    if (this._mauDirty && this._uCM) this._napMau();
    else if (!this._sharpEnabled && this._uSharp && this._sharp > 0.001) {
      this._sharpEnabled = true;
      gl.uniform1f(this._uSharp, this._sharp);
    }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0.043, 0.051, 0.055, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  _getTex(src) {
    const curW = src.width || src.naturalWidth || 0;
    let rec = this._texMap.get(src);
    if (rec) {
      if (!curW) {
        try { if (rec.tex) this.gl.deleteTexture(rec.tex); } catch {}
        this._bytes = Math.max(0, this._bytes - (rec.bytes || 0));
        this._texMap.delete(src);
        this.stats.textures = this._texMap.size;
        this.stats.mb = this._bytes >> 20;
        return null;
      }
      rec.usedAt = this._tick;
      return rec;
    }
    const w = curW;
    const h = src.height || src.naturalHeight || 0;
    if (!w || !h) return null;
    const gl = this.gl;
    const bytes = w * h * 4;
    for (let k = 0; k < 64 && (this._texMap.size >= MAX_VRAM_TEX || this._bytes + bytes > BYTE_MAX); k++) if (!this._evictLRU(bytes)) break;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      this.stats.napTong++;
    } catch {
      gl.deleteTexture(tex);
      return null;
    }
    rec = { tex, w, h, usedAt: this._tick, bytes, veLuc: -1 };
    this._bytes += bytes;
    this._texMap.set(src, rec);
    this.stats.textures = this._texMap.size; this.stats.mb = this._bytes >> 20;
    return rec;
  }

  // ---------- trang ảnh ----------
  _trangMoi() {
    const gl = this.gl, tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TRANG_W, TRANG_W, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); // trong suốt
    const T = { tex, gen: 1, usedAt: this._tick, x: 0, y: 0, ke: 0 };
    this._trang.push(T); this.stats.trang = this._trang.length;
    return T;
  }
  // chỗ trống w×h (chừa 1 điểm mỗi bên) trên trang T -> [x, y] | null
  _xep(T, w, h) {
    const W = w + 2, H = h + 2;
    if (T.x + W > TRANG_W) { T.y += T.ke; T.x = 0; T.ke = 0; }
    if (T.y + H > TRANG_W) return null;
    const r = [T.x + 1, T.y + 1]; T.x += W; T.ke = Math.max(T.ke, H);
    return r;
  }
  // khung (sx, sy, sw, sh) của tấm src -> { t, x, y } trên trang (chép lên nếu chưa có) | null (đi đường cũ)
  _khungTrang(src, sx, sy, sw, sh) {
    let M = this._khung.get(src);
    if (!M) { M = new Map(); this._khung.set(src, M); }
    const k = sy * 65536 + sx;
    let e = M.get(k);
    if (e && e.gen === e.t.gen && e.w === sw && e.h === sh) { e.t.usedAt = this._tick; return e; }
    // tìm chỗ: trang đang xếp -> trang mới (chưa đủ số trang) -> làm trống trang lâu không dùng nhất (không phải trang đang vẽ khung này)
    let T = this._trang[this._trangCho], at = T && this._xep(T, sw, sh);
    if (!at && this._trang.length < TRANG_N) { T = this._trangMoi(); this._trangCho = this._trang.length - 1; at = this._xep(T, sw, sh); }
    if (!at) {
      let cu = -1;
      for (let i = 0; i < this._trang.length; i++) { const t = this._trang[i]; if (t.usedAt !== this._tick && (cu < 0 || t.usedAt < this._trang[cu].usedAt)) cu = i; }
      if (cu < 0) return null; // mọi trang đều đang vẽ trong khung này
      T = this._trang[cu];
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, T.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TRANG_W, TRANG_W, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      T.gen++; T.x = 0; T.y = 0; T.ke = 0; this._trangCho = cu; this.stats.xoaTong++;
      at = this._xep(T, sw, sh); if (!at) return null;
    }
    // chép khung trên card: tấm SPR gốc (nạp 1 lần như đường cũ) -> trang, bằng copyTexSubImage2D (GPU, không đọc ngược về CPU — bản đầu 17/12 cắt
    // qua canvas CPU: đọc ngược ảnh từ card mỗi khung mới, PC anh Khoai tụt còn 2 FPS ở Tống Kim)
    const rec = this._getTex(src);
    if (!rec) return null;
    const gl = this.gl;
    const fb = this._fbo || (this._fbo = gl.createFramebuffer());
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rec.tex, 0);
    gl.bindTexture(gl.TEXTURE_2D, T.tex);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, at[0], at[1], sx, sy, sw, sh);
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    this.stats.chep = (this.stats.chep | 0) + 1;
    T.usedAt = this._tick;
    e = { t: T, gen: T.gen, x: at[0], y: at[1], w: sw, h: sh };
    M.set(k, e);
    return e;
  }
  // nguồn vẽ -> { tex, w, h, ox, oy } (ox, oy: dời tọa độ cắt trên tấm card)
  _nguon(src, sx, sy, sw, sh) {
    const W = src.width || src.naturalWidth || 0, H = src.height || src.naturalHeight || 0;
    sx = Math.round(sx); sy = Math.round(sy); sw = Math.round(sw); sh = Math.round(sh);
    if (TRANG_BAT && sw > 0 && sh > 0 && sw <= KHUNG_MAX && sh <= KHUNG_MAX && sw * sh * 2 < W * H && sx >= 0 && sy >= 0 && sx + sw <= W && sy + sh <= H) {
      const e = this._khungTrang(src, sx, sy, sw, sh);
      if (e) { const R = this._rTrang || (this._rTrang = { tex: null, w: TRANG_W, h: TRANG_W, ox: 0, oy: 0, pg: 1 }); R.tex = e.t.tex; R.ox = e.x - sx; R.oy = e.y - sy; return R; }
    }
    const rec = this._getTex(src);
    if (!rec) return null;
    rec.veLuc = this._tick;
    const R = this._rTho || (this._rTho = { tex: null, w: 1, h: 1, ox: 0, oy: 0, pg: 0 });
    R.tex = rec.tex; R.w = rec.w; R.h = rec.h; R.ox = 0; R.oy = 0;
    return R;
  }

  // thải tấm cũ nhất: ít nhất 32 tấm, và đủ để còn chỗ cho can byte mới; không còn gì thải được -> false
  _evictLRU(can = 0) {
    const gl = this.gl;
    // Giải phóng theo lô 32 texture cũ nhất 1 lần thay vì quét toàn bộ Map mỗi khi chạm trần
    const cands = [];
    for (const [k, v] of this._texMap) {
      if (v.usedAt === this._tick) continue; // không xóa texture đang dùng trong chính khung hiện tại
      cands.push([v.usedAt, k, v]);
    }
    if (!cands.length) return false;
    cands.sort((a, b) => a[0] - b[0]);
    let n = 0;
    while (n < cands.length && (n < 32 || this._bytes + can > BYTE_MAX)) {
      const [, k, rec] = cands[n++];
      if (rec && rec.tex) gl.deleteTexture(rec.tex);
      this._bytes -= rec.bytes || 0;
      this._texMap.delete(k);
    }
    this.stats.xoaTong += n;
    this.stats.textures = this._texMap.size; this.stats.mb = this._bytes >> 20;
    return true;
  }

  draw(src, sx, sy, sw, sh, dx, dy, dw, dh, alpha = 1, additive = false) {
    if (!this.ok || this.lost || !src || alpha <= 0.004 || dw === 0 || dh === 0) return false;
    const rec = this._nguon(src, sx, sy, sw, sh);
    if (!rec) return false;

    const mode = additive ? "add" : "normal";
    if (mode !== this._blend) {
      this.flush();
      this._blend = mode;
      const gl = this.gl;
      if (mode === "add") gl.blendFunc(gl.ONE, gl.ONE);
      else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }

    if (this._count >= MAX_QUADS) this.flush();
    let slot = -1;
    for (let i = 0; i < this._slotCount; i++) {
      if (this._slots[i] === rec.tex) { slot = i; break; }
    }
    if (slot < 0) {
      if (this._slotCount >= MAX_TEX_SLOTS) this.flush();
      slot = this._slotCount++;
      this._slots[slot] = rec.tex;
    }

    const tx0 = (rec.pg ? Math.round(sx) + rec.ox : sx), ty0 = (rec.pg ? Math.round(sy) + rec.oy : sy);
    const u0 = tx0 / rec.w, v0 = ty0 / rec.h;
    const u1 = (tx0 + sw) / rec.w, v1 = (ty0 + sh) / rec.h;
    const x0 = dx, y0 = dy, x1 = dx + dw, y1 = dy + dh;

    const v = this._verts;
    let o = this._count * 4 * FLOATS_PER_VERT;
    v[o++] = x0; v[o++] = y0; v[o++] = u0; v[o++] = v0; v[o++] = alpha; v[o++] = slot;
    v[o++] = x1; v[o++] = y0; v[o++] = u1; v[o++] = v0; v[o++] = alpha; v[o++] = slot;
    v[o++] = x1; v[o++] = y1; v[o++] = u1; v[o++] = v1; v[o++] = alpha; v[o++] = slot;
    v[o++] = x0; v[o++] = y1; v[o++] = u0; v[o++] = v1; v[o++] = alpha; v[o++] = slot;
    this._count++;
    this.stats.sprites++;
    return true;
  }

  // Vẽ quad nghiêng (bóng đổ hình thân thật của quái / NPC trên GPU, cùng batch với sprite):
  // gốc (ox, oy) = điểm chân; góc (x, y) -> (ox + x - kx*y, oy + ky*y)
  drawSkewed(src, sx, sy, sw, sh, ox, oy, dx, dy, dw, dh, kx, ky, alpha = 1) {
    if (!this.ok || this.lost || !src || alpha <= 0.004 || dw === 0 || dh === 0) return false;
    const rec = this._nguon(src, sx, sy, sw, sh);
    if (!rec) return false;

    if (this._blend !== "normal") {
      this.flush();
      this._blend = "normal";
      const gl = this.gl;
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }

    if (this._count >= MAX_QUADS) this.flush();
    let slot = -1;
    for (let i = 0; i < this._slotCount; i++) {
      if (this._slots[i] === rec.tex) { slot = i; break; }
    }
    if (slot < 0) {
      if (this._slotCount >= MAX_TEX_SLOTS) this.flush();
      slot = this._slotCount++;
      this._slots[slot] = rec.tex;
    }

    const tx0 = (rec.pg ? Math.round(sx) + rec.ox : sx), ty0 = (rec.pg ? Math.round(sy) + rec.oy : sy);
    const u0 = tx0 / rec.w, v0 = ty0 / rec.h;
    const u1 = (tx0 + sw) / rec.w, v1 = (ty0 + sh) / rec.h;
    const lx0 = dx, ly0 = dy, lx1 = dx + dw, ly1 = dy + dh;

    const v = this._verts;
    let o = this._count * 4 * FLOATS_PER_VERT;
    v[o++] = ox + lx0 - kx * ly0; v[o++] = oy + ky * ly0; v[o++] = u0; v[o++] = v0; v[o++] = alpha; v[o++] = slot;
    v[o++] = ox + lx1 - kx * ly0; v[o++] = oy + ky * ly0; v[o++] = u1; v[o++] = v0; v[o++] = alpha; v[o++] = slot;
    v[o++] = ox + lx1 - kx * ly1; v[o++] = oy + ky * ly1; v[o++] = u1; v[o++] = v1; v[o++] = alpha; v[o++] = slot;
    v[o++] = ox + lx0 - kx * ly1; v[o++] = oy + ky * ly1; v[o++] = u0; v[o++] = v1; v[o++] = alpha; v[o++] = slot;
    this._count++;
    this.stats.sprites++;
    return true;
  }

  flush() {
    if (!this._count || !this.ok || this.lost) return;
    const gl = this.gl;
    for (let i = 0; i < this._slotCount; i++) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this._slots[i]);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this._vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this._verts.subarray(0, this._count * 4 * FLOATS_PER_VERT));
    gl.drawElements(gl.TRIANGLES, this._count * 6, gl.UNSIGNED_SHORT, 0);
    this.stats.drawCalls++;
    this._count = 0;
    this._slotCount = 0;
  }

  endFrame() {
    this.flush();
  }

  purge() {
    if (!this.ok || this.lost || this._count > 0) return;
    const gl = this.gl;
    const cutoff = this._tick - 30;
    let n = 0;
    for (const [k, rec] of this._texMap) {
      if (rec && rec.usedAt >= cutoff) continue;
      if (rec && rec.tex) gl.deleteTexture(rec.tex);
      this._bytes -= (rec && rec.bytes) || 0;
      this._texMap.delete(k);
      n++;
    }
    if (n > 0) this._khung = new WeakMap();
    this.stats.xoaTong += n;
    this.stats.textures = this._texMap.size;
    this.stats.mb = Math.max(0, this._bytes >> 20);
  }

  // Tạo ngữ cảnh Proxy tương thích 100% với CanvasRenderingContext2D:
  // - Mọi lệnh drawImage() được gom thẳng vào WebGL2 Sprite Batcher (GPU)
  // - Mọi lệnh vector/fallback hiếm gặp (beginPath, fillRect, arc...) tự chuyển tiếp an toàn sang fallback2d cùng hệ tọa độ!
  createSpriteCtx(fallback2d) {
    if (this._sCtx && this._sCtxFb === fallback2d) {
      this._sCtxReset();
      return this._sCtx;
    }
    const self = this;
    const stack = [];
    let tx = 0, ty = 0, sx = 1, sy = 1, alpha = 1, comp = "source-over";
    this._sCtxReset = () => { stack.length = 0; tx = 0; ty = 0; sx = 1; sy = 1; alpha = 1; comp = "source-over"; };
    this._sCtxFb = fallback2d;
    const overrides = {
      save() {
        stack.push([tx, ty, sx, sy, alpha, comp]);
        if (fallback2d) fallback2d.save();
      },
      restore() {
        const s = stack.pop();
        if (s) [tx, ty, sx, sy, alpha, comp] = s;
        if (fallback2d) fallback2d.restore();
      },
      translate(dx, dy) {
        tx += dx * sx; ty += dy * sy;
        if (fallback2d) fallback2d.translate(dx, dy);
      },
      scale(fx, fy) {
        sx *= fx; sy *= fy;
        if (fallback2d) fallback2d.scale(fx, fy);
      },
      drawShadowQuad(img, rx, ry, rw, rh, ox, oy, dx, dy, dw, dh, kx, ky, a) {
        self.drawSkewed(img, rx, ry, rw, rh, tx + ox * sx, ty + oy * sy, dx * sx, dy * sy, dw * sx, dh * sy, kx, ky, a * alpha);
      },
      drawImage(img, a, b, c, d, e, f, g, h) {
        if (!img) return;
        const iw = img.width || img.naturalWidth || 0;
        const ih = img.height || img.naturalHeight || 0;
        if (!iw || !ih) return;
        let rx, ry, rw, rh, dx, dy, dw, dh;
        if (arguments.length === 3) {
          rx = 0; ry = 0; rw = iw; rh = ih; dx = a; dy = b; dw = iw; dh = ih;
        } else if (arguments.length === 5) {
          rx = 0; ry = 0; rw = iw; rh = ih; dx = a; dy = b; dw = c; dh = d;
        } else {
          rx = a; ry = b; rw = c; rh = d; dx = e; dy = f; dw = g; dh = h;
        }
        const ok = self.draw(img, rx, ry, rw, rh, tx + dx * sx, ty + dy * sy, dw * sx, dh * sy, alpha, comp === "lighter");
        if (!ok && fallback2d) {
          fallback2d.save();
          fallback2d.globalAlpha = alpha;
          fallback2d.globalCompositeOperation = comp;
          fallback2d.drawImage(img, rx, ry, rw, rh, dx, dy, dw, dh);
          fallback2d.restore();
        }
      },
    };
    return (this._sCtx = new Proxy(fallback2d || {}, {
      get(target, prop) {
        if (prop === "_isGL2") return true;
        if (prop === "globalAlpha") return alpha;
        if (prop === "globalCompositeOperation") return comp;
        if (prop in overrides) return overrides[prop];
        const v = target[prop];
        return typeof v === "function" ? v.bind(target) : v;
      },
      set(target, prop, value) {
        if (prop === "globalAlpha") { alpha = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 1; if (fallback2d) fallback2d.globalAlpha = alpha; return true; }
        if (prop === "globalCompositeOperation") { comp = value || "source-over"; if (fallback2d) fallback2d.globalCompositeOperation = comp; return true; }
        target[prop] = value;
        return true;
      },
    }));
  }
}
