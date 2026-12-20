/* iiuume PWA：註冊 service worker + 低調的加入主畫面提示 */
(function () {
  'use strict';
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }

  var standalone = window.matchMedia('(display-mode: standalone)').matches ||
                   window.navigator.standalone === true;
  if (standalone) return;
  try {
    var dismissed = Number(localStorage.getItem('iiuume-pwa-dismiss') || 0);
    if (dismissed && Date.now() - dismissed < 30 * 24 * 3600 * 1000) return;
  } catch (e) {}

  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    show('android');
  });

  var ua = navigator.userAgent || '';
  var isIOS = /iPhone|iPad|iPod/.test(ua) ||
              (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  if (isIOS && isSafari) setTimeout(function () { show('ios'); }, 2500);

  var shown = false;
  function show(kind) {
    if (shown || document.getElementById('iiuume-pwa-tip')) return;
    shown = true;
    var bar = document.createElement('div');
    bar.id = 'iiuume-pwa-tip';
    bar.setAttribute('role', 'note');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));' +
      'z-index:9999;display:flex;align-items:center;gap:10px;padding:12px 14px;' +
      'background:rgba(14,20,29,.96);color:#dbe4f0;border:1px solid rgba(103,232,249,.45);' +
      'border-radius:14px;box-shadow:0 12px 36px rgba(0,0,0,.45);font-size:14px;line-height:1.55;' +
      'font-family:system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif;max-width:520px;margin:0 auto';
    var text = document.createElement('div');
    text.style.cssText = 'flex:1;min-width:0';
    text.innerHTML = kind === 'ios'
      ? '<b>加入主畫面</b>，像 APP 一樣開：點下方「分享」→「加入主畫面」'
      : '<b>加入主畫面</b>，像 APP 一樣開 iiuume';
    bar.appendChild(text);
    if (kind === 'android') {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = '加入';
      btn.style.cssText = 'flex:none;background:#22d3ee;color:#06202a;border:0;border-radius:999px;' +
        'padding:8px 16px;font-weight:800;cursor:pointer;font-size:14px';
      btn.onclick = function () {
        if (!deferredPrompt) { close(); return; }
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function () { deferredPrompt = null; close(); });
      };
      bar.appendChild(btn);
    }
    var x = document.createElement('button');
    x.type = 'button';
    x.setAttribute('aria-label', '關閉提示');
    x.textContent = '✕';
    x.style.cssText = 'flex:none;background:transparent;color:#8ba0b8;border:0;cursor:pointer;' +
      'font-size:16px;padding:6px;line-height:1';
    x.onclick = function () {
      try { localStorage.setItem('iiuume-pwa-dismiss', String(Date.now())); } catch (e) {}
      close();
    };
    bar.appendChild(x);
    document.body.appendChild(bar);
    function close() { if (bar.parentNode) bar.parentNode.removeChild(bar); }
  }
})();
