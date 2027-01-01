// Âm thanh trong game: kho assets/web/sound (sound.json — xem assets/web/README.md).
//   Nhạc nền: 1 thẻ <audio> lặp, đổi bài theo bản đồ. Tiếng hiệu ứng: Web Audio, giải mã 1 lần rồi nhớ đệm; cùng 1 tiếng
//   phát dồn dập (nhiều quái chết cùng lúc) thì chỉ phát lại sau GAP giây để khỏi ồn và đỡ tốn.
// Trình duyệt chỉ cho phát tiếng sau khi người chơi bấm / gõ lần đầu -> unlock() gọi trong sự kiện bấm.

const GAP = 0.06;
const MAX_VOICES = 12;
const MAX_SFX_BUF = 64;

export class GameAudio {
  static async load(base = "assets/web/sound/") {
    const r = await fetch(base + "sound.json?v=5002");
    if (!r.ok) throw new Error("Không đọc được sound.json");
    return new GameAudio(base, await r.json());
  }

  constructor(base, meta) {
    this.base = base;
    this.meta = meta;
    this.ctx = null;
    this.musicGain = null;
    this.musicSrc = null;
    this._musicBuf = null;
    this._musicLoadId = 0;
    this.buf = new Map();    // file -> Promise<AudioBuffer|null>
    this.last = new Map();   // file -> thời điểm phát gần nhất
    this.voices = 0;
    this.music = new Audio();
    this.music.loop = true;
    this.musicFile = null;
    this.vol = { music: 0.45, sfx: 0.7 };
    this._musicVol = 1;
    this.muted = false;
    this.tabHidden = false;
  }

