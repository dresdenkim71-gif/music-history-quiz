/* ============================================================
   음악사 탐험대 — PWA 설치 도우미
   1) 서비스 워커 등록
   2) 홈 화면에 앱으로 설치: 설치 창이 뜨면 버튼 한 번으로,
      인앱 브라우저(카카오톡 등)에서는 짧은 안내로
   ============================================================ */
(function () {
  'use strict';

  var LS_KEY = 'mhq.pwa.dismissed.v1';
  var bar, txt, installBtn, closeBtn;
  var deferredPrompt = null;
  var installed = false;

  /* ---------- 서비스 워커 등록 ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () {
        /* 등록 실패는 조용히 넘어간다 — 앱은 웹으로 그대로 동작 */
      });
    });
  }

  /* ---------- 환경 판별 ---------- */
  function isStandalone() {
    return (window.matchMedia && (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches
    )) || window.navigator.standalone === true;
  }

  function ua() { return navigator.userAgent || ''; }

  function inAppBrowser() {
    return /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|SnapChat|Twitter/i.test(ua());
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(ua()) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function dismissed() {
    try {
      var until = parseInt(localStorage.getItem(LS_KEY) || '0', 10);
      return Date.now() < until;
    } catch (e) { return false; }
  }

  function rememberDismiss() {
    try { localStorage.setItem(LS_KEY, String(Date.now() + 1000 * 60 * 60 * 24 * 30)); } catch (e) {}
  }

  /* ---------- 안내 문구 ---------- */
  var MSG_INSTALL = '홈 화면에 앱으로 설치해 두면 한 번에 열 수 있어요.';
  var MSG_KAKAO = '카카오톡 안에서는 설치가 안 돼요. 오른쪽 위 <b>⋮</b> → <b>다른 브라우저로 열기</b>로 크롬을 연 뒤, 크롬 메뉴 <b>⋮</b> → <b>홈 화면에 추가</b>를 누르면 앱처럼 설치됩니다.';
  var MSG_MENU = '브라우저 메뉴 <b>⋮</b> → <b>홈 화면에 추가</b>를 누르면 앱처럼 설치됩니다.';
  var MSG_IOS = 'Safari에서 아래 <b>공유</b> → <b>홈 화면에 추가</b>를 누르면 앱처럼 설치됩니다.';

  /* ---------- 표시 ---------- */
  function homeActive() {
    var home = document.getElementById('scr-home');
    return !!home && home.classList.contains('on');
  }

  function show(mode) {
    if (!bar || installed || isStandalone() || dismissed()) return;
    if (mode !== 'guide') mode = 'install';

    bar.classList.toggle('guide', mode !== 'install');
    if (mode === 'install') {
      txt.innerHTML = MSG_INSTALL;
      installBtn.hidden = false;
    } else {
      txt.innerHTML = inAppBrowser() ? MSG_KAKAO : (isIOS() ? MSG_IOS : MSG_MENU);
      installBtn.hidden = true;
    }

    if (homeActive()) {
      bar.hidden = false;
      document.body.classList.add('has-pwa-bar');
      requestAnimationFrame(function () { bar.classList.add('on'); });
    }
  }

  function hide(persist) {
    if (!bar) return;
    bar.classList.remove('on');
    document.body.classList.remove('has-pwa-bar');
    if (persist) rememberDismiss();
    setTimeout(function () { bar.hidden = true; }, 380);
  }

  /* ---------- 설치 ---------- */
  function init() {
    bar = document.getElementById('pwa-bar');
    txt = document.getElementById('pwa-txt');
    installBtn = document.getElementById('pwa-install');
    closeBtn = document.getElementById('pwa-close');
    if (!bar) return;

    if (isStandalone()) { bar.hidden = true; return; }
    if (dismissed()) return;

    installBtn.addEventListener('click', function () {
      if (!deferredPrompt) { show('guide'); return; }
      var p = deferredPrompt;
      deferredPrompt = null;
      try {
        p.prompt();
        p.userChoice.then(function (choice) {
          if (choice && choice.outcome === 'accepted') {
            hide(false);
          } else {
            hide(true);
          }
        }).catch(function () { hide(true); });
      } catch (err) {
        show('guide');
      }
    });

    closeBtn.addEventListener('click', function () { hide(true); });

    // 설치 창이 오면 바로 설치 버튼으로
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      show('install');
    });

    window.addEventListener('appinstalled', function () {
      installed = true;
      try { localStorage.setItem(LS_KEY, String(Date.now() + 1000 * 60 * 60 * 24 * 3650)); } catch (e) {}
      hide(false);
    });

    // 홈 화면에서만 보이도록: 화면 전환을 지켜본다
    var home = document.getElementById('scr-home');
    if (home && window.MutationObserver) {
      new MutationObserver(function () {
        if (home.classList.contains('on')) {
          if (!bar.classList.contains('on')) show(deferredPrompt ? 'install' : 'guide');
        } else if (bar.classList.contains('on')) {
          bar.classList.remove('on');
          document.body.classList.remove('has-pwa-bar');
          bar.hidden = true;
        }
      }).observe(home, { attributes: true, attributeFilter: ['class'] });
    }

    // 설치 창이 오지 않는 환경(카카오톡·삼성 인터넷 일부·iOS)은 안내로
    setTimeout(function () {
      if (!deferredPrompt) show('guide');
    }, 2500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
