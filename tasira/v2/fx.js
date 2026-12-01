/* تسعيرة v2 — المؤثرات: موجة الضغط، ظهور الأقسام، نبضة السعر، وقصاصات وضع خالد */
(function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  // ---------- موجة عند الضغط على الأزرار ----------
  const RIPPLE = '.btn, .tpl, .stepper button, .tab, .margin-presets button, .icon-btn, .drop';
  document.addEventListener('pointerdown', e => {
    if (reduce) return;
    const el = e.target.closest(RIPPLE);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const d = Math.max(r.width, r.height) * 2;
    const s = document.createElement('span');
    s.className = 'ripple';
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    el.appendChild(s);
    setTimeout(() => s.remove(), 650);
  });

  // ---------- ظهور الأقسام وأنت تنزل ----------
  if (!reduce && 'IntersectionObserver' in window) {
    root.classList.add('fx');
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.card, .price-card, .actions').forEach((el, i) => {
      el.style.setProperty('--d', (i % 4) * 70 + 'ms');
      io.observe(el);
    });
    // احتياط: لو ما اشتغل المراقب لأي سبب، نظهر كل شي بعد ثانيتين
    setTimeout(() => document.querySelectorAll('.card, .price-card, .actions').forEach(el => {
      const r = el.getBoundingClientRect(); if (r.top < innerHeight) el.classList.add('in');
    }), 2000);
  }

  // ---------- نبضة لما يتغير السعر ----------
  const price = document.getElementById('rPrice');
  if (price && !reduce) {
    let last = price.textContent;
    new MutationObserver(() => {
      if (price.textContent === last) return;
      last = price.textContent;
      const card = price.closest('.price-card');
      card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
    }).observe(price, { childList: true, characterData: true, subtree: true });
  }

  // ---------- قصاصات ملونة لما يتفعل وضع خالد ----------
  const cv = document.getElementById('confetti');
  const kid = document.getElementById('kidMode');
  function confetti() {
    if (reduce || !cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width = innerWidth * devicePixelRatio, H = cv.height = innerHeight * devicePixelRatio;
    cv.style.display = 'block';
    const colors = ['#f2875a', '#f0bb4b', '#5cbfa6', '#7f9ef2', '#b893e8', '#ec7f9e', '#ffd166'];
    const parts = Array.from({ length: 140 }, () => ({
      x: W * (0.2 + Math.random() * 0.6), y: H * 0.35 + Math.random() * H * 0.1,
      vx: (Math.random() - 0.5) * 22 * devicePixelRatio, vy: (-10 - Math.random() * 16) * devicePixelRatio,
      s: (6 + Math.random() * 7) * devicePixelRatio, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
      c: colors[(Math.random() * colors.length) | 0], round: Math.random() < 0.35
    }));
    const t0 = performance.now();
    (function frame(t) {
      const k = (t - t0) / 1800;
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.6) / 0.4);
      for (const p of parts) {
        p.vy += 0.55 * devicePixelRatio; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.s / 2.4, 0, 6.28); ctx.fill(); }
        else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      }
      if (k < 1) requestAnimationFrame(frame); else { ctx.clearRect(0, 0, W, H); cv.style.display = 'none'; }
    })(t0);
  }
  if (kid) kid.addEventListener('change', () => { if (kid.checked) confetti(); });
})();
