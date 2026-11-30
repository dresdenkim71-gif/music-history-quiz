/* ============================================================
   음악사 탐험대 — 미니게임 3종
   ============================================================ */
(function () {
  'use strict';

  const APP = () => window.APP;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const starsText = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  const LOCK_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/></svg>';
const initials = (name) => String(name).replace(/\s+/g, '').slice(0, 2);
  const figById = (id) => (window.COMPOSERS || []).find((f) => f.id === id);

  const play = () => $('#play-wrap');
  const setHead = (title, sub) => {
    $('#play-title').textContent = title;
    $('#play-sub').textContent = sub || '';
  };

  const MG = {
    timers: [],
    later(fn, ms) { const id = setTimeout(() => { fn(); }, ms); this.timers.push(id); return id; },
    clearTimers() { this.timers.forEach((id) => clearTimeout(id)); this.timers = []; },

    totalFigs: 24,

    figureCount() { return APP().figures.filter(APP().figOpen).length; },
    totalGameStars() { return (window.GAMES || []).reduce((a, g) => a + ((APP().S().games[g.id]) || 0), 0); },
    gameStars(id) { return APP().S().games[id] || 0; },
    gameOpen(g) { return (APP().S().stars[g.afterEra] || 0) > 0; },

    renderMapBits() {},

    init() { /* 각 게임은 열릴 때 스스로 그립니다 */ },

    openHub() {
      this.clearTimers();
      APP().show('scr-play');
      setHead('미니게임', '놀이로 되새기는 음악사');
      const ps = $('#play-stars');
      if (ps) ps.textContent = this.totalGameStars();
      play().innerHTML =
        '<div class="play-intro">' +
          '<h2>세 가지 놀이</h2>' +
          '<p>시대를 통과하면 미니게임이 열립니다. 이기면 도감의 작곡가 카드가 더 열려요.</p>' +
        '</div>' +
        '<div class="game-list">' + window.GAMES.map((g) => {
          const open = this.gameOpen(g);
          const st = this.gameStars(g.id);
          return '<button class="gcard ' + (open ? '' : 'lock') + '" data-mg-open="' + g.id + '">' +
            '<span class="gc-ico">' + g.icon + '</span>' +
            '<span class="gc-body"><b>' + esc(g.name) + '</b><small>' + esc(g.tagline) + '</small>' +
              '<i class="gc-meta">' + (open ? (st ? starsText(st) : g.desc) : g.afterEra + '시대를 통과하면 열려요') + '</i></span>' +
            '<span class="gc-star">' + (open ? starsText(st) : LOCK_ICON) + '</span>' +
          '</button>';
        }).join('') + '</div>' +
        '<p class="play-note">소리는 기기 음량과 무음 모드의 영향을 받습니다. 설정에서 효과음을 끌 수 있어요.</p>';
    },

    openGame(id) {
      const g = (window.GAMES || []).find((x) => x.id === id);
      if (!g) return;
      if (!this.gameOpen(g)) { APP().toast(g.afterEra + '시대를 통과하면 열립니다.'); return; }
      APP().show('scr-play');
      this.clearTimers();
      if (id === 'match') this.startMatch();
      else if (id === 'melody') this.startMelody();
      else if (id === 'order') this.startOrder();
    },

    /* ---------- 결과 카드 ---------- */
    finish(gid, stars, msg) {
      const g = window.GAMES.find((x) => x.id === gid);
      if (stars > 0) APP().setGameStars(gid, stars);
      if (stars >= 3) Snd.fanfare();
      const figs = (g.figs || []).map(figById).filter(Boolean);
      play().innerHTML =
        '<div class="gresult">' +
          '<p class="gr-kicker">' + esc(g.name) + '</p>' +
          '<h2>' + (stars > 0 ? '해냈어요!' : '조금만 더!') + '</h2>' +
          '<div class="gr-stars">' + [0, 1, 2].map((i) => '<i class="' + (i < stars ? 'on' : '') + '">★</i>').join('') + '</div>' +
          '<p class="gr-msg">' + esc(msg) + '</p>' +
          (stars > 0 && figs.length
            ? '<div class="gr-figs"><span>새로 열린 작곡가 카드</span><div class="gr-figrow">' + figs.map((f) =>
                '<button class="rf-card" data-fig="' + f.id + '"><b>' + esc(initials(f.name)) + '</b><i>' + esc(f.name) + '</i><small>' + esc(f.ach) + '</small></button>'
              ).join('') + '</div></div>'
            : '') +
          '<div class="gr-actions">' +
            '<button class="btn gold" data-mg-retry="' + gid + '">다시 하기</button>' +
            '<button class="btn line" data-mg-hub="1">미니게임 목록</button>' +
            '<button class="btn ghost" data-mg-map="1">지도로</button>' +
          '</div>' +
        '</div>';
      setHead(g.short, starsText(stars));
      const ps = $('#play-stars');
      if (ps) ps.textContent = this.totalGameStars();
      if (stars > 0) [0, 1, 2].forEach((i) => { if (i < stars) this.later(() => Snd.star(i), 200 + i * 220); });
      APP().renderHome(); APP().renderFigures();
    },

    /* ============================================================
       1. 작곡가–시대 짝맞추기 (기억 카드)
       ============================================================ */
    startMatch() {
      const pairs = window.MATCH_PAIRS;
      const cards = [];
      pairs.forEach((p) => {
        const f = figById(p.fig);
        cards.push({ pair: p.fig, kind: 'fig', label: initials(f.name), sub: '', name: f.name });
      });
      pairs.forEach((p) => {
        cards.push({ pair: p.fig, kind: 'era', label: p.eraName, sub: p.era + '시대', name: p.eraName });
      });
      shuffle(cards);
      this.match = { cards, open: [], matched: 0, flips: 0, lock: false };

      setHead('작곡가–시대 짝맞추기', '뒤집은 횟수 0');
      play().innerHTML =
        '<div class="game-top"><p class="game-desc">카드를 한 장씩 뒤집어 작곡가와 시대를 짝지어 보세요. 여섯 쌍을 모두 맞히면 이깁니다.</p>' +
        '<p class="game-stat">뒤집은 횟수 <b id="mg-flips">0</b> · 맞힌 짝 <b id="mg-pairs">0</b> / 6</p></div>' +
        '<div class="mem-grid" id="mem-grid">' + cards.map((c, i) =>
          '<button class="mcard" data-mi="' + i + '" aria-label="카드 ' + (i + 1) + '"><span class="mc-inner"><span class="mc-back">♪</span><span class="mc-face"></span></span></button>'
        ).join('') + '</div>' +
        '<p class="play-note">작곡가 카드는 이름의 첫 글자로 표시됩니다.</p>';
    },

    tapMatch(btn) {
      const m = this.match;
      if (!m || m.lock) return;
      const i = +btn.dataset.mi;
      if (btn.classList.contains('flip') || btn.classList.contains('done')) return;
      if (m.open.length >= 2) return;
      const c = m.cards[i];
      btn.classList.add('flip');
      $('.mc-face', btn).innerHTML = c.kind === 'fig'
        ? '<b class="mc-med">' + esc(c.label) + '</b><i>' + esc(c.name) + '</i>'
        : '<b class="mc-era">' + esc(c.label) + '</b><i>' + esc(c.sub) + '</i>';
      if (c.kind === 'era') btn.classList.add('is-era');
      Snd.click();
      m.open.push(i);

      if (m.open.length === 2) {
        m.flips++;
        const [a, b] = m.open;
        const A = m.cards[a], B = m.cards[b];
        if (A.pair === B.pair) {
          this.later(() => {
            $$('#mem-grid .mcard').forEach((el, k) => { if (k === a || k === b) el.classList.add('done'); });
            m.open = [];
            m.matched++;
            Snd.correct();
            $('#mg-pairs').textContent = m.matched;
            $('#mg-flips').textContent = m.flips;
            setHead('작곡가–시대 짝맞추기', '뒤집은 횟수 ' + m.flips);
            if (m.matched >= 6) {
              const stars = m.flips <= 12 ? 3 : m.flips <= 17 ? 2 : 1;
              this.later(() => this.finish('match', stars, m.flips + '번 만에 여섯 쌍을 모두 맞혔어요. 작곡가 카드 여섯 장이 도감에 들어옵니다.'), 420);
            }
          }, 260);
        } else {
          m.lock = true;
          this.later(() => {
            $$('#mem-grid .mcard').forEach((el, k) => {
              if (k === a || k === b) {
                el.classList.remove('flip', 'is-era');
                $('.mc-face', el).innerHTML = '';
              }
            });
            m.open = [];
            m.lock = false;
          }, 780);
          this.later(() => { $('#mg-flips').textContent = m.flips; }, 10);
          Snd.wrong();
        }
        $('#mg-flips').textContent = m.flips;
      }
    },

    /* ============================================================
       2. 선율 듣고 맞히기
       ============================================================ */
    startMelody() {
      const pool = shuffle(window.MELODY_Q.slice()).slice(0, 12);
      this.mel = { qs: pool, i: 0, correct: 0, streak: 0, answered: false };
      setHead('선율 듣고 맞히기', '0 / 12');
      play().innerHTML =
        '<div class="game-top"><p class="game-desc">대표 선율을 짧게 단순화해 들려드립니다. 작곡가를 골라 보세요. 12문제 가운데 10문제 이상 맞히면 별 세 개!</p>' +
        '<p class="game-stat">맞힌 문제 <b id="mel-score">0</b> / 12 · 연속 <b id="mel-streak">0</b></p></div>' +
        '<div class="mel-card" id="mel-card"></div>';
      this.melStep();
    },

    melStep() {
      const m = this.mel;
      const card = $('#mel-card');
      if (!card) return;
      if (m.i >= m.qs.length) {
        const n = m.correct;
        const stars = n >= 10 ? 3 : n >= 7 ? 2 : n >= 4 ? 1 : 0;
        this.finish('melody', stars, n + '문제를 맞혔어요. ' + (stars === 3 ? '대표 선율을 귀에 새겼습니다!' : '다시 들으며 귀를 길러 보세요.'));
        return;
      }
      const q = m.qs[m.i];
      const mo = window.MOTIFS[q.motif];
      m.answered = false;
      setHead('선율 듣고 맞히기', (m.i + 1) + ' / 12');
      card.innerHTML =
        '<p class="mel-no">' + (m.i + 1) + '번째 선율</p>' +
        '<button class="mel-play" id="mel-play" aria-label="선율 듣기"><span class="mp-ring"></span><span class="mp-note">♪</span></button>' +
        '<p class="mel-q">이 선율의 작곡가는 누구일까요?</p>' +
        '<div class="mel-opts">' + q.options.map((o, k) =>
          '<button class="mel-opt" data-k="' + k + '">' + esc(o) + '</button>'
        ).join('') + '</div>' +
        '<p class="mel-hint" id="mel-hint">단순화한 모티프라 실제 연주와 조금 다를 수 있어요.</p>';
      this.later(() => Snd.motif(q.motif), 320);
    },

    tapMelody(btn) {
      const m = this.mel;
      if (!m || m.answered) return;
      const q = m.qs[m.i];
      const k = +btn.dataset.k;
      m.answered = true;
      const opts = $$('#mel-card .mel-opt');
      opts.forEach((b, i) => {
        b.classList.add('done');
        if (i === q.answer) b.classList.add('right');
      });
      if (k === q.answer) {
        m.correct++; m.streak++;
        Snd.correct();
        $('#mel-hint').textContent = '정답! ' + (window.MOTIFS[q.motif].title) + ' · ' + (window.MOTIFS[q.motif].composer);
      } else {
        m.streak = 0;
        btn.classList.add('wrong');
        Snd.wrong();
        $('#mel-hint').textContent = '아쉽지만 괜찮아요. 이 선율은 ' + (window.MOTIFS[q.motif].composer) + '의 ' + (window.MOTIFS[q.motif].title) + '입니다.';
      }
      $('#mel-score').textContent = m.correct;
      $('#mel-streak').textContent = m.streak;
      m.i++;
      this.later(() => this.melStep(), 1500);
    },

    /* ============================================================
       3. 연대기 줄 세우기
       ============================================================ */
    startOrder() {
      const sets = shuffle(window.ORDER_SETS.slice());
      this.ord = { sets, round: 0, attempts: 0, placed: [] };
      setHead('연대기 줄 세우기', '1 / 3');
      play().innerHTML =
        '<div class="game-top"><p class="game-desc">네 가지 작품을 먼저 나온 것부터 차례로 담아 보세요. 세 판을 모두 맞히면 이깁니다.</p>' +
        '<p class="game-stat">판 <b id="ord-round">1</b> / 3 · 시도 <b id="ord-try">0</b>회</p></div>' +
        '<div class="ord-card" id="ord-card"></div>';
      this.ordRound();
    },

    ordRound() {
      const o = this.ord;
      if (o.round >= o.sets.length) {
        const stars = o.attempts <= 3 ? 3 : o.attempts <= 5 ? 2 : 1;
        this.finish('order', stars, '세 판을 모두 맞혔어요. 시도 ' + o.attempts + '회. 시간의 길이 밝아졌습니다.');
        return;
      }
      const set = o.sets[o.round];
      o.placed = [];
      const items = shuffle(set.items.slice());
      setHead('연대기 줄 세우기', (o.round + 1) + ' / 3');
      $('#ord-round').textContent = o.round + 1;
      $('#ord-try').textContent = o.attempts;
      $('#ord-card').innerHTML =
        '<h3 class="ord-title">' + esc(set.title) + '</h3>' +
        '<div class="slot-list" id="ord-slots">' + set.items.map((_, k) =>
          '<div class="slot" data-oslot="' + k + '"><span class="sn">' + (k + 1) + '</span><span class="sl-txt">여기에 놓기</span></div>'
        ).join('') + '</div>' +
        '<div class="pool" id="ord-pool">' + items.map((it) =>
          '<button data-oitem="' + esc(it.t) + '">' + esc(it.t) + '</button>'
        ).join('') + '</div>' +
        '<div class="order-tools"><button class="link" id="ord-reset">처음부터</button></div>';
    },

    tapOrderPool(btn) {
      const o = this.ord;
      if (!o) return;
      const item = btn.dataset.oitem;
      if (!item || btn.disabled) return;
      const empty = $$('#ord-slots .slot').find((s) => !s.dataset.filled);
      if (!empty) return;
      empty.dataset.filled = item;
      $('.sl-txt', empty).textContent = item;
      empty.classList.add('filled');
      btn.disabled = true; btn.classList.add('used');
      o.placed.push(item);
      Snd.click();
      if (o.placed.length === 4) this.later(() => this.checkOrder(), 260);
    },

    tapOrderSlot(slot) {
      const o = this.ord;
      if (!o || !slot.dataset.filled) return;
      const item = slot.dataset.filled;
      delete slot.dataset.filled;
      $('.sl-txt', slot).textContent = '여기에 놓기';
      slot.classList.remove('filled');
      const b = $$('#ord-pool button').find((x) => x.dataset.oitem === item);
      if (b) { b.disabled = false; b.classList.remove('used'); }
      o.placed = o.placed.filter((x) => x !== item);
      Snd.click();
    },

    checkOrder() {
      const o = this.ord;
      const set = o.sets[o.round];
      const correct = set.items.map((i) => i.t);
      const ok = o.placed.join('|') === correct.join('|');
      o.attempts++;
      $('#ord-try').textContent = o.attempts;
      if (ok) {
        $$('#ord-slots .slot').forEach((s) => s.classList.add('right'));
        Snd.correct();
        const note = document.createElement('p');
        note.className = 'ord-note';
        note.innerHTML = '✓ ' + esc(set.items.map((i) => i.yr).join(' → ')) + '<br><span>' + esc(set.note) + '</span>';
        $('#ord-card').appendChild(note);
        o.round++;
        this.later(() => this.ordRound(), 2100);
      } else {
        $$('#ord-slots .slot').forEach((s) => s.classList.add('wrong'));
        Snd.wrong();
        APP().toast('순서가 조금 달라요. 다시 놓아 보세요.');
        this.later(() => {
          $$('#ord-slots .slot').forEach((s) => {
            delete s.dataset.filled;
            s.classList.remove('filled', 'wrong');
            $('.sl-txt', s).textContent = '여기에 놓기';
          });
          $$('#ord-pool button').forEach((b) => { b.disabled = false; b.classList.remove('used'); });
          o.placed = [];
        }, 700);
      }
    }
  };

  window.MG = MG;

  /* ---------------- 게임 화면 이벤트 ---------------- */
  function onClick(ev) {
    const t = ev.target.closest ? ev.target.closest('button') : null;
    if (!t) return;
    if (t.dataset.mgOpen) { MG.openGame(t.dataset.mgOpen); return; }
    if (t.dataset.mgRetry) { MG.openGame(t.dataset.mgRetry); return; }
    if (t.dataset.mgHub) { MG.openHub(); return; }
    if (t.dataset.mgMap) { MG.clearTimers(); APP().show('scr-map'); APP().renderMap(); return; }
    if (t.id === 'mg-home') { MG.clearTimers(); APP().show('scr-home'); APP().renderHome(); return; }
    if (t.id === 'mg-hub') { MG.clearTimers(); APP().show('scr-map'); APP().renderMap(); return; }

    if (t.classList.contains('mcard')) { MG.tapMatch(t); return; }
    if (t.id === 'mel-play') { const m = MG.mel; if (m) Snd.motif(m.qs[m.i].motif); return; }
    if (t.classList.contains('mel-opt')) { MG.tapMelody(t); return; }
    if (t.hasAttribute('data-oitem')) { MG.tapOrderPool(t); return; }
    if (t.dataset.oslot != null) { MG.tapOrderSlot(t); return; }
    if (t.id === 'ord-reset') { MG.ordRound(); return; }
  }

  /* #play-wrap 은 app.js 가 화면을 보여 준 뒤에도 남아 있으므로 여기서 한 번만 연결 */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => $('#play-wrap').addEventListener('click', onClick));
  } else {
    const wrap = $('#play-wrap');
    if (wrap) wrap.addEventListener('click', onClick);
  }
})();
