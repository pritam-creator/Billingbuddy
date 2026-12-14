/* ═══════════════════════════════════════════
   SURJYA BAKERY — Chai & Biscuit Animation JS ☕🍪
═══════════════════════════════════════════ */

(function () {
  'use strict';

  /* ── 1. Chai + Biscuit Loader ── */
  const CHAI_SVG = `
    <svg class="chai-scene" viewBox="0 -16 132 148" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <clipPath id="cbGlass"><path d="M30 44 L102 44 L94 106 Q93 112 87 112 L45 112 Q39 112 38 106 Z"/></clipPath>
      </defs>
      <!-- saucer -->
      <ellipse cx="66" cy="116" rx="46" ry="7" fill="#eadfcd" stroke="#cdb792" stroke-width="1.5"/>
      <!-- steam -->
      <path class="cb-steam s1" d="M48 38 q-6 -8 0 -15 t0 -15" fill="none" stroke="#c9a97c" stroke-width="3" stroke-linecap="round"/>
      <path class="cb-steam s2" d="M84 38 q-6 -8 0 -15 t0 -15" fill="none" stroke="#c9a97c" stroke-width="3" stroke-linecap="round"/>
      <path class="cb-steam s3" d="M66 34 q-6 -8 0 -15 t0 -15" fill="none" stroke="#d8c0a0" stroke-width="3" stroke-linecap="round"/>
      <!-- biscuit (glass ke peeche, chai ke upar se dikhta hai) -->
      <g class="cb-biscuit">
        <rect x="55" y="12" width="22" height="48" rx="5" fill="#e6b865" stroke="#b9822f" stroke-width="1.6"/>
        <rect x="58" y="15" width="16" height="42" rx="3" fill="none" stroke="#f3d79a" stroke-width="1"/>
        <g fill="#b9822f">
          <circle cx="62" cy="22" r="1.5"/><circle cx="70" cy="22" r="1.5"/>
          <circle cx="62" cy="31" r="1.5"/><circle cx="70" cy="31" r="1.5"/>
          <circle cx="62" cy="40" r="1.5"/><circle cx="70" cy="40" r="1.5"/>
          <circle cx="62" cy="49" r="1.5"/><circle cx="70" cy="49" r="1.5"/>
        </g>
      </g>
      <!-- crumbs -->
      <circle class="cb-crumb c1" cx="60" cy="52" r="1.8" fill="#e6b865"/>
      <circle class="cb-crumb c2" cx="68" cy="54" r="1.5" fill="#d9a54c"/>
      <circle class="cb-crumb c3" cx="74" cy="52" r="1.7" fill="#e6b865"/>
      <!-- chai -->
      <g clip-path="url(#cbGlass)">
        <g class="cb-wave-b"><path d="M-60 60 q15 -6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 V120 H-60 Z" fill="#d98a3a" opacity=".7"/></g>
        <g class="cb-wave-a"><path d="M-60 62 q15 -6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 V120 H-60 Z" fill="#a85a17" opacity=".86"/></g>
        <ellipse class="cb-ripple r1" cx="66" cy="62" rx="9" ry="2" fill="none" stroke="#f6dcae" stroke-width="1.4"/>
        <ellipse class="cb-ripple r2" cx="66" cy="62" rx="9" ry="2" fill="none" stroke="#f6dcae" stroke-width="1.1"/>
      </g>
      <!-- glass -->
      <path d="M30 44 L102 44 L94 106 Q93 112 87 112 L45 112 Q39 112 38 106 Z" fill="rgba(255,255,255,0.14)" stroke="#8a6a43" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M38 52 L43 102" stroke="#fff" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`;

  function injectLoader() {
    const loader = document.createElement('div');
    loader.className = 'bakery-loader';
    loader.id = 'bakeryLoader';
    loader.innerHTML = CHAI_SVG + `
      <div class="loader-text">
        <span class="loader-script">Chai-biscuit ready ho rahi hai</span>
        <div class="loader-dot"></div>
        <div class="loader-dot"></div>
        <div class="loader-dot"></div>
      </div>`;
    document.body.prepend(loader);

    let done = false;
    const hide = () => {
      if (done) return; done = true;
      loader.classList.add('hide');
      setTimeout(() => loader.remove(), 450);
    };
    // Page ready hone par bhi ek pura dip dikhne do (~1.2s), warna loader jhalak ban ke reh jata hai
    window.addEventListener('load', () => setTimeout(hide, 1100));
    // Fallback
    setTimeout(hide, 2800);
  }

  /* ── 2. Chai & biscuit particles on load ── */
  const BAKERY_EMOJIS = ['☕', '🍪', '☕', '🍪', '🫖'];
  function spawnFlourParticles() {
    const count = 8;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const el = document.createElement('div');
        el.className = 'flour-particle';
        el.innerText = BAKERY_EMOJIS[Math.floor(Math.random() * BAKERY_EMOJIS.length)];
        el.style.left = Math.random() * 94 + "vw";
        el.style.top  = '-30px';
        const dur = 2.2 + Math.random() * 1.8;
        el.style.animationDuration = dur + 's';
        el.style.fontSize = (14 + Math.random() * 14) + 'px';
        document.body.appendChild(el);
        setTimeout(() => el.remove(), dur * 1000 + 200);
      }, i * 130);
    }
  }

  /* ── 3. Page exit transition ── */
  document.addEventListener('click', function (e) {
    const link = e.target.closest('a[href], [onclick]');
    if (!link) return;
    const onclickAttr = link.getAttribute('onclick') || '';
    const hrefAttr    = link.getAttribute('href') || '';
    const isPageNav   = onclickAttr.includes('goPage') || onclickAttr.includes('location.href') ||
                        (hrefAttr.endsWith('.html') && !hrefAttr.startsWith('http'));
    if (!isPageNav) return;
    requestAnimationFrame(() => {
      document.body.classList.add('page-exit');
    });
  });

  // Back button / bfcache se wapas aane par page 'page-exit' me atka rehta tha (blank screen)
  window.addEventListener('pageshow', () => document.body.classList.remove('page-exit'));

  /* ── 4. Warm button ripple ── */
  function addRipple(e) {
    const btn    = e.currentTarget;
    const circle = document.createElement('span');
    const rect   = btn.getBoundingClientRect();
    const size   = Math.max(rect.width, rect.height);
    const x      = e.clientX - rect.left - size / 2;
    const y      = e.clientY - rect.top  - size / 2;
    circle.className = 'ripple-circle';
    circle.style.cssText = `width:${size}px; height:${size}px; left:${x}px; top:${y}px;`;
    btn.appendChild(circle);
    circle.addEventListener('animationend', () => circle.remove());
  }

  function attachRipples() {
    const selectors = [
      '.btn-primary', '.btn-save', '.btn-submit', '.btn-create',
      '.checkout-btn', '.btn-print', '.btn-add-item', '.btn-add-staff',
      '.btn-gave', '.btn-got', '.conf-ok', '.conf-no', '.modal-btn',
      '.action-chip', '.act-btn', '.btn-record', '.btn-danger', '.btn-add-client'
    ];
    document.querySelectorAll(selectors.join(',')).forEach(btn => {
      if (btn.dataset.ripple) return;
      btn.dataset.ripple = '1';
      btn.classList.add('btn-ripple');
      btn.addEventListener('click', addRipple);
    });
  }

  /* ── 5. Chai & biscuit burst on sale ── */
  function breadBurst(x, y) {
    const emojis = ['☕', '✅', '🍪', '💰', '🎉'];
    emojis.forEach((emoji, i) => {
      const el = document.createElement('div');
      el.className = 'emoji-burst';
      el.innerText = emoji;
      el.style.left = Math.max(8, Math.min(window.innerWidth - 32, x + (i - 2) * 28)) + 'px';
      el.style.top  = y + 'px';
      el.style.animationDelay = (i * 0.07) + 's';
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1100);
    });
  }

  // Hook onto sale record / invoice save buttons across pages
  function hookSaleButton() {
    ['recordBtn', 'printBtn', 'waBtn'].forEach(id => {
      const btn = document.getElementById(id);
      if (!btn || btn.dataset.burstHooked) return;
      btn.dataset.burstHooked = '1';
      btn.addEventListener('click', (e) => {
        if (!btn.disabled) {
          const r = btn.getBoundingClientRect();
          breadBurst(r.left + r.width / 2, r.top);
        }
      });
    });
  }

  /* ── 6. Number count-up ── */
  function countUp(el, target, duration) {
    const start   = performance.now();
    const prefix  = el.innerText.match(/^[^0-9]*/)?.[0] || '';
    const suffix  = el.innerText.match(/[^0-9.]*$/)?.[0] || '';
    el.classList.add('num-pop');
    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      const ease     = 1 - Math.pow(1 - progress, 3);
      const value    = target * ease;
      el.innerText   = prefix + Math.floor(value).toLocaleString() + suffix;
      if (progress < 1) requestAnimationFrame(step);
      else el.innerText = prefix + Math.round(target).toLocaleString() + suffix;
    }
    requestAnimationFrame(step);
  }

  function animateStatCards() {
    document.querySelectorAll('.stat-card h3, .sum-amount, .total-amount').forEach(el => {
      if (el.dataset.animated) return;
      el.dataset.animated = '1';
      const text   = el.innerText.replace(/[₹,\s]/g, '');
      const number = parseFloat(text);
      if (!isNaN(number) && number > 0) {
        el.innerText = el.innerText.replace(text, '0');
        setTimeout(() => countUp(el, number, 900), 200);
      }
    });
  }

  /* ── 7. Scroll reveal ── */
  function setupScrollReveal() {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.animationPlayState = 'running';
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });

    const selectors = [
      '.inv-card', '.emp-card', '.order-card', '.customer-card',
      '.record-card', '.item-card', '.settings-card',
      '.delivery-card', '.client-card'
    ];
    document.querySelectorAll(selectors.join(',')).forEach((el, i) => {
      if (el.dataset.reveal) return;   // pehle se handle ho chuka
      el.dataset.reveal = '1';
      el.style.animationPlayState = 'paused';
      el.style.animationDelay    = `${Math.min(i * 0.06, 0.4)}s`;
      observer.observe(el);
    });
  }

  /* ── 8. Stat number watcher (Firebase realtime) ── */
  function watchStatUpdates() {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach(m => {
        const el = m.target.nodeType === 3 ? m.target.parentElement : m.target;
        if (el && (el.matches('.stat-card h3') || el.matches('.sum-amount'))) {
          el.classList.remove('num-pop');
          void el.offsetWidth;
          el.classList.add('num-pop');
        }
      });
    });
    document.querySelectorAll('.stat-card h3, .sum-amount').forEach(el => {
      observer.observe(el, { characterData: true, childList: true, subtree: true });
    });
  }

  /* ── 9. Dark mode smooth transition ── */
  function enhanceDarkMode() {
    const toggle = document.getElementById('darkToggle');
    if (!toggle) return;
    const orig = toggle.onclick;
    toggle.onclick = function (e) {
      document.documentElement.style.transition = 'background 0.4s, color 0.3s';
      if (orig) orig.call(this, e);
      setTimeout(() => document.documentElement.style.transition = '', 500);
    };
  }

  /* ── 10. Item tile add-to-cart bounce ── */
  function hookItemTiles() {
    document.querySelectorAll('.item-tile').forEach(tile => {
      if (tile.dataset.bounceHooked) return;
      tile.dataset.bounceHooked = '1';
      tile.addEventListener('click', function () {
        this.style.animation = 'none';
        void this.offsetWidth;
        this.style.animation = 'ovenBake 0.3s cubic-bezier(0.34,1.4,0.64,1)';
        if (navigator.vibrate) navigator.vibrate(30);
      });
    });
  }

  /* ── 11. DOM mutation observer ── */
  const domObserver = new MutationObserver(() => {
    attachRipples();
    setupScrollReveal();
    hookItemTiles();
    hookSaleButton();
  });

  /* ── INIT ── */
  function init() {
    injectLoader();
    spawnFlourParticles();
    attachRipples();
    animateStatCards();
    setupScrollReveal();
    watchStatUpdates();
    enhanceDarkMode();
    hookItemTiles();
    hookSaleButton();
    domObserver.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  setTimeout(animateStatCards, 1200);
  setTimeout(animateStatCards, 2500);

})();