  _isSilent() { return !!(this.muted || this.tabHidden); }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      this.out.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this._applyVol();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    if (this.musicFile && !this._isSilent()) {
      if (this.ctx && this.musicGain && !this.musicSrc) this._startMusicWA(this.musicFile);
      else if (!this.musicSrc && this.music.paused) this.music.play().catch(() => {});
    }
  }

  _stopMusicWA() {
    if (this.musicSrc) {
      try { this.musicSrc.stop(); this.musicSrc.disconnect(); } catch {}
      this.musicSrc = null;
    }
  }

  _startMusicWA(file) {
    if (!this.ctx || !this.musicGain || !file || this._isSilent()) return;
    const id = ++this._musicLoadId;
    this.music.pause();
    fetch(this.base + file)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab && this.ctx ? this.ctx.decodeAudioData(ab) : null))
      .then((buf) => {
        if (id !== this._musicLoadId || this.musicFile !== file) return;
        if (!buf) {
          if (!this._isSilent()) this.music.play().catch(() => {});
          return;
        }
        this._stopMusicWA();
        this._musicBuf = buf;
        const s = this.ctx.createBufferSource();
        s.buffer = buf;
        s.loop = true;
        s.connect(this.musicGain);
        this.musicSrc = s;
        this._applyVol();
        if (!this._isSilent()) s.start(0);
      })
      .catch(() => {
        if (id === this._musicLoadId && !this._isSilent()) this.music.play().catch(() => {});
      });
  }

  _syncSilence() {
    this._applyVol();
    if (this._isSilent()) {
      this.music.pause();
      this._stopMusicWA();
    } else if (this.musicFile) {
      if (this.ctx && this.musicGain) {
        if (this._musicBuf && this.musicFile === this._musicBufFile) {
          this._stopMusicWA();
          const s = this.ctx.createBufferSource();
          s.buffer = this._musicBuf; s.loop = true;
          s.connect(this.musicGain);
          this.musicSrc = s;
          s.start(0);
        } else {
          this._musicBufFile = this.musicFile;
          this._startMusicWA(this.musicFile);
        }
      } else {
        this.music.play().catch(() => {});
      }
    }
  }

  setMuted(m) {
    this.muted = !!m;
    this._syncSilence();
  }

  setTabHidden(h) {
    const next = !!h;
    if (this.tabHidden === next) return;
    this.tabHidden = next;
    this._syncSilence();
  }
  // âm lượng nhạc nền / tiếng (0..1) — thanh trượt của cửa sổ Tùy chọn (chạy thật trên iPhone/iPad nhờ Web Audio GainNode)
  setVolume(kind, v) { this.vol[kind] = Math.max(0, Math.min(1, v)); this._applyVol(); }
  _applyVol() {
    const mv = this._isSilent() ? 0 : this.vol.music * (this._musicVol || 1);
    try { this.music.volume = mv; } catch {}
    if (this.musicGain) this.musicGain.gain.value = mv;
    if (this.out) this.out.gain.value = this._isSilent() ? 0 : this.vol.sfx;
  }

  // Nhạc nền của bản đồ (khóa ảnh bản đồ, như music trong sound.json)
  playMapMusic(mapKey) {
    const m = this.meta.music[mapKey];
    if (!m || m.file === this.musicFile) return;
    this.musicFile = m.file;
    this._musicBufFile = m.file;
    this._musicVol = (m.vol || 100) / 100;
    this.music.src = this.base + m.file;
    this._musicBuf = null;
    this._stopMusicWA();
    this._applyVol();
    if (!this._isSilent()) {
      if (this.ctx && this.musicGain) this._startMusicWA(m.file);
      else this.music.play().catch(() => {});
    }
  }

  stopMusic() {
    this._musicLoadId++;
    this._stopMusicWA();
    this._musicBuf = null;
    this._musicBufFile = null;
    this.music.pause();
    this.musicFile = null;
  }

  _get(file) {
    let p = this.buf.get(file);
    if (p) {
      // LRU chạm lại
      this.buf.delete(file);
      this.buf.set(file, p);
      return p;
    }
    p = fetch(this.base + file).then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab && this.ctx ? this.ctx.decodeAudioData(ab) : null)).catch(() => null);
    this.buf.set(file, p);
    while (this.buf.size > MAX_SFX_BUF) {
      const oldK = this.buf.keys().next().value;
      this.buf.delete(oldK);
    }
    return p;
  }

  // Phát 1 file (đường dẫn trong sound.json). vol 0..1
  play(file, vol = 1) {
    if (!file || !this.ctx || this._isSilent()) return;
    const now = this.ctx.currentTime, l = this.last.get(file);
    if (l != null && now - l < GAP) return;
    if (this.voices >= MAX_VOICES) return;
    this.last.set(file, now);
    this._get(file).then((b) => {
      if (!b) { this.buf.delete(file); return; }
      if (!this.ctx || this._isSilent() || this.voices >= MAX_VOICES) return;
      const s = this.ctx.createBufferSource();
      s.buffer = b;
      if (vol === 1) {
        s.connect(this.out);
      } else {
        const g = this.ctx.createGain();
        g.gain.value = vol;
        s.connect(g).connect(this.out);
      }
      this.voices++;
      s.onended = () => { this.voices--; };
      s.start();
    });
  }

  // Tiếng NPC / quái theo loại hình + động tác (die, attack1, attack2, magic…); không có thì tiếng dự phòng theo họ
  npc(type, act, vol = 0.8) {
    const t = String(type).toLowerCase(), own = this.meta.npc[t];
    const fam = (/^[a-z]+/.exec(t) || [""])[0], fb = this.meta.npcFallback[fam];
    this.play((own && own[act]) || (fb && fb[act]), vol);
  }
  ui(name, vol = 0.8) { this.play(this.meta.ui[name], vol); }
  // tiếng đòn thường: missile(1, 0) lúc vung, missile(1, 1) lúc trúng (sound.json missile[1] — tiếng đạn 1 của client)
  missile(id, k = 0, vol = 0.8) { const f = this.meta.missile[id]; this.play(f && f[Math.min(k, f.length - 1)], vol); }
  purge() { this.buf.clear(); }
}
