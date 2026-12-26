// Cụm nút cảm ứng nổi dành cho iPad giữ HUD PC 1:1 (tắt/bật bằng nút "Cảm ứng" hoặc Trợ Thủ → Khác hoặc menu 3 ngón).
// Không ảnh hưởng PC hoặc iPhone dọc/ngang (chỉ khởi tạo khi laIpad() && !(DT && DT.on)).
const JOY_DEAD = 8;
const JOY_MAX = 38;
const LOOT_R = 300;
const TALK_R = 200;

export class IpadPad {
  constructor(api) {
    this.api = api;
    this.on = true;
    this.joyOn = true;
    this._touchId = null;
    this._cx = 0;
    this._cy = 0;
    this._lastTick = 0;
    this._sig = "";
    this._lootTarget = null;
    this._talkTarget = null;

    try {
      this.on = localStorage.getItem("vl_ipadPad") !== "0";
      this.joyOn = localStorage.getItem("vl_ipadJoy") !== "0";
    } catch {}

    document.body.classList.add("ipad-pc");
    this._build();
    this._applyVis();
  }

  _build() {
    const el = (this.el = document.createElement("div"));
    el.id = "ipad-pad";
    el.innerHTML = `
      <div class="ip-joy" aria-label="Cần điều khiển">
        <div class="ip-joy-ring"></div>
        <div class="ip-joy-knob"></div>
      </div>
      <div class="ip-right">
        <div class="ip-acts">
          <button type="button" class="ip-btn" data-a="auto"><b>Tự đánh</b><small>Tắt</small></button>
          <button type="button" class="ip-btn" data-a="horse"><b>Ngựa</b><small>—</small></button>
          <button type="button" class="ip-btn" data-a="loot"><b>Nhặt</b><small>—</small></button>
          <button type="button" class="ip-btn" data-a="talk"><b>Nói</b><small>—</small></button>
          <button type="button" class="ip-btn ip-adm" data-a="gm"><b>GM</b><small>Tools</small></button>
          <button type="button" class="ip-btn ip-adm" data-a="f10"><b>F10</b><small>Quản trị</small></button>
        </div>
        <button type="button" class="ip-tog" data-a="tog"><i class="ip-dot"></i><span>Cảm ứng</span></button>
      </div>`;
    document.body.appendChild(el);

    this.joyEl = el.querySelector(".ip-joy");
    this.knobEl = el.querySelector(".ip-joy-knob");
    this.btns = {
      auto: el.querySelector('[data-a="auto"]'),
      horse: el.querySelector('[data-a="horse"]'),
      loot: el.querySelector('[data-a="loot"]'),
      talk: el.querySelector('[data-a="talk"]'),
      gm: el.querySelector('[data-a="gm"]'),
      f10: el.querySelector('[data-a="f10"]'),
      tog: el.querySelector('[data-a="tog"]'),
    };

    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-a]");
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      this._onAct(b.dataset.a);
    });

    const joy = this.joyEl;
    joy.addEventListener("touchstart", (e) => {
      if (!this.on || !this.joyOn || this._touchId != null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      const r = joy.getBoundingClientRect();
      this._touchId = t.identifier;
      this._cx = r.left + r.width / 2;
      this._cy = r.top + r.height / 2;
      joy.classList.add("act");
      this._moveJoy(t.clientX, t.clientY);
    }, { passive: false });

    joy.addEventListener("touchmove", (e) => {
      if (this._touchId == null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === this._touchId) {
          e.preventDefault();
          e.stopPropagation();
          this._moveJoy(t.clientX, t.clientY);
          break;
        }
      }
    }, { passive: false });

    const endJoy = (e) => {
      if (this._touchId == null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === this._touchId) {
          e.preventDefault();
          e.stopPropagation();
          this._resetJoy();
          break;
        }
      }
    };
    joy.addEventListener("touchend", endJoy, { passive: false });
    joy.addEventListener("touchcancel", endJoy, { passive: false });
  }

  _moveJoy(x, y) {
    const ox = x - this._cx;
    const oy = y - this._cy;
    const d = Math.hypot(ox, oy);
    const clamped = Math.min(JOY_MAX, d);
    const ang = d > 0 ? Math.atan2(oy, ox) : 0;
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    this.knobEl.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
    if (d < JOY_DEAD) {
      if (this.api.joy) this.api.joy(null);
      return;
    }
    if (this.api.joy) this.api.joy([ox / d, oy / d]);
  }

  _resetJoy() {
    this._touchId = null;
    if (this.joyEl) this.joyEl.classList.remove("act");
    if (this.knobEl) this.knobEl.style.transform = "";
    if (this.api.joy) this.api.joy(null);
  }

  _onAct(a) {
    const P = this.api.P;
    if (P && P.audio && P.audio.ui) P.audio.ui("click");
    if (a === "tog") return this.toggle();
    const w = this.api.world && this.api.world();
    if (a === "auto") return this.api.toggleAuto && this.api.toggleAuto();
    if (a === "horse") return this.api.toggleHorse && this.api.toggleHorse();
    if (a === "loot") {
      if (w && this._lootTarget && !this._lootTarget.picked && w.clickDrop) w.clickDrop(this._lootTarget);
      return;
    }
    if (a === "talk") {
      if (w && this._talkTarget && w.clickNpc) w.clickNpc(this._talkTarget);
      return;
    }
    if (a === "gm") return this.api.openGM && this.api.openGM();
    if (a === "f10") return this.api.openF10 && this.api.openF10();
  }

  _applyVis() {
    if (!this.el) return;
    this.el.classList.toggle("off", !this.on);
    this.el.classList.toggle("no-joy", !this.joyOn);
    if (!this.on || !this.joyOn) this._resetJoy();
  }

  setOn(v) {
    this.on = !!v;
    try { localStorage.setItem("vl_ipadPad", this.on ? "1" : "0"); } catch {}
    this._applyVis();
  }

  setJoy(v) {
    this.joyOn = !!v;
    try { localStorage.setItem("vl_ipadJoy", this.joyOn ? "1" : "0"); } catch {}
    this._applyVis();
  }

  toggle() {
    this.setOn(!this.on);
  }

  _findLoot(w) {
    const p = w.player;
    let best = null, bd = Infinity, n = 0;
    for (const d of w.drops || []) {
      if (d.picked) continue;
      const k = Math.hypot(d.x - p.x, (d.y - p.y) * 2);
      if (k >= LOOT_R) continue;
      n++;
      const s = k + (d.skip ? LOOT_R : 0);
      if (s < bd) { bd = s; best = d; }
    }
    return best ? { d: best, n } : null;
  }

  _findNpc(w) {
    const p = w.player;
    let best = null, bd = TALK_R;
    for (const n of w.npcs || []) {
      if (n.role === "dummy" || n.sap) continue;
      const k = Math.hypot(n.x - p.x, (n.y - p.y) * 2);
      if (k < bd) { bd = k; best = n; }
    }
    return best;
  }

  tick() {
    const now = performance.now();
    if (now - this._lastTick < 120) return;
    this._lastTick = now;
    if (!this.el || !this.on) return;

    const w = this.api.world && this.api.world();
    const h = this.api.hero && this.api.hero();
    const isAdm = !!(this.api.isAdmin && this.api.isAdmin());
    const autoOn = !!(w && w.auto);
    const hasHorse = !!(h && h.looks && h.looks.horse);
    const riding = !!(w && hasHorse && w.riding && w.riding());
    const loot = w && w.player && w.player.hp > 0 ? this._findLoot(w) : null;
    const npc = w && w.player && w.player.hp > 0 ? this._findNpc(w) : null;

    this._lootTarget = loot ? loot.d : null;
    this._talkTarget = npc;

    const lootTxt = loot ? (loot.n > 1 ? `${loot.n} món` : (loot.d.name || "Có đồ")) : "—";
    const npcTxt = npc ? (npc.viec === "ruong" || npc.rtb ? "Mở rương" : (npc.name || "NPC")) : "—";
    const sig = `${isAdm}|${autoOn}|${hasHorse}|${riding}|${lootTxt}|${npcTxt}`;
    if (sig === this._sig) return;
    this._sig = sig;

    this.btns.gm.style.display = isAdm ? "" : "none";
    this.btns.f10.style.display = isAdm ? "" : "none";

    this.btns.auto.classList.toggle("on", autoOn);
    this.btns.auto.lastElementChild.textContent = autoOn ? "Đang bật" : "Tắt";

    this.btns.horse.classList.toggle("on", riding);
    this.btns.horse.classList.toggle("dis", !hasHorse);
    this.btns.horse.lastElementChild.textContent = !hasHorse ? "Chưa có" : riding ? "Đang cưỡi" : "Đi bộ";

    this.btns.loot.classList.toggle("hi", !!loot);
    this.btns.loot.lastElementChild.textContent = lootTxt;

    this.btns.talk.classList.toggle("hi", !!npc);
    this.btns.talk.lastElementChild.textContent = npcTxt;
  }
}
