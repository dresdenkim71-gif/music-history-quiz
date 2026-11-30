/* ============================================================
   음악사 탐험대 — 앱 엔진
   ============================================================ */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const ERAS = window.ERAS;
  const FIGURES = window.COMPOSERS;
  const byId = (id) => ERAS.find((e) => e.id === id);
  const figById = (id) => FIGURES.find((f) => f.id === id);
  const starsText = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* 콘솔 오류 수집 — 검증용(화면에는 나오지 않음) */
  window.__APP_ERRORS = window.__APP_ERRORS || [];
  window.addEventListener('error', (e) => {
    window.__APP_ERRORS.push(String((e && e.message) || e));
  });

  /* ---------------- 저장 ---------------- */
  const KEY = 'music-history-quiz-v1';
  const DEF = { v: 1, stars: {}, seen: {}, story: {}, games: {}, sound: true, voice: true, best: {} };
  let S = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          v: 1,
          stars: p.stars || {},
          seen: p.seen || {},
          story: p.story || {},
          games: p.games || {},
          sound: p.sound !== false,
          voice: p.voice !== false,
          best: p.best || {}
        };
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEF));
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  }

  const totalStars = () => ERAS.reduce((a, e) => a + (S.stars[e.id] || 0), 0);
  const clearedCount = () => ERAS.filter((e) => (S.stars[e.id] || 0) > 0).length;
  const unlocked = (id) => id === 1 || (S.stars[id - 1] || 0) > 0;
  function nextToPlay() {
    for (const e of ERAS) if (!S.stars[e.id]) return e;
    return ERAS[ERAS.length - 1];
  }
  const figOpen = (f) => {
    if (!f) return false;
    if (f.by === 'era') return (S.stars[f.era] || 0) > 0;
    const gid = String(f.by).split(':')[1];
    return (S.games[gid] || 0) > 0;
  };
  const openFigs = () => FIGURES.filter(figOpen);

  /* ---------------- 화면 ---------------- */
  let current = 'scr-home';
  function show(id) {
    current = id;
    $$('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
    document.body.classList.remove('locked');
    window.scrollTo(0, 0);
  }

  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('on'), 2200);
  }

  function starsRow(n) {
    let out = '';
    for (let i = 0; i < 3; i++) out += '<i class="' + (i < n ? 'on' : '') + '">★</i>';
    return out;
  }

  /* ---------------- 홈 ---------------- */
  function renderHome() {
    const cleared = clearedCount();
    const start = $('#btn-start');
    if (start) start.textContent = cleared ? '이어서 탐험하기' : '탐험 시작하기';
    const stat = $('#home-stats');
    if (stat) {
      stat.innerHTML =
        '<span>모은 별 <b>' + totalStars() + '</b> / 24</span>' +
        '<span>명곡·악기 <b>' + cleared + '</b> / 8</span>' +
        '<span>작곡가 <b>' + openFigs().length + '</b> / 24</span>' +
        '<span>게임 별 <b>' + window.MG.totalGameStars() + '</b> / 9</span>' +
        (cleared ? '<span>다음은 <b>' + esc(nextToPlay().title) + '</b></span>' : '<span>첫 시대부터 시작해요</span>');
    }
    const rail = $('#rail');
    if (rail) {
      rail.innerHTML = ERAS.map((e) => {
        const open = unlocked(e.id);
        const st = S.stars[e.id] || 0;
        return '<li class="' + (open ? '' : 'locked') + '">' +
          '<button data-era="' + e.id + '" style="--accent:' + e.accent + '">' +
            '<span class="r-no">' + (open ? e.id : LOCK_ICON) + '</span>' +
            '<span class="r-txt"><b>' + esc(e.title) + '</b><small>' + esc(e.period) + ' · ' + esc(e.tagline) + '</small></span>' +
            '<span class="r-star">' + (open ? (st ? starsText(st) : '도전 전') : '잠김') + '</span>' +
          '</button></li>';
      }).join('');
    }
  }

  /* ---------------- 지도 ---------------- */
  const NODE_POS = [[50, 8], [28, 20.5], [64, 31], [36, 42], [66, 52], [38, 62.5], [64, 73], [41, 83]];

  const LOCK_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/></svg>';

  function routePath() {
    const pts = ERAS.map((e) => NODE_POS[e.id - 1]);
    let d = 'M' + pts[0][0] * 10 + ',' + pts[0][1] * 15;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const dx = (b[0] - a[0]) * 10;
      d += 'C' + (a[0] * 10 + dx * 0.5) + ',' + a[1] * 15 + ' ' + (b[0] * 10 - dx * 0.5) + ',' + b[1] * 15 + ' ' + b[0] * 10 + ',' + b[1] * 15;
    }
    return '<svg viewBox="0 0 1000 1500" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="' + d + '" fill="none" stroke="#fff8e6" stroke-width="16" stroke-linecap="round" opacity=".45"/>' +
      '<path d="' + d + '" fill="none" stroke="#7a5a22" stroke-width="5" stroke-dasharray="12 14" stroke-linecap="round" opacity=".55"/>' +
      '<path d="' + d + '" fill="none" stroke="#fff1c9" stroke-width="2" stroke-dasharray="2 22" stroke-linecap="round" opacity=".9"/>' +
    '</svg>';
  }

  function renderMap() {
    const route = $('#map-route');
    if (route) route.innerHTML = routePath();
    $('#map-progress').textContent = clearedCount() + ' / 8 시대';
    $('#map-stars').textContent = totalStars();
    const nodes = $('#nodes');
    nodes.innerHTML = ERAS.map((e) => {
      const open = unlocked(e.id);
      const st = S.stars[e.id] || 0;
      const p = NODE_POS[e.id - 1];
      const side = p[0] < 46 ? 'side-r' : p[0] > 54 ? 'side-l' : 'side-c';
      return '<button class="node ' + side + ' ' + (open ? 'open' : 'lock') + (st ? ' done' : '') + '" data-era="' + e.id + '" ' +
        'style="left:' + p[0] + '%;top:' + p[1] + '%;--accent:' + e.accent + '" aria-label="' + esc(e.id + '시대 ' + e.title + (open ? '' : ' 잠김')) + '">' +
        '<span class="n-dot"><b>' + (open ? e.id : LOCK_ICON) + '</b></span>' +
        '<span class="n-label"><b>' + esc(e.title) + '</b><small>' + esc(e.period) + '</small>' +
        '<i class="n-star">' + (st ? starsText(st) : (open ? '도전 전' : '앞 시대 통과')) + '</i></span>' +
      '</button>';
    }).join('');

    const mini = $('#mini-book');
    if (mini) {
      mini.innerHTML = ERAS.map((e) => {
        const on = (S.stars[e.id] || 0) > 0;
        return '<i class="' + (on ? 'on' : '') + '" title="' + esc(e.treasure.name) + '">' +
          (on ? window.ART_SVG[e.treasure.icon] : '<span>' + e.id + '</span>') + '</i>';
      }).join('');
      $('#side-book-count').textContent = clearedCount() + ' / 8';
    }
    renderGameBar();
  }

  function renderGameBar() {
    const bar = $('#mg-bar');
    if (!bar) return;
    bar.innerHTML = window.GAMES.map((g) => {
      const open = (S.stars[g.afterEra] || 0) > 0;
      const st = S.games[g.id] || 0;
      return '<button class="mg-chip ' + (open ? '' : 'lock') + '" data-game="' + g.id + '">' +
        '<span class="mg-ico">' + g.icon + '</span>' +
        '<span class="mg-txt"><b>' + esc(g.short) + '</b><small>' + (open ? (st ? starsText(st) : '도전해 보세요') : g.afterEra + '시대를 통과하면 열려요') + '</small></span>' +
        (open ? '' : '<span class="mg-lock">' + LOCK_ICON + '</span>') +
      '</button>';
    }).join('');
  }

  /* ---------------- 시대 시트 ---------------- */
  let sheetEra = null;
  function openSheet(id) {
    const e = byId(id);
    if (!e) return;
    sheetEra = e;
    const open = unlocked(id);
    const st = S.stars[id] || 0;
    $('#sheet-no').textContent = id + '시대';
    $('#sheet-years').textContent = e.period;
    $('#sheet-title').textContent = e.title;
    $('#sheet-sum').textContent = e.summary;
    $('#sheet-chips').innerHTML = e.keywords.map((k) => '<span>' + esc(k) + '</span>').join('');
    $('#sheet-state').innerHTML = !open
      ? '🔒 아직 잠긴 시대예요. 앞 시대의 퀴즈를 통과하면 열립니다.'
      : st
        ? '획득한 별 <b>' + starsText(st) + '</b> · 다시 풀면 더 많은 별을 모을 수 있어요.'
        : '아직 도전하지 않았어요. 이야기를 먼저 만나 볼까요?';
    const bStory = $('#sheet-story'), bQuiz = $('#sheet-quiz');
    bStory.disabled = !open; bQuiz.disabled = !open;
    bStory.classList.toggle('dim', !open);
    bQuiz.classList.toggle('dim', !open);
    bStory.textContent = S.story[id] ? '이야기 다시 보기' : '이야기 보기';
    bQuiz.textContent = st ? '퀴즈 다시 풀기' : '퀴즈 풀기';
    const sheet = $('#sheet');
    sheet.hidden = false;
    document.body.classList.add('locked');
    const body = $('.sheet-body', sheet);
    if (body) body.style.setProperty('--accent', e.accent);
  }
  function closeSheet() {
    const s = $('#sheet');
    if (s) s.hidden = true;
    document.body.classList.remove('locked');
    sheetEra = null;
  }

  /* ---------------- 이야기 ---------------- */
  const Story = { era: null, i: 0 };
  function openStory(id) {
    const e = byId(id);
    if (!e || !unlocked(id)) return;
    Story.era = e; Story.i = 0;
    closeSheet();
    show('scr-story');
    renderStory();
    S.story[id] = true;
    save();
  }
  function renderStory() {
    const e = Story.era;
    if (!e) return;
    const panel = e.story[Story.i];
    $('#story-era').textContent = e.id + '시대 · ' + e.title;
    $('#story-step').textContent = (Story.i + 1) + ' / ' + e.story.length;
    $('#story-img').src = e.img;
    $('#story-img').alt = e.title + ' 시대를 그린 그림';
    $('#story-title').textContent = panel.h;
    $('#story-text').textContent = panel.p;
    $('#story-kicker').textContent = e.period;
    $('#story-dots').innerHTML = e.story.map((_, k) => '<i class="' + (k === Story.i ? 'on' : '') + '"></i>').join('');
    const last = Story.i >= e.story.length - 1;
    $('#story-next').textContent = last ? '퀴즈 풀기' : '다음 장면';
    $('#story-next').classList.toggle('gold', last);
    $('#story-next').classList.toggle('line', !last);
    const back = $('#story-back');
    back.setAttribute('aria-label', Story.i === 0 ? '지도로' : '이전 장면');
    if (e.treasure) {
      $('#story-treasure').innerHTML = '<span class="st-label">이 시대의 소장품</span>' +
        '<span class="st-art" style="--accent:' + e.accent + '">' + window.ART_SVG[e.treasure.icon] + '</span>' +
        '<span class="st-copy"><b>' + esc(e.treasure.name) + '</b><small>' + esc(e.treasure.sub) + '</small></span>';
    }
  }
  function storyNext() {
    const e = Story.era;
    if (!e) return;
    if (Story.i >= e.story.length - 1) { startQuiz(e.id); return; }
    Story.i++;
    renderStory();
    Snd.click();
  }
  function storyBack() {
    if (Story.i === 0) { show('scr-map'); renderMap(); return; }
    Story.i--;
    renderStory();
  }

  /* ---------------- 퀴즈 ---------------- */
  const Quiz = { era: null, i: 0, mistakes: 0, answered: false, sel: null, match: null, order: [] };

  function startQuiz(id) {
    const e = byId(id);
    if (!e || !unlocked(id)) return;
    Quiz.era = e; Quiz.i = 0; Quiz.mistakes = 0;
    S.seen[id] = true; save();
    closeSheet();
    show('scr-quiz');
    renderQuestion();
  }

  const TYPE_LABEL = { choice: '핵심 퀴즈', ox: 'OX 퀴즈', order: '순서 맞추기', match: '짝짓기' };

  function renderQuestion() {
    const e = Quiz.era, q = e.quiz[Quiz.i];
    Quiz.answered = false; Quiz.sel = null; Quiz.match = null; Quiz.order = []; Quiz.err = false;
    $('#quiz-era').textContent = e.title;
    $('#quiz-step').textContent = (Quiz.i + 1) + ' / ' + e.quiz.length;
    $('#quiz-stars').textContent = starsText(Quiz.mistakes === 0 ? 3 : Quiz.mistakes <= 2 ? 2 : 1);
    $('#quiz-bar').style.width = (Quiz.i / e.quiz.length * 100) + '%';
    $('#q-count').textContent = (Quiz.i + 1) + '번 문제';
    $('#q-text').textContent = q.q;
    const tag = $('#q-tag');
    tag.className = 'q-tag t-' + q.type;
    tag.textContent = TYPE_LABEL[q.type] || '퀴즈';
    const body = $('#q-body');
    body.innerHTML = '';
    const fb = $('#feedback');
    fb.hidden = true; fb.className = 'feedback';

    if (q.type === 'choice') {
      body.innerHTML = q.options.map((o, k) =>
        '<button class="opt" data-k="' + k + '"><span class="k">' + '가나다라'[k] + '</span><span class="o-txt">' + esc(o) + '</span></button>'
      ).join('');
    }

    if (q.type === 'ox') {
      body.innerHTML = '<div class="ox-row">' +
        '<button class="ox-btn" data-v="1"><b>O</b><small>맞아요</small></button>' +
        '<button class="ox-btn" data-v="0"><b>X</b><small>틀려요</small></button>' +
      '</div><p class="hint-line">문장이 맞으면 O, 틀리면 X를 눌러 주세요.</p>';
    }

    if (q.type === 'order') {
      Quiz.pool = shuffle(q.items.slice());
      if (Quiz.pool.join('|') === q.items.join('|')) Quiz.pool.reverse();
      body.innerHTML =
        '<p class="hint-line">먼저 일어난 일부터 차례대로 담아 보세요.</p>' +
        '<div class="slot-list" id="slots">' + q.items.map((_, k) =>
          '<div class="slot" data-slot="' + k + '"><span class="sn">' + (k + 1) + '</span><span class="sl-txt">여기에 놓기</span></div>'
        ).join('') + '</div>' +
        '<div class="pool" id="pool">' + Quiz.pool.map((it) =>
          '<button data-item="' + esc(it) + '">' + esc(it) + '</button>'
        ).join('') + '</div>' +
        '<div class="order-tools"><button class="link" id="order-reset">처음부터</button></div>' +
        '<p class="hint-line dim">담은 것을 다시 누르면 뺄 수 있어요.</p>';
    }

    if (q.type === 'match') {
      const lefts = q.pairs.map((p) => p[0]);
      const rights = shuffle(q.pairs.map((p, k) => ({ t: p[1], k })));
      Quiz.match = { sel: null, done: 0, pairs: q.pairs, right: rights };
      body.innerHTML =
        '<p class="hint-line">왼쪽을 누른 뒤, 알맞은 오른쪽을 눌러 짝을 지어 보세요.</p>' +
        '<div class="match-board">' +
          '<div class="mcol">' + lefts.map((t, k) =>
            '<button class="mcell left" data-side="L" data-k="' + k + '">' + esc(t) + '</button>'
          ).join('') + '</div>' +
          '<div class="mcol">' + rights.map((r) =>
            '<button class="mcell" data-side="R" data-k="' + r.k + '">' + esc(r.t) + '</button>'
          ).join('') + '</div>' +
        '</div>' +
        '<p class="match-msg" id="match-msg">' + q.pairs.length + '쌍을 모두 맞히면 다음 문제로 넘어갈 수 있어요.</p>';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function markError() {
    if (Quiz.err) return;
    Quiz.err = true;
    Quiz.mistakes++;
    $('#quiz-stars').textContent = starsText(Quiz.mistakes === 0 ? 3 : Quiz.mistakes <= 2 ? 2 : 1);
  }

  function answerText(q) {
    if (q.type === 'choice') return '정답: ' + q.options[q.answer];
    if (q.type === 'ox') return '정답: ' + (q.answer ? 'O (맞아요)' : 'X (틀려요)');
    if (q.type === 'order') return '정답 순서: ' + q.items.join(' → ');
    if (q.type === 'match') return '짝: ' + q.pairs.map((p) => p[0] + ' — ' + p[1]).join(' / ');
    return '';
  }

  function judge(ok) {
    if (Quiz.answered) return;
    Quiz.answered = true;
    if (!ok) markError();
    const q = Quiz.era.quiz[Quiz.i];
    const fb = $('#feedback');
    fb.hidden = false;
    fb.className = 'feedback ' + (ok ? 'good' : 'bad');
    $('#fb-mark').textContent = ok ? '✓' : '!';
    $('#fb-title').textContent = ok ? '정답이에요!' : '아쉽지만 괜찮아요';
    $('#fb-answer').textContent = answerText(q);
    $('#fb-explain').textContent = q.explain;
    $('#btn-next').textContent = Quiz.i + 1 >= Quiz.era.quiz.length ? '결과 보기' : '다음 문제';
    $('#quiz-bar').style.width = ((Quiz.i + 1) / Quiz.era.quiz.length * 100) + '%';
    if (ok) Snd.correct(); else Snd.wrong();
    requestAnimationFrame(() => {
      const r = fb.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 12) fb.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
  }

  function nextQuestion() {
    if (Quiz.i + 1 >= Quiz.era.quiz.length) return finishQuiz();
    Quiz.i++;
    renderQuestion();
  }

  function finishQuiz() {
    const e = Quiz.era;
    const stars = Quiz.mistakes === 0 ? 3 : Quiz.mistakes <= 2 ? 2 : 1;
    const prev = S.stars[e.id] || 0;
    S.stars[e.id] = Math.max(prev, stars);
    S.seen[e.id] = true;
    save();
    renderResult(e, stars, prev);
  }

  function renderResult(e, stars, prev) {
    show('scr-result');
    $('#result-era').textContent = e.id + '시대 · ' + e.title;
    const bs = $('#big-stars');
    bs.innerHTML = '<i>★</i><i>★</i><i>★</i>';
    Array.prototype.forEach.call(bs.children, (el, k) => {
      setTimeout(() => {
        if (k < stars) { el.classList.add('on'); Snd.star(k); }
      }, 240 + k * 260);
    });
    $('#result-line').textContent =
      stars === 3 ? '한 문제도 틀리지 않았어요. 이 시대를 완벽하게 지나왔습니다!' :
      stars === 2 ? '거의 다 맞혔어요. 틀린 문제의 해설을 다시 읽어 보면 더 좋아요.' :
      '끝까지 풀어냈어요. 해설을 읽고 다시 도전하면 별을 더 모을 수 있어요.';
    const art = e.treasure;
    $('#reward-art').innerHTML = window.ART_SVG[art.icon];
    $('#reward-name').textContent = art.name;
    $('#reward-desc').textContent = art.desc;
    const nextEra = byId(e.id + 1);
    const nb = $('#btn-next-era');
    if (nextEra) {
      nb.textContent = '다음 시대 · ' + nextEra.title;
      nb.disabled = false; nb.classList.remove('dim');
    } else {
      nb.textContent = '여덟 시대를 모두 지나왔어요';
      nb.disabled = true; nb.classList.add('dim');
    }
    $('#result-note').textContent = prev
      ? '이전 최고 기록 ' + starsText(prev) + ' · 이번 기록 ' + starsText(stars)
      : art.name + ', 도감에 잘 넣어 두었어요.';

    const rf = $('#result-fig');
    const figs = FIGURES.filter((f) => f.by === 'era' && f.era === e.id);
    if (figs.length) {
      rf.hidden = false;
      rf.innerHTML = '<span class="rf-label">새 작곡가 카드가 열렸어요</span>' +
        '<span class="rf-row">' + figs.map((f) =>
          '<button class="rf-card" data-fig="' + f.id + '"><b>' + esc(initials(f.name)) + '</b><i>' + esc(f.name) + '</i><small>' + esc(f.ach) + '</small></button>'
        ).join('') + '</span>';
    } else {
      rf.hidden = true;
    }
    if (stars === 3) Snd.fanfare();
  }

  /* ---------------- 명곡·악기 도감 ---------------- */
  function renderBook() {
    const bd = $('#bdetail');
    if (bd) { bd.hidden = true; bd.innerHTML = ''; }
    $('#book-count').textContent = clearedCount() + ' / 8';
    $('#book-stars').textContent = totalStars();
    $('#book-grid').innerHTML = ERAS.map((e) => {
      const on = (S.stars[e.id] || 0) > 0;
      return '<button class="bcard ' + (on ? 'open' : 'lock') + '" data-era="' + e.id + '" style="--accent:' + e.accent + '">' +
        '<span class="no">' + e.id + '시대</span>' +
        '<span class="ic">' + window.ART_SVG[e.treasure.icon] + '</span>' +
        '<b>' + (on ? esc(e.treasure.name) : esc(e.title) + '의 소장품') + '</b>' +
        '<small>' + (on ? esc(e.treasure.sub) : '이 시대를 통과하면 열려요') + '</small>' +
        '<span class="bc-desc">' + (on ? esc(e.treasure.desc) : '퀴즈로 시대를 통과하고 소장품을 도감에 모아 보세요.') + '</span>' +
      '</button>';
    }).join('');
  }

  function openBookDetail(id) {
    const e = byId(id);
    if (!e || !(S.stars[id] > 0)) { toast('이 시대를 통과하면 소장품이 열려요.'); return; }
    const t = e.treasure;
    $('#bdetail').innerHTML =
      '<div class="bd-head">' +
        '<span class="bd-art" style="--accent:' + e.accent + '">' + window.ART_SVG[t.icon] + '</span>' +
        '<div><span class="bd-no">' + e.id + '시대 · ' + esc(e.title) + '</span><h3>' + esc(t.name) + '</h3><p class="bd-sub">' + esc(t.sub) + '</p></div>' +
      '</div>' +
      '<p class="bd-desc">' + esc(t.desc) + '</p>' +
      '<p class="bd-detail">' + esc(t.detail) + '</p>' +
      '<div class="bd-listen"><span>🎧 들어 볼 때</span><p>' + esc(t.listen) + '</p></div>' +
      '<button class="btn line wide" data-close-bd="1">닫기</button>';
    $('#bdetail').hidden = false;
    $('#bdetail').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ---------------- 작곡가 도감 ---------------- */
  function initials(name) {
    return String(name).replace(/\s+/g, '').slice(0, 2);
  }

  function renderFigures() {
    $('#fig-count').textContent = openFigs().length + ' / 24';
    $('#fig-games').textContent = window.MG.totalGameStars();
    const strip = $('#fig-game-strip');
    strip.innerHTML = window.GAMES.map((g) => {
      const open = (S.stars[g.afterEra] || 0) > 0;
      const st = S.games[g.id] || 0;
      return '<button class="fg-chip ' + (open ? '' : 'lock') + '" data-game="' + g.id + '">' +
        '<span>' + g.icon + '</span><b>' + esc(g.short) + '</b><small>' + (open ? starsText(st) : '잠김') + '</small></button>';
    }).join('');

    const groups = ERAS.map((e) => ({ era: e, figs: FIGURES.filter((f) => f.era === e.id) }));
    $('#fig-grid').innerHTML = groups.map((g) =>
      '<div class="fig-group"><h3 style="--accent:' + g.era.accent + '"><span>' + g.era.id + '</span>' + esc(g.era.title) + '<i>' + g.figs.filter(figOpen).length + '/' + g.figs.length + '</i></h3>' +
        '<div class="fig-cards">' + g.figs.map((f) => {
          const on = figOpen(f);
          return '<button class="fcard ' + (on ? 'open' : 'lock') + '" data-fig="' + f.id + '" style="--accent:' + g.era.accent + '">' +
            '<span class="fc-med">' + (on ? esc(initials(f.name)) : '?') + '</span>' +
            '<span class="fc-body"><b>' + (on ? esc(f.name) : '아직 잠긴 카드') + '</b>' +
            '<small>' + (on ? esc(f.title) : esc(figHint(f))) + '</small></span>' +
          '</button>';
        }).join('') + '</div></div>'
    ).join('');
  }

  function figHint(f) {
    if (f.by === 'era') return f.era + '시대 통과 시 열림';
    const gid = String(f.by).split(':')[1];
    const g = window.GAMES.find((x) => x.id === gid);
    return (g ? g.short : '미니게임') + '에서 열림';
  }

  const COMPOSER_MOTIF = {
    mozart: 'mozart', beethoven: 'beethoven', haydn: 'haydn', brahms: 'brahms', chopin: 'chopin',
    schumann: 'schumann', wagner: 'wagner', verdi: 'verdi', debussy: 'debussy', mahler: 'mahler',
    stravinsky: 'stravinsky', vivaldi: 'vivaldi', handel: 'handel'
  };

  function openFigSheet(id) {
    const f = figById(id);
    if (!f) return;
    const open = figOpen(f);
    const e = byId(f.era);
    const mKey = COMPOSER_MOTIF[f.id];
    const m = mKey ? window.MOTIFS[mKey] : null;
    $('#figsheet-inner').innerHTML =
      '<div class="fs-head" style="--accent:' + e.accent + '">' +
        '<span class="fs-med">' + (open ? esc(initials(f.name)) : '?') + '</span>' +
        '<div class="fs-id"><span class="fs-era">' + e.id + '시대 · ' + esc(e.title) + '</span>' +
          '<h2 id="fs-name">' + (open ? esc(f.name) : '아직 잠긴 카드') + '</h2>' +
          '<p>' + (open ? esc(f.orig) + ' · ' + esc(f.years) : esc(figHint(f))) + '</p></div>' +
      '</div>' +
      (open
        ? '<p class="fs-title">' + esc(f.title) + '</p>' +
          '<p class="fs-line">' + esc(f.line) + '</p>' +
          '<p class="fs-story">' + esc(f.story) + '</p>' +
          '<div class="fs-works"><span>대표작</span><b>' + esc(f.ach) + '</b></div>' +
          (m ? '<button class="btn line wide" data-play-motif="' + mKey + '">🎵 대표 선율 듣기 · ' + esc(m.title) + '</button>' : '')
        : '<p class="fs-story">' + esc(figHint(f)) + ' 도감에서 카드를 열면 이야기를 읽을 수 있어요.</p>') +
      '<button class="btn gold wide" id="figsheet-close2">닫기</button>';
    const sheet = $('#figsheet');
    sheet.hidden = false;
    document.body.classList.add('locked');
  }
  function closeFigSheet() {
    $('#figsheet').hidden = true;
    document.body.classList.remove('locked');
  }

  /* ---------------- 설정 ---------------- */
  function openSettings() {
    $('#opt-sound').checked = !!S.sound;
    $('#opt-voice').checked = !!S.voice;
    $('#modal').hidden = false;
    document.body.classList.add('locked');
  }
  function closeSettings() {
    $('#modal').hidden = true;
    document.body.classList.remove('locked');
  }

  /* ---------------- 이벤트 ---------------- */
  function onDocClick(ev) {
    const t = ev.target.closest ? ev.target.closest('button, [data-era], [data-game], [data-fig], [data-close-bd], [data-play-motif]') : null;
    if (!t) return;

    /* 화면 이동 */
    if (t.id === 'btn-start') { Snd.unlock(); Snd.click(); show('scr-map'); renderMap(); return; }
    if (t.id === 'btn-home-book') { show('scr-book'); renderBook(); return; }
    if (t.id === 'btn-home-figures') { show('scr-figures'); renderFigures(); return; }
    if (t.id === 'btn-home-games') { window.MG.openHub(); return; }
    if (t.id === 'btn-home-map') { show('scr-map'); renderMap(); return; }
    if (t.id === 'btn-settings') { openSettings(); return; }
    if (t.id === 'btn-map-home') { show('scr-home'); renderHome(); return; }
    if (t.id === 'btn-quiz-back') { show('scr-map'); renderMap(); return; }
    if (t.dataset.go === 'book') { show('scr-book'); renderBook(); return; }
    if (t.dataset.go === 'figures') { show('scr-figures'); renderFigures(); return; }
    if (t.id === 'btn-book-back' || t.id === 'btn-fig-back' || t.id === 'btn-play-back') { show('scr-map'); renderMap(); return; }
    if (t.id === 'btn-result-map') { show('scr-map'); renderMap(); return; }
    if (t.id === 'btn-home-figures') { show('scr-figures'); renderFigures(); return; }

    /* 지도·목록의 시대 */
    if (t.dataset.era && t.closest('#rail, #nodes, #book-grid')) {
      const id = +t.dataset.era;
      if (t.closest('#book-grid')) { openBookDetail(id); return; }
      if (t.closest('#rail') && !unlocked(id)) { toast('앞 시대의 퀴즈를 통과하면 열려요.'); return; }
      openSheet(id);
      return;
    }

    /* 시대 시트 */
    if (t.id === 'sheet-close') { closeSheet(); return; }
    if (t.id === 'sheet-story') { if (sheetEra) openStory(sheetEra.id); return; }
    if (t.id === 'sheet-quiz') { if (sheetEra) startQuiz(sheetEra.id); return; }

    /* 이야기 */
    if (t.id === 'story-next') { storyNext(); return; }
    if (t.id === 'story-back') { storyBack(); return; }
    if (t.id === 'story-skip') { startQuiz(Story.era.id); return; }
    if (t.id === 'story-sound') {
      const text = $('#story-text').textContent + ' ' + $('#story-title').textContent;
      Narr.speak(text);
      return;
    }

    /* 퀴즈 선택지 */
    if (t.classList.contains('opt')) { pickChoice(t); return; }
    if (t.classList.contains('ox-btn')) { pickOx(t); return; }
    if (t.classList.contains('pool') || (t.hasAttribute('data-item') && t.closest('#pool'))) { pickPool(t); return; }
    if (t.dataset.slot != null) { unpickSlot(t); return; }
    if (t.id === 'order-reset') { renderQuestion(); return; }
    if (t.classList.contains('mcell')) { pickMatch(t); return; }
    if (t.id === 'btn-next') { nextQuestion(); return; }

    /* 결과 */
    if (t.id === 'btn-next-era') {
      const nextId = Quiz.era.id + 1;
      if (byId(nextId)) openStory(nextId);
      return;
    }
    if (t.id === 'btn-retry') { startQuiz(Quiz.era.id); return; }

    /* 도감 */
    if (t.dataset.closeBd) { $('#bdetail').hidden = true; return; }
    if (t.classList.contains('fcard') || t.classList.contains('rf-card')) {
      const id = t.dataset.fig;
      if (!id) return;
      const f = figById(id);
      if (f && !figOpen(f)) { toast(figHint(f)); return; }
      openFigSheet(id);
      return;
    }
    if (t.id === 'figsheet-close' || t.id === 'figsheet-close2') { closeFigSheet(); return; }
    if (t.dataset.playMotif) { Snd.motif(t.dataset.playMotif); return; }

    /* 미니게임 */
    if (t.dataset.game) { window.MG.openGame(t.dataset.game); return; }
    if (t.id === 'mg-hub-back') { show('scr-map'); renderMap(); return; }

    /* 설정 */
    if (t.id === 'btn-modal-close') { closeSettings(); return; }
    if (t.id === 'btn-reset') {
      if (t.dataset.confirm === '1') {
        S = JSON.parse(JSON.stringify(DEF));
        save();
        closeSettings();
        renderHome(); renderMap(); renderBook(); renderFigures(); renderGameBar();
        toast('학습 기록을 처음부터 시작합니다.');
      } else {
        t.dataset.confirm = '1';
        t.textContent = '정말 지울까요? 한 번 더 눌러 주세요';
        setTimeout(() => { t.dataset.confirm = ''; t.textContent = '학습 기록 처음부터'; }, 4000);
      }
      return;
    }

    if (t.classList.contains('opt') || t.classList.contains('sheet-veil') || t.classList.contains('modal-veil') || t.classList.contains('fsheet-veil')) {
      return;
    }
  }

  function pickChoice(btn) {
    const q = Quiz.era.quiz[Quiz.i];
    if (Quiz.answered) return;
    const k = +btn.dataset.k;
    Quiz.sel = k;
    $$('#q-body .opt').forEach((b, i) => {
      b.classList.add('done');
      if (i === q.answer) b.classList.add('right');
      if (i === k && k !== q.answer) b.classList.add('wrong');
    });
    judge(k === q.answer);
  }

  function pickOx(btn) {
    const q = Quiz.era.quiz[Quiz.i];
    if (Quiz.answered) return;
    const v = btn.dataset.v === '1';
    $$('#q-body .ox-btn').forEach((b) => {
      b.classList.add('done');
      const bv = b.dataset.v === '1';
      if (bv === q.answer) b.classList.add('right');
      if (bv === v && v !== q.answer) b.classList.add('wrong');
    });
    judge(v === q.answer);
  }

  function pickPool(btn) {
    const q = Quiz.era.quiz[Quiz.i];
    if (Quiz.answered || q.type !== 'order') return;
    const item = btn.dataset.item;
    if (!item) return;
    const empty = $$('#slots .slot').find((s) => !s.dataset.filled);
    if (!empty) return;
    empty.dataset.filled = item;
    $('.sl-txt', empty).textContent = item;
    empty.classList.add('filled');
    btn.disabled = true;
    btn.classList.add('used');
    Quiz.order.push(item);
    Snd.click();
    if (Quiz.order.length === q.items.length) checkOrder();
  }

  function unpickSlot(slot) {
    const q = Quiz.era.quiz[Quiz.i];
    if (Quiz.answered || q.type !== 'order' || !slot.dataset.filled) return;
    const item = slot.dataset.filled;
    delete slot.dataset.filled;
    $('.sl-txt', slot).textContent = '여기에 놓기';
    slot.classList.remove('filled');
    const poolBtn = $$('#pool button').find((b) => b.dataset.item === item);
    if (poolBtn) { poolBtn.disabled = false; poolBtn.classList.remove('used'); }
    Quiz.order = Quiz.order.filter((x) => x !== item);
    Snd.click();
  }

  function checkOrder() {
    const q = Quiz.era.quiz[Quiz.i];
    const ok = Quiz.order.join('|') === q.items.join('|');
    if (ok) {
      $$('#slots .slot').forEach((s) => s.classList.add('right'));
      judge(true);
    } else {
      $$('#slots .slot').forEach((s) => s.classList.add('wrong'));
      $$('#pool button').forEach((b) => { b.disabled = true; });
      setTimeout(() => {
        $$('#slots .slot').forEach((s) => {
          delete s.dataset.filled;
          s.classList.remove('filled', 'wrong');
          $('.sl-txt', s).textContent = '여기에 놓기';
        });
        $$('#pool button').forEach((b) => { b.disabled = false; b.classList.remove('used'); });
        Quiz.order = [];
        judge(false);
      }, 420);
    }
  }

  function pickMatch(btn) {
    const q = Quiz.era.quiz[Quiz.i];
    if (Quiz.answered || q.type !== 'match') return;
    const side = btn.dataset.side;
    const k = +btn.dataset.k;
    if (side === 'L') {
      $$('#q-body .mcell.left').forEach((b) => b.classList.remove('sel'));
      btn.classList.add('sel');
      Quiz.match.sel = k;
      Snd.click();
      return;
    }
    if (Quiz.match.sel == null) { toast('먼저 왼쪽 카드를 골라 주세요.'); return; }
    if (k === Quiz.match.sel) {
      btn.classList.add('done', 'right');
      const left = $('#q-body .mcell.left[data-k="' + k + '"]');
      if (left) left.classList.add('done', 'right');
      Quiz.match.done++;
      Quiz.match.sel = null;
      Snd.correct();
      if (Quiz.match.done >= q.pairs.length) {
        $('#match-msg').textContent = '모두 맞혔어요!';
        setTimeout(() => judge(true), 320);
      }
    } else {
      btn.classList.add('wrong');
      markError();
      Snd.wrong();
      setTimeout(() => btn.classList.remove('wrong'), 420);
    }
  }

  function onKey(ev) {
    if (current !== 'scr-quiz') return;
    const q = Quiz.era && Quiz.era.quiz[Quiz.i];
    if (!q) return;
    if (q.type === 'choice' && /^[1-4]$/.test(ev.key) && !Quiz.answered) {
      const b = $('#q-body .opt[data-k="' + (+ev.key - 1) + '"]');
      if (b) b.click();
    }
    if (ev.key === 'Enter' && Quiz.answered && !$('#feedback').hidden) {
      ev.preventDefault();
      nextQuestion();
    }
  }

  /* ---------------- 음성 낭독 ---------------- */
  const Narr = {
    synth: window.speechSynthesis || null,
    ko: null,
    init() {
      if (!this.synth) return;
      const pick = () => {
        let vs = [];
        try { vs = this.synth.getVoices() || []; } catch (e) {}
        this.ko = vs.find((v) => /^ko([-_]|$)/i.test(v.lang || '')) || null;
      };
      pick();
      if (typeof this.synth.onvoiceschanged !== 'undefined') {
        this.synth.onvoiceschanged = pick;
        setTimeout(pick, 700);
        setTimeout(pick, 2000);
      }
    },
    speak(text) {
      if (!this.synth || !S.voice) { toast('설정에서 이야기 음성을 켜 주세요.'); return; }
      try {
        this.synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ko-KR';
        if (this.ko) u.voice = this.ko;
        u.rate = 0.94; u.pitch = 1;
        this.synth.speak(u);
        toast('이야기를 읽어 드립니다.');
      } catch (e) {}
    },
    stop() {
      if (!this.synth) return;
      try { this.synth.cancel(); } catch (e) {}
    }
  };

  /* ---------------- 시작 ---------------- */
  function init() {
    Snd.setMuted(!S.sound);
    Narr.init();
    renderHome();
    renderMap();
    renderBook();
    renderFigures();

    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', () => { if (document.hidden) Narr.stop(); });

    $('#opt-sound').addEventListener('change', (e) => {
      S.sound = e.target.checked; Snd.setMuted(!S.sound); save();
      if (S.sound) Snd.click();
    });
    $('#opt-voice').addEventListener('change', (e) => {
      S.voice = e.target.checked; save();
      if (!S.voice) Narr.stop();
    });

    $$('#sheet .sheet-veil, #modal .modal-veil, #figsheet .fsheet-veil').forEach((v) => {
      v.addEventListener('click', () => {
        if (v.closest('#sheet')) closeSheet();
        else if (v.closest('#modal')) closeSettings();
        else closeFigSheet();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!$('#figsheet').hidden) closeFigSheet();
        else if (!$('#modal').hidden) closeSettings();
        else if (!$('#sheet').hidden) closeSheet();
      }
    });

    /* 첫 터치/클릭에서 오디오 잠금 해제 */
    const unlockOnce = () => { Snd.unlock(); document.removeEventListener('pointerdown', unlockOnce); };
    document.addEventListener('pointerdown', unlockOnce);

    window.MG.init();
    window.__APP_READY = true;
  }

  /* 바깥에서 쓰는 API */
  window.APP = {
    S: () => S,
    save,
    show,
    renderHome,
    renderMap,
    renderBook,
    renderFigures,
    openGameScreen: () => show('scr-play'),
    toast,
    starsText,
    figOpen,
    totalStars,
    clearedCount,
    unlocked,
    figures: FIGURES,
    eras: ERAS,
    setGameStars(id, stars) {
      S.games[id] = Math.max(S.games[id] || 0, stars);
      save();
    }
  };

  window.MG_APP = window.APP;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
