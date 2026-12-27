// Dựng khung giao diện bằng hình gốc XOYO (anh Khoai 14/12: "ưu tiên tài nguyên 100% giống xoyo"). Hình SPR XOYO đã đổi sang PNG ở
// assets/web/ui/xoyo (index.json: đường dẫn SPR viết thường -> [tệp, rộng, cao, số khung, tâm x, tâm y, ms/khung]; công cụ ~/xs/xoyoui.py trên máy).
// Tọa độ các khung lấy nguyên từ tệp .ini XOYO Ui/ui3_1024/... — mỗi khung gọi XoyoUi.im / btn / t với tọa độ trong .ini.
export const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const GOC = "assets/web/ui/xoyo/";
const CSS = `
.xo-root{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.45);font:12px/14px var(--jx),Tahoma,sans-serif;color:#f3ead7;user-select:none;padding:max(6px,env(safe-area-inset-top,0px)) max(6px,env(safe-area-inset-right,0px)) max(6px,env(safe-area-inset-bottom,0px)) max(6px,env(safe-area-inset-left,0px));box-sizing:border-box}
.xo-root.on{display:flex}
.xo-shell,.xo-stage,.xo-sizer{display:contents}
.xo-pbar,.xo-pfoot{display:none}
.xo-root .xw{position:relative;transform-origin:center center}
.xo-root .a{position:absolute;background-repeat:no-repeat}
.xo-root .t{position:absolute;white-space:nowrap;overflow:hidden;text-shadow:1px 1px 0 #000}
.xo-root .t.w{white-space:normal}.xo-root .c{text-align:center}.xo-root .r{text-align:right}
.xo-root .vc{display:flex;align-items:center}
.xo-root .b{position:absolute;cursor:pointer;display:flex;align-items:center;justify-content:center;color:rgb(243,194,90);text-shadow:1px 1px 0 #000;background-repeat:no-repeat}
.xo-root .b:hover{color:rgb(124,255,125)}.xo-root .b.off{color:rgb(150,150,150);cursor:default}
.xo-root .sc{position:absolute;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:#8a6a35 transparent}
.xo-root .pk{cursor:pointer}
.xo-root.xo-port{background:rgba(0,0,0,.72);padding:max(6px,env(safe-area-inset-top,0px)) max(6px,env(safe-area-inset-right,0px)) max(6px,env(safe-area-inset-bottom,0px)) max(6px,env(safe-area-inset-left,0px));box-sizing:border-box}
.xo-root.xo-port .xo-shell{display:flex;flex-direction:column;width:100%;max-width:480px;max-height:100%;background:#17120c;border:1.5px solid #8a6c36;border-radius:6px;box-shadow:0 14px 36px rgba(0,0,0,.88);overflow:hidden}
.xo-root.xo-port .xo-pbar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;background:linear-gradient(180deg,#3a2b16,#241a0d);border-bottom:1px solid #6b532b;flex:none}
.xo-root.xo-port .xo-ptitle{font:700 13.5px/18px var(--jx),Tahoma,sans-serif;color:#ffd54a;text-shadow:1px 1px 0 #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}
.xo-root.xo-port .xo-pacts{display:flex;align-items:center;gap:6px;flex:none}
.xo-root.xo-port .xo-pmode{height:28px;padding:0 9px;border:1px solid #7d6130;border-radius:4px;background:#2a1f12;color:#ffe69b;font:600 12px/1 var(--jx),Tahoma,sans-serif;cursor:pointer;white-space:nowrap}
.xo-root.xo-port .xo-px{width:30px;height:28px;border:1px solid #8b6a35;border-radius:4px;background:#3b2416;color:#ffd54a;font:700 15px/1 Tahoma,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center}
.xo-root.xo-port .xo-stage{display:block;flex:1 1 auto;min-height:0;max-height:calc(100dvh - 110px);overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:#0e0b07}
.xo-root.xo-port .xo-sizer{display:block;position:relative;margin:0 auto;overflow:hidden}
.xo-root.xo-port .xo-sizer > .xw,.xo-root.xo-port .xo-sizer > .dhw{position:relative;transform-origin:0 0}
.xo-root.xo-port .xo-pfoot{display:none;gap:6px;padding:6px 8px;background:#1d160e;border-top:1px solid #594424;flex:none}
.xo-root.xo-port .xo-pfoot.on{display:flex}
.xo-root.xo-port .xo-pjump{flex:1;height:30px;border:1px solid #5c4625;border-radius:4px;background:#251c11;color:#d9c8a0;font:600 12.5px/1 var(--jx),Tahoma,sans-serif;cursor:pointer;white-space:nowrap}
.xo-root.xo-port .xo-pjump.on{border-color:#ffd54a;background:linear-gradient(180deg,#5e4114,#38250a);color:#ffd54a}
`;
export const XoyoUi = {
  IX: null, _tai: null,
  css() {
    if (!document.getElementById("xo-css")) { const s = document.createElement("style"); s.id = "xo-css"; s.textContent = CSS; document.head.appendChild(s); }
  },
  tai() {
    this.css();
    if (this._tai) return this._tai;
    this._tai = fetch(GOC + "index.json?v=1214b").then((r) => r.json()).then((ix) => { this.IX = ix; }).catch((e) => { this._tai = null; throw e; });
    return this._tai;
  },
  ix(p) { return this.IX && this.IX[String(p).toLowerCase()]; },
  // Bọc khung nền với thanh điều khiển màn hình dọc (desktop / màn ngang vẫn giữ 100% nguyên bản)
  ganDoc(el, xw, w, h, opt = {}) {
    this.css();
    el.classList.add("xo-root");
    const shell = document.createElement("div");
    shell.className = "xo-shell";
    shell.innerHTML = `<div class="xo-pbar"><span class="xo-ptitle"></span><div class="xo-pacts"><button type="button" class="xo-pmode" data-xo="mode"></button><button type="button" class="xo-px" data-act="close" aria-label="Đóng">✕</button></div></div><div class="xo-stage"><div class="xo-sizer"></div></div><div class="xo-pfoot"></div>`;
    const sizer = shell.querySelector(".xo-sizer");
    sizer.appendChild(xw);
    el.appendChild(shell);
    Object.defineProperty(el, "firstChild", { get: () => xw, configurable: true });
    if (el._pFit == null) el._pFit = !!opt.fitDefault;

    const pbar = shell.querySelector(".xo-pbar");
    const titleEl = shell.querySelector(".xo-ptitle");
    const modeBtn = shell.querySelector(".xo-pmode");
    const closeBtn = shell.querySelector(".xo-px");
    const stage = shell.querySelector(".xo-stage");
    const pfoot = shell.querySelector(".xo-pfoot");

    const docTitle = () => {
      if (opt.title) return opt.title;
      for (const t of xw.querySelectorAll(".t")) {
        const top = parseFloat(t.style.top);
        const txt = (t.textContent || "").trim();
        if (txt && top >= 0 && top <= 18) return txt;
      }
      return "Giao diện";
    };
    const syncScroll = () => {
      const btns = pfoot.querySelectorAll(".xo-pjump");
      if (!btns.length) return;
      const maxS = Math.max(1, stage.scrollWidth - stage.clientWidth);
      const ratio = stage.scrollLeft / maxS;
      const idx = btns.length === 3 ? (ratio < 0.3 ? 0 : ratio > 0.7 ? 2 : 1) : (ratio < 0.5 ? 0 : 1);
      btns.forEach((b, i) => b.classList.toggle("on", i === idx));
    };
    const syncFoot = (visW) => {
      titleEl.textContent = docTitle();
      const stageW = stage.clientWidth || Math.max(240, innerWidth - 16);
      if (visW <= stageW + 8) {
        pfoot.classList.remove("on");
        if (pfoot.innerHTML) pfoot.innerHTML = "";
        return;
      }
      const cols = opt.cols || (visW > stageW * 1.85 ? ["◀ Trái", "Giữa", "Phải ▶"] : ["◀ Cột trái", "Cột phải ▶"]);
      const key = cols.join("|");
      if (pfoot.dataset.k !== key) {
        pfoot.dataset.k = key;
        pfoot.innerHTML = cols.map((c, i) => `<button type="button" class="xo-pjump${i === 0 ? " on" : ""}" data-xo="jump" data-i="${i}">${c}</button>`).join("");
      }
      pfoot.classList.add("on");
      syncScroll();
    };
    const co = () => {
      const isPort = innerHeight > innerWidth && innerWidth < 640 && w >= 500;
      el.classList.toggle("xo-port", isPort);
      if (!isPort) {
        sizer.style.width = ""; sizer.style.height = "";
        const s = Math.min(1, (innerWidth - 8) / w, (innerHeight - 8) / h);
        xw.style.transformOrigin = "center center";
        xw.style.transform = s < 1 ? `scale(${s})` : "";
        pfoot.classList.remove("on");
        return;
      }
      const barH = (pbar.offsetHeight || 42) + 52;
      const s = el._pFit
        ? Math.min(1, (innerWidth - 16) / w, Math.max(0.45, (innerHeight - barH) / h))
        : Math.min(0.96, Math.max(0.84, Math.min((innerHeight - barH - 36) / h, ((innerWidth - 16) * 1.98) / w)));
      const visW = Math.round(w * s), visH = Math.round(h * s);
      sizer.style.width = visW + "px";
      sizer.style.height = visH + "px";
      xw.style.transformOrigin = "0 0";
      xw.style.transform = `scale(${s.toFixed(4)})`;
      modeBtn.textContent = el._pFit ? "Phóng rõ" : "Vừa ngang";
      syncFoot(visW);
    };

    modeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      el._pFit = !el._pFit;
      stage.scrollLeft = 0;
      co();
    });
    closeBtn.addEventListener("click", () => {
      queueMicrotask(() => {
        if (el.classList.contains("on")) {
          if (opt.onClose) opt.onClose();
          else el.classList.remove("on");
        }
      });
    });
    pfoot.addEventListener("click", (e) => {
      const b = e.target.closest("[data-xo='jump']");
      if (!b) return;
      const idx = +b.dataset.i || 0, n = pfoot.querySelectorAll(".xo-pjump").length || 2;
      const maxS = Math.max(0, stage.scrollWidth - stage.clientWidth);
      const target = n === 3 ? (idx === 0 ? 0 : idx === 2 ? maxS : Math.round(maxS * 0.5)) : (idx === 0 ? 0 : maxS);
      stage.scrollTo({ left: target, behavior: "smooth" });
    });
    stage.addEventListener("scroll", syncScroll, { passive: true });
    const mo = new MutationObserver(() => {
      if (el.classList.contains("xo-port")) {
        titleEl.textContent = docTitle();
        const sizerW = parseFloat(sizer.style.width) || 0;
        if (sizerW) syncFoot(sizerW);
      }
    });
    mo.observe(xw, { childList: true });
    addEventListener("resize", () => { if (el.classList.contains("on")) co(); });
    el._co = co;
    return co;
  },
  // khung nền + phóng nhỏ cho vừa màn (điện thoại)
  khung(id, w, h, z) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement("div"); el.id = id; el.className = "xo-root"; el.style.zIndex = z || 952;
      const xw = document.createElement("div"); xw.className = "xw"; xw.style.width = w + "px"; xw.style.height = h + "px";
      document.body.appendChild(el);
      this.ganDoc(el, xw, w, h, { fitDefault: id === "hdx-modal" });
      el.addEventListener("pointerover", (e) => { const b = e.target.closest(".b"); if (b && !b.classList.contains("off") && +b.dataset.f > 2 && !b.dataset.sel) b.style.backgroundPositionX = -(b.dataset.w * (b.dataset.ov | 0 || 1)) + "px"; });
      el.addEventListener("pointerout", (e) => { const b = e.target.closest(".b"); if (b && !b.classList.contains("off") && !b.dataset.sel) b.style.backgroundPositionX = "0px"; });
    }
    return el;
  },
  im(p, x, y, f = 0, o = {}) {
    const I = this.ix(p); if (!I) return "";
    const [nm, w, h, n] = I, fr = Math.min(f, n - 1), W = o.w != null ? o.w : w, H = o.h != null ? o.h : h;
    if (o.co) return `<div class="a" style="left:${x}px;top:${y}px;width:${W}px;height:${H}px;background:url(${GOC}${nm}.png) ${-fr * w * (W / w)}px 0/${n * W}px ${H}px no-repeat;${o.st || ""}"></div>`;
    return `<div class="a" style="left:${x}px;top:${y}px;width:${W}px;height:${H}px;background-image:url(${GOC}${nm}.png);background-position:${-fr * w}px 0;${o.st || ""}"></div>`;
  },
  // hình kéo giãn 9 mảnh (HeadSizeV/TailSizeV/HeadSizeH/TailSizeH trong .ini)
  im9(p, x, y, w, h, sv, sh, o = {}) {
    const I = this.ix(p); if (!I) return "";
    return `<div class="a" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;box-sizing:border-box;border-style:solid;border-width:${sv}px ${sh}px;border-image:url(${GOC}${I[0]}.png) ${sv} ${sh} fill stretch;${o.st || ""}"></div>`;
  },
  t(x, y, w, h, s, o = {}) {
    return `<div class="t ${o.cls || ""}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;color:${o.c || "#f3ead7"};font-size:${o.f || 12}px;line-height:${o.lh || (o.f || 12) + 2}px;${o.st || ""}">${s}</div>`;
  },
  // nút sprite (khung 0 thường, 1 nhấn / rê, 2 tắt — tùy số khung)
  btn(p, x, y, lab, act, n, o = {}) {
    const I = this.ix(p); if (!I) return "";
    const [nm, w, h, fr] = I, f0 = o.sel ? 1 : o.off ? Math.min(fr - 1, o.offF != null ? o.offF : fr >= 4 ? 3 : 2) : 0;
    return `<div class="b${o.off ? " off" : ""}" data-act="${o.off ? "" : act}" data-n="${n == null ? "" : n}" data-f="${fr}" data-w="${w}" data-ov="${o.ov || ""}" ${o.sel ? 'data-sel="1"' : ""} title="${esc(o.tip || "")}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background-image:url(${GOC}${nm}.png);background-position:${-f0 * w}px 0;font-size:${o.f || 12}px;padding-top:${o.py || 0}px;box-sizing:border-box;${o.st || ""}">${lab || ""}</div>`;
  },
  // dấu "đã hoàn thành" — hình XOYO 已完成印戳 có chữ Trung -> vẽ lại dấu đỏ chữ Việt cùng chỗ, cùng cỡ 62×34
  dau(x, y, s) { return `<div class="a" style="left:${x}px;top:${y}px;width:62px;height:34px;display:flex;align-items:center;justify-content:center"><span style="border:2px solid #d22;border-radius:4px;color:#e33;font:bold 13px/16px var(--jx),Tahoma,sans-serif;padding:1px 4px;transform:rotate(-12deg);text-shadow:none;opacity:.88;letter-spacing:.5px">${s}</span></div>`; },
  // tiêu đề có chữ Trung trên hình XOYO -> chữ Việt kiểu thư pháp vàng, cùng khung
  tieuDe(x, y, w, h, s, f) { return `<div class="t c" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;line-height:${h}px;font:bold ${f || 20}px/${h}px 'Times New Roman',serif;color:#ffe9a6;text-shadow:0 0 4px #7a3d00,1px 1px 0 #000;letter-spacing:1px">${s}</div>`; },
  icon(k, x, y, s, ItemDB, o = {}) { const it = ItemDB && ItemDB.item && ItemDB.item(k); if (!it || !it.ic) return ""; const w = o.w || s, h = o.h || s; return `<img class="a" src="assets/web/icon/${it.ic}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;object-fit:contain;object-position:center;${o.st || ""}" draggable="false">`; },
};
