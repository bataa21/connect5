/* pwa.js — SW registration + install prompt + dev hints */
(() => {
  // ---------- tiny dev toast UI ----------
  const styles = `
  .dev-host{position:fixed;left:50%;bottom:calc(80px + env(safe-area-inset-bottom,0px));
    transform:translateX(-50%);display:grid;gap:8px;z-index:999999;pointer-events:none}
  .dev-pill{pointer-events:auto;display:flex;align-items:center;gap:.6rem;
    padding:10px 14px;border-radius:999px;font:600 14px/1.2 system-ui,Segoe UI,sans-serif;
    color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.18);opacity:0;transform:translateY(8px);
    transition:opacity .18s,transform .18s;max-width:92vw}
  .dev-pill.show{opacity:1;transform:translateY(0)}
  .dev-pill--info{background:#1f2937}
  .dev-pill--warn{background:#92400e}
  .dev-pill--err {background:#7f1d1d}
  .dev-x{margin-left:.25rem;border:0;background:transparent;color:#fff;opacity:.8;
    font-size:16px;cursor:pointer}
  `;
  const addCSS = () => {
    if (document.getElementById('dev-css')) return;
    const s = document.createElement('style');
    s.id = 'dev-css'; s.textContent = styles; document.head.appendChild(s);
  };
  const host = () => {
    let h = document.getElementById('dev-host');
    if (!h) { h = document.createElement('div'); h.id='dev-host'; h.className='dev-host'; document.body.appendChild(h); }
    return h;
  };
  const showDev = (msg, type='info', ms=5500) => {
    try {
      addCSS();
      const pill = document.createElement('div');
      pill.className = `dev-pill dev-pill--${type}`;
      const span = document.createElement('span');
      span.textContent = msg;
      const btn = document.createElement('button');
      btn.className = 'dev-x'; btn.title = 'Close'; btn.textContent = '×';
      pill.appendChild(span); pill.appendChild(btn);
      host().appendChild(pill);
      requestAnimationFrame(()=>pill.classList.add('show'));
      const remove = () => {
        pill.classList.remove('show');
        pill.addEventListener('transitionend',()=>pill.remove(),{once:true});
        setTimeout(()=>{ if (pill.parentNode) pill.remove(); }, 500);
      };
      btn.addEventListener('click', remove);
      if (ms > 0) setTimeout(remove, ms);
    } catch {}
  };

  // ---------- environment ----------
  const isFile = location.protocol === 'file:';
  const isSecure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const hasSW = 'serviceWorker' in navigator;

  if (isFile) {
    showDev('Local file mode — open via http://localhost to test PWA', 'warn', 8000);
  }

  // ---------- Install prompt (Android/Chrome/Edge) ----------
  const installBtn = document.getElementById('installBtn');
  let deferredPrompt = null;
  const showInstallBtn = (show) => { if (installBtn) installBtn.style.display = show ? '' : 'none'; };
  showInstallBtn(false);

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallBtn(true);
  });
  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try { await deferredPrompt.userChoice; } catch {}
      deferredPrompt = null;
      showInstallBtn(false);
    });
  }
  window.addEventListener('appinstalled', () => { showInstallBtn(false); deferredPrompt = null; });

  // If already installed, hide button
  if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) {
    showInstallBtn(false);
  }

  // ---------- SW registration ----------
  if (hasSW && !isFile && isSecure) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js').then(reg => {
        if (!navigator.serviceWorker.controller) {
          showDev('Service Worker registered — reload once to enable offline', 'info', 6000);
        }
        reg.addEventListener('updatefound', () => {
          showDev('Update found — reload to apply', 'info', 6000);
        });
      }).catch(err => {
        showDev('SW register failed — using network only', 'err', 7000);
        console.debug('SW register failed:', err);
      });
    });
  } else if (!isFile && !hasSW && isSecure) {
    showDev('This browser does not support Service Workers', 'warn', 6000);
  }

  // ---------- Manifest reachability ----------
  const man = document.querySelector('link[rel="manifest"]');
  if (man && !isFile) {
    fetch(man.href, { cache: 'no-store' }).then(res => {
      if (!res.ok) throw new Error('manifest fetch failed: ' + res.status);
    }).catch(() => showDev('Manifest not found — check manifest.webmanifest path', 'warn', 7000));
  }

  // ---------- iOS "Add to Home Screen" hint ----------
  const isiOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  if (isiOS && !isStandalone && !isFile) {
    let shown = false;
    try { shown = localStorage.getItem('ios-a2hs-hint-shown') === '1'; } catch {}
    if (!shown) {
      showDev('iPhone: Share → "Add to Home Screen"', 'info', 6000);
      try { localStorage.setItem('ios-a2hs-hint-shown', '1'); } catch {}
    }
  }
})();