/* ============================================================
   음악사 탐험대 — 소리 (Web Audio)
   실제 음원 없이 오실레이터로 효과음과 대표 선율을 만듭니다.
   ============================================================ */
(function () {
  'use strict';

  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const A4 = 440;

  /* 'C#4' · 'Bb3' · 'F#5' → 주파수 */
  function freq(name) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(String(name));
    if (!m) return 440;
    let n = SEMI[m[1]];
    if (m[2] === '#') n += 1;
    if (m[2] === 'b') n -= 1;
    const oct = parseInt(m[3], 10);
    const midi = (oct + 1) * 12 + n;
    return A4 * Math.pow(2, (midi - 69) / 12);
  }

  const Snd = {
    ctx: null,
    master: null,
    verb: null,
    dry: null,
    muted: false,
    ready: false,

    /* 첫 손짓에서 호출 — 모바일 자동재생 잠금 해제 */
    unlock() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(function () {});
        return this.ctx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { this.ctx = new AC(); } catch (e) { return null; }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.ctx.destination);

      /* 콘서트홀 같은 잔향 */
      try {
        const len = Math.floor(this.ctx.sampleRate * 1.8);
        const buf = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
        for (let c = 0; c < 2; c++) {
          const d = buf.getChannelData(c);
          for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
        }
        const conv = this.ctx.createConvolver();
        conv.buffer = buf;
        const wet = this.ctx.createGain();
        wet.gain.value = 0.16;
        conv.connect(wet); wet.connect(this.master);
        this.verb = conv;
      } catch (e) { this.verb = null; }

      this.ready = true;
      return this.ctx;
    },

    setMuted(m) {
      this.muted = !!m;
      if (this.master) {
        try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime, 0.05); } catch (e) {}
      }
    },

    /* 한 음 — 부드러운 피아노 같은 음색 */
    tone(f, t0, dur, vol, type, pan) {
      const ctx = this.ctx;
      if (!ctx || this.muted) return;
      const t = t0 || ctx.currentTime;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      o1.type = type || 'triangle';
      o2.type = 'sine';
      o1.frequency.setValueAtTime(f, t);
      o2.frequency.setValueAtTime(f * 2.002, t);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(6000, f * 8), t);
      lp.frequency.exponentialRampToValueAtTime(Math.max(500, f * 2.2), t + dur);
      const v = vol == null ? 0.16 : vol;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.012);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, v * 0.34), t + Math.max(0.05, dur * 0.55));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.32);
      o1.connect(lp); o2.connect(lp);
      lp.connect(g);
      let out = g;
      if (pan && ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = pan;
        g.connect(p); out = p;
      }
      out.connect(this.master);
      if (this.verb) out.connect(this.verb);
      o1.start(t); o2.start(t);
      o1.stop(t + dur + 0.4); o2.stop(t + dur + 0.4);
    },

    /* 선율 — notes: [['G4',1], ...] 박자 단위 */
    melody(notes, tempo, opts) {
      const ctx = this.unlock();
      if (!ctx || !notes || !notes.length) return 0;
      if (ctx.state === 'suspended') ctx.resume().catch(function () {});
      const o = opts || {};
      const beat = 60 / (tempo || 100);
      const vol = o.vol == null ? 0.15 : o.vol;
      let t = ctx.currentTime + (o.delay || 0.06);
      const start = t;
      notes.forEach(function (n, i) {
        const legato = n[2] === 'legato';
        const dur = Math.max(0.09, n[1] * beat * (legato ? 1.02 : 0.96));
        Snd.tone(freq(n[0]), t, dur, vol * (i === 0 ? 1.06 : 1), o.type, o.pan);
        t += n[1] * beat;
      });
      return (t - start) * 1000;
    },

    motif(key, opts) {
      const m = (window.MOTIFS || {})[key];
      if (!m) return 0;
      return this.melody(m.notes, m.tempo, opts);
    },

    durationOf(notes, tempo) {
      const beat = 60 / (tempo || 100);
      return notes.reduce(function (a, n) { return a + n[1] * beat; }, 0);
    },

    /* ---- 효과음 ---- */
    click() {
      const ctx = this.unlock();
      if (!ctx) return;
      this.tone(660, ctx.currentTime, 0.06, 0.05, 'sine');
    },
    correct() {
      const ctx = this.unlock();
      if (!ctx) return;
      const t = ctx.currentTime;
      this.tone(freq('E5'), t, 0.12, 0.11);
      this.tone(freq('A5'), t + 0.1, 0.24, 0.09);
    },
    wrong() {
      const ctx = this.unlock();
      if (!ctx) return;
      const t = ctx.currentTime;
      this.tone(freq('A3'), t, 0.2, 0.11, 'triangle');
      this.tone(freq('G#3'), t + 0.12, 0.3, 0.09, 'triangle');
    },
    star(i) {
      const ctx = this.unlock();
      if (!ctx) return;
      const t = ctx.currentTime + (i || 0) * 0.14;
      this.tone(freq(['C5', 'E5', 'G5', 'C6'][Math.min(3, i || 0)]), t, 0.5, 0.1, 'sine');
    },
    fanfare() {
      const ctx = this.unlock();
      if (!ctx) return;
      const t = ctx.currentTime;
      [['C5', 0], ['E5', 0.12], ['G5', 0.24], ['C6', 0.38]].forEach((n) => {
        this.tone(freq(n[0]), t + n[1], 0.55, 0.1, 'triangle');
      });
      this.tone(freq('G4'), t, 0.9, 0.05, 'sine');
    },
    tick() {
      const ctx = this.unlock();
      if (!ctx) return;
      this.tone(1200, ctx.currentTime, 0.03, 0.035, 'square');
    }
  };

  window.Snd = Snd;

  /* 음이름 변환은 앱에서도 쓸 수 있게 내보냄 */
  window.noteFreq = freq;
})();
