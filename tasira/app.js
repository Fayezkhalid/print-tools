/* تسعيرة — حاسبة أسعار الطباعة ثلاثية الأبعاد */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const KEY_SET = 'tasira.settings.v1', KEY_JOB = 'tasira.job.v1', KEY_PROD = 'tasira.products.v1', KEY_KID = 'tasira.kid';
  const uid = () => Math.random().toString(36).slice(2, 9);
  const toLatin = s => String(s).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0).replace(/[٫،]/g, '.');
  const num = v => { const n = parseFloat(toLatin(v ?? '')); return isFinite(n) ? n : 0; };
  const fmt = (n, d = 2) => (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d });
  // أرقام العرض في بطاقة السعر (نفس الدقة: خانتين)
  const fmtR = n => fmt(n);
  // في التصميم الجديد (data-sar-icon) نحط شعار الريال الجديد بدل «ر.س»
  const SAR_ICON = document.body.hasAttribute('data-sar-icon') || document.documentElement.hasAttribute('data-sar-icon');
  const sar = n => SAR_ICON ? `<span class="sar">${fmtR(n)}</span>` : fmtR(n) + ' ر.س';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- القيم الافتراضية ----------
  const DEFAULT_SETTINGS = {
    watts: 120, tariff: 0.18, printerPrice: 2500, lifeHours: 5000, maintPerHour: 0.15,
    laborRate: 20, failRate: 10, purgePerChange: 1.5, margin: 60, rounding: '1',
    filaments: [
      { id: 'pla', name: 'PLA', color: '#f4f4f4', price: 80, spool: 1000 },
      { id: 'plam', name: 'PLA Matte', color: '#8fb9a8', price: 85, spool: 1000 },
      { id: 'silk', name: 'PLA Silk', color: '#d9b45b', price: 95, spool: 1000 },
      { id: 'petg', name: 'PETG', color: '#5ab0e0', price: 85, spool: 1000 },
      { id: 'tpu', name: 'TPU (مرن)', color: '#333333', price: 130, spool: 1000 },
      { id: 'abs', name: 'ABS', color: '#d65a5a', price: 90, spool: 1000 }
    ],
    extras: [
      { id: 'ring', emoji: '🔑', name: 'حلقة ميدالية', price: 0.5 },
      { id: 'chain', emoji: '⛓️', name: 'سلسلة', price: 1 },
      { id: 'mx', emoji: '⌨️', name: 'سويتش MX', price: 2.5 },
      { id: 'magnet', emoji: '🧲', name: 'مغناطيس', price: 0.5 },
      { id: 'bag', emoji: '🛍️', name: 'كيس تغليف', price: 0.3 },
      { id: 'sticker', emoji: '🏷️', name: 'ملصق', price: 0.25 },
      { id: 'card', emoji: '💌', name: 'كرت شكر', price: 0.2 }
    ],
    tiers: [{ qty: 1, disc: 0 }, { qty: 5, disc: 5 }, { qty: 10, disc: 10 }, { qty: 25, disc: 15 }, { qty: 50, disc: 20 }]
  };

  // أيقونة الكليكر: علبة مطبوعة وفوقها زر كيبورد
  const KEYCAP_SVG = `<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
    <circle cx="41" cy="35" r="5" fill="none" stroke="#8a94a6" stroke-width="2.5"/>
    <rect x="3" y="27" width="34" height="16" rx="4" fill="#ff8a4c" stroke="#e0612a" stroke-width="1.5"/>
    <path d="M7 27 L10.5 9.5 Q11 8 12.8 8 H27.2 Q29 8 29.5 9.5 L33 27 Z" fill="#fdfbf7" stroke="#9c927f" stroke-width="1.5" stroke-linejoin="round"/>
    <rect x="12.5" y="10.5" width="15" height="11" rx="2.5" fill="#ece6da"/>
  </svg>`;
  // سويتش MX من فوق: البيت والساق الحمراء على شكل +
  const MX_SVG = `<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
    <rect x="5" y="5" width="38" height="38" rx="5" fill="#2f3440"/>
    <rect x="19" y="4" width="10" height="4" rx="1" fill="#1d2129"/>
    <rect x="10" y="10" width="28" height="28" rx="3.5" fill="#7b8291"/>
    <rect x="16.5" y="16.5" width="15" height="15" rx="2.5" fill="#e2562b"/>
    <rect x="22.6" y="18.5" width="2.8" height="11" rx="0.8" fill="#8f2a10"/>
    <rect x="18.5" y="22.6" width="11" height="2.8" rx="0.8" fill="#8f2a10"/>
  </svg>`;
  // مغناطيس: قرصين صغار دائريين (نيوديميوم)
  const disc = (cx, cy, rx, ry, h) => `
    <path d="M${cx - rx} ${cy} V${cy + h} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy + h} V${cy} Z" fill="#8a93a3"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#e3e7ee" stroke="#8a93a3" stroke-width="1.2"/>
    <ellipse cx="${cx - rx * 0.3}" cy="${cy - ry * 0.25}" rx="${rx * 0.35}" ry="${ry * 0.3}" fill="#fff" opacity=".8"/>`;
  const MAGNET_SVG = `<svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">${disc(16, 28, 11, 4.5, 6)}${disc(33, 16, 8.5, 3.5, 5)}</svg>`;
  // كيس تغليف شفاف بسحّاب وداخله ميدالية
  const BAG_SVG = `<svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
    <rect x="9" y="6" width="30" height="37" rx="3" fill="#dff1fb" stroke="#7fb6d6" stroke-width="1.5"/>
    <line x1="9.8" y1="13" x2="38.2" y2="13" stroke="#e2562b" stroke-width="2.2"/>
    <rect x="15" y="22" width="18" height="10" rx="3.5" fill="#ff8a4c" opacity=".75"/>
    <circle cx="19" cy="27" r="1.6" fill="#fff"/>
    <path d="M13 37 L19 18" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>
  </svg>`;

  // أيقونة ميدالية الاسم: لوحة عليها اسم مطبوع وحلقة تعليق على جنب
  const namePlate = (back) => `<svg viewBox="0 0 64 48" width="56" height="42" aria-hidden="true">
    ${back ? `<rect x="20" y="5" width="40" height="22" rx="7" fill="#9fd3c7" stroke="#5aa596" stroke-width="1.5"/>` : ''}
    <circle cx="9" cy="${back ? 27 : 24}" r="6.5" fill="none" stroke="#8a94a6" stroke-width="3"/>
    <rect x="13" y="${back ? 16 : 12}" width="47" height="24" rx="8" fill="#ff8a4c" stroke="#e0612a" stroke-width="1.5"/>
    <circle cx="19.5" cy="${back ? 28 : 24}" r="2.6" fill="#fff4ec"/>
    <text x="40" y="${back ? 33 : 29.5}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" font-family="Segoe UI,Tahoma,sans-serif">خالد</text>
  </svg>`;

  // أيقونة حلقة الميدالية (split ring معدنية)
  const RING_SVG = `<svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
    <circle cx="24" cy="24" r="15" fill="none" stroke="#7d8595" stroke-width="5"/>
    <circle cx="24" cy="24" r="15" fill="none" stroke="#c9ced8" stroke-width="2.2"/>
    <path d="M24 9 A15 15 0 0 1 37 16.5" fill="none" stroke="#7d8595" stroke-width="5" transform="rotate(-8 24 24) translate(0 -2.5)"/>
    <path d="M24 9 A15 15 0 0 1 37 16.5" fill="none" stroke="#e4e7ee" stroke-width="2.2" transform="rotate(-8 24 24) translate(0 -2.5)"/>
  </svg>`;
  // الإضافات الأساسية تاخذ رسمة بدل الإيموجي (إلا لو غيّر المستخدم رمزها من الإعدادات)
  // سلسلة: حلقتين متشابكتين
  const CHAIN_SVG = `<svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
    <rect x="5" y="15" width="22" height="13" rx="6.5" transform="rotate(-30 16 21.5)" fill="none" stroke="#8a93a3" stroke-width="4.5"/>
    <rect x="21" y="20" width="22" height="13" rx="6.5" transform="rotate(-30 32 26.5)" fill="none" stroke="#c9ced8" stroke-width="4.5"/>
  </svg>`;
  // ملصق دائري بطرف مقشور
  const STICKER_SVG = `<svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
    <path d="M24 6a18 18 0 1 0 18 18h-11a7 7 0 0 1-7-7z" fill="#f2b134"/>
    <path d="M24 6v11a7 7 0 0 0 7 7h11z" fill="#fff3d6" stroke="#d99a1f" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M14 24h12M14 30h18" stroke="#9a6a0e" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
  </svg>`;
  // كرت شكر صغير
  const CARD_SVG = `<svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
    <rect x="6" y="11" width="36" height="26" rx="4" fill="#fbf5ec" stroke="#d8c9b3" stroke-width="1.5"/>
    <path d="M24 31s-7-4.3-7-9a3.6 3.6 0 0 1 7-1.3A3.6 3.6 0 0 1 31 22c0 4.7-7 9-7 9z" fill="#ef6f93"/>
  </svg>`;
  // مجسم صغير: شكل مضلّع (low-poly) على قاعدة
  const FIGURE_SVG = `<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
    <ellipse cx="24" cy="41" rx="15" ry="3.5" fill="#3b4150"/>
    <path d="M24 5 L36 17 L31 38 L17 38 L12 17 Z" fill="#5fc9b1"/>
    <path d="M24 5 L36 17 L24 22 Z" fill="#8fe3cf"/>
    <path d="M24 5 L12 17 L24 22 Z" fill="#79d7c1"/>
    <path d="M12 17 L24 22 L17 38 Z" fill="#45ad97"/>
    <path d="M36 17 L24 22 L31 38 Z" fill="#3a9783"/>
    <path d="M24 22 L31 38 L17 38 Z" fill="#4fbaa3"/>
  </svg>`;
  // فاضي: مربع منقّط وفيه +
  const BLANK_SVG = `<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
    <rect x="8" y="8" width="32" height="32" rx="9" fill="none" stroke="#8f8b80" stroke-width="2" stroke-dasharray="4 4"/>
    <path d="M24 17v14M17 24h14" stroke="#ff7a3d" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
  const TRASH = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  const EXTRA_ICONS = { ring: { emoji: '🔑', svg: RING_SVG }, mx: { emoji: '⌨️', svg: MX_SVG }, magnet: { emoji: '🧲', svg: MAGNET_SVG }, bag: { emoji: '🛍️', svg: BAG_SVG }, chain: { emoji: '⛓️', svg: CHAIN_SVG }, sticker: { emoji: '🏷️', svg: STICKER_SVG }, card: { emoji: '💌', svg: CARD_SVG } };
  function extraIcon(e) {
    const ic = EXTRA_ICONS[e.id];
    if (!ic || (e.emoji && e.emoji !== ic.emoji)) return esc(e.emoji || '•');
    return (window.ICONS || window.ICONS3D || {})[e.id] || ic.svg;
  }

  const TEMPLATES = [
    { key: 'name', emoji: '🏷️', icon: namePlate(false), title: 'ميدالية اسم', sub: '8 جم · 35 د', job: { name: 'ميدالية اسم', emoji: '🏷️', fil: [{ f: 'pla', g: 6 }, { f: 'plam', g: 2 }], hours: 0, minutes: 35, pieces: 1, colorChanges: 2, setupMin: 3, perPieceMin: 2, extras: { ring: 1, bag: 1 } } },
    { key: 'name10', emoji: '🏷️', icon: namePlate(true), title: '10 ميداليات', sub: 'طبعة وحدة', job: { name: 'ميدالية اسم (طبعة 10)', emoji: '🏷️', fil: [{ f: 'pla', g: 60 }, { f: 'plam', g: 20 }], hours: 3, minutes: 10, pieces: 10, colorChanges: 2, setupMin: 5, perPieceMin: 2, extras: { ring: 1, bag: 1 } } },
    { key: 'clicker', emoji: '⌨️', icon: KEYCAP_SVG, title: 'كليكر', sub: '14 جم · 1س', job: { name: 'كليكر', emoji: '⌨️', fil: [{ f: 'pla', g: 14 }], hours: 1, minutes: 0, pieces: 1, colorChanges: 0, setupMin: 3, perPieceMin: 4, extras: { mx: 1, ring: 1, bag: 1 } } },
    { key: 'figure', emoji: '🦖', icon: FIGURE_SVG, title: 'مجسم صغير', sub: '40 جم · 3س', job: { name: 'مجسم صغير', emoji: '🦖', fil: [{ f: 'pla', g: 40 }], hours: 3, minutes: 0, pieces: 1, colorChanges: 0, setupMin: 5, perPieceMin: 8, extras: { bag: 1 } } },
    { key: 'blank', emoji: '✨', icon: BLANK_SVG, title: 'فاضي', sub: 'من الصفر', job: { name: '', emoji: '✨', fil: [{ f: 'pla', g: 0 }], hours: 0, minutes: 0, pieces: 1, colorChanges: 0, setupMin: 0, perPieceMin: 0, extras: {} } }
  ];

  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  // تأكيد بضغطتين بدل confirm() (اللي ما يشتغل في كل المتصفحات المضمّنة)
  function armed(btn, label = 'متأكد؟ اضغط مرة ثانية') {
    if (btn.dataset.armed === '1') { delete btn.dataset.armed; clearTimeout(btn._t); if (btn._old != null) btn.innerHTML = btn._old; return true; }
    btn.dataset.armed = '1'; btn._old = btn.innerHTML; btn.textContent = label; btn.classList.add('armed');
    btn._t = setTimeout(() => { delete btn.dataset.armed; btn.innerHTML = btn._old; btn.classList.remove('armed'); }, 3500);
    return false;
  }
  const clone = o => JSON.parse(JSON.stringify(o));

  let S = Object.assign(clone(DEFAULT_SETTINGS), load(KEY_SET, {}));
  let J = normalizeJob(load(KEY_JOB, null) || Object.assign(newJob(TEMPLATES[0].job), { tpl: 'name' }));
  let products = load(KEY_PROD, []);
  let editingId = null; // لو فاتح منتج محفوظ

  function newJob(t) {
    const j = clone(t);
    j.margin = j.margin ?? S.margin;
    j.tpl = j.tpl || null;
    return normalizeJob(j);
  }

  // كمية الإضافات = المجموع للطبعة كاملة. القوالب والمحفوظات القديمة كانت "لكل قطعة" فنحوّلها.
  function piecesOf(j) { return Math.max(1, Math.round(num(j.pieces)) || 1); }
  function normalizeJob(j) {
    j.extras = j.extras || {};
    const p = piecesOf(j);
    if (!j.exTotal) { for (const k in j.extras) j.extras[k] = num(j.extras[k]) * p; j.exTotal = true; }
    if (j.linkExtras === undefined) j.linkExtras = true;
    j.exPer = {};
    for (const k in j.extras) j.exPer[k] = num(j.extras[k]) / p;
    return j;
  }
  // لما يتغير عدد القطع: لو الربط شغال، الإضافات تمشي معه بنفس النسبة
  function onPiecesChanged() {
    const p = piecesOf(J);
    J.exPer = J.exPer || {};
    for (const k in J.extras) {
      if (J.linkExtras && J.exPer[k] > 0) J.extras[k] = Math.max(1, Math.round(J.exPer[k] * p));
      else J.exPer[k] = num(J.extras[k]) / p;
    }
  }
  function setExtraQty(id, q) {
    q = Math.max(0, Math.round(num(q)));
    J.extras[id] = q; J.exPer = J.exPer || {}; J.exPer[id] = q / piecesOf(J);
  }

  // ---------- الحساب ----------
  function compute(job, s = S) {
    const filById = id => s.filaments.find(f => f.id === id) || s.filaments[0] || { price: 0, spool: 1000, name: '?' };
    const hours = num(job.hours) + num(job.minutes) / 60;
    const pieces = Math.max(1, Math.round(num(job.pieces)) || 1);
    let grams = 0, filCost = 0;
    const filLines = (job.fil || []).map(r => {
      const f = filById(r.f); const g = num(r.g);
      const c = g * num(f.price) / Math.max(1, num(f.spool));
      grams += g; filCost += c;
      return { name: f.name, g, c };
    });
    const avgPerG = grams > 0 ? filCost / grams : (num(filById((job.fil[0] || {}).f).price) / Math.max(1, num(filById((job.fil[0] || {}).f).spool)));
    const purgeG = num(job.colorChanges) * num(s.purgePerChange);
    const purgeCost = purgeG * avgPerG;
    const kwh = num(s.watts) / 1000 * hours;
    const elec = kwh * num(s.tariff);
    const wear = (num(s.printerPrice) / Math.max(1, num(s.lifeHours))) * hours;
    const maint = num(s.maintPerHour) * hours;
    const plateBase = filCost + purgeCost + elec + wear + maint;
    const failCost = plateBase * num(s.failRate) / 100;
    const plateTotal = plateBase + failCost;

    const per = x => x / pieces;
    const laborMin = num(job.setupMin) / pieces + num(job.perPieceMin);
    const labor = laborMin / 60 * num(s.laborRate);
    // كليكرات بالاسم: السويتش لكل حرف، والحلقة والكيس وغيرها مرة وحدة للميدالية
    const units = Math.max(1, Math.round(num(job.clickers)) || 1);
    const perClicker = e => e.id === 'mx' || e.perClicker;
    let extras = 0; const extraLines = [];
    for (const e of s.extras) {
      const q = num((job.extras || {})[e.id]) * (perClicker(e) ? units : 1);
      if (q > 0) { extras += q * num(e.price); extraLines.push({ name: e.name, q, c: q * num(e.price) }); }
    }
    if (job.exTotal) extras /= pieces; // الكمية للطبعة كاملة → نقسمها على القطع
    const parts = [
      { key: 'fil', label: 'الفلامنت', sub: fmt(per(grams)) + ' جم', v: per(filCost), color: 'var(--c1)' },
      { key: 'purge', label: 'هدر تبديل الألوان', sub: fmt(per(purgeG)) + ' جم', v: per(purgeCost), color: 'var(--c2)' },
      { key: 'elec', label: 'الكهرباء', sub: fmt(per(kwh), 3) + ' ك.و.س', v: per(elec), color: 'var(--c4)' },
      { key: 'wear', label: 'استهلاك الطابعة وصيانتها', sub: '', v: per(wear + maint), color: 'var(--c7)' },
      { key: 'fail', label: 'احتياط الفشل', sub: num(s.failRate) + '%', v: per(failCost), color: 'var(--c6)' },
      { key: 'extras', label: 'الإضافات', sub: extraLines.map(l => l.name + (l.q > 1 ? ' ×' + l.q : '')).join('، '), v: extras, color: 'var(--c3)' },
      { key: 'labor', label: 'شغل اليد', sub: fmt(laborMin, 1) + ' دقيقة', v: labor, color: 'var(--c5)' }
    ];
    // ميدالية كليكرات بالاسم: الطباعة وشغل اليد لكليكر (حرف) واحد، ونضربها في عدد الحروف
    if (units > 1) parts.forEach(p => { if (p.key !== 'extras') p.v *= units; });
    const cost = parts.reduce((a, p) => a + p.v, 0);
    const raw = cost * (1 + num(job.margin) / 100);
    const manual = num(job.manualPrice);
    const price = manual > 0 ? manual : roundPrice(raw, s.rounding);
    return { hours, pieces, grams, filLines, purgeG, kwh, filCost, purgeCost, elec, wear, maint, plateBase, failCost, plateTotal, labor, laborMin, extras, parts, cost, raw, price, units, manual: manual > 0, profit: price - cost };
  }

  function ceilTo(x, step) { return Math.ceil(x / step - 1e-9) * step; }
  function roundPrice(x, mode) {
    if (x <= 0) return 0;
    switch (String(mode)) {
      case '0.5': return ceilTo(x, 0.5);
      case '1': return ceilTo(x, 1);
      case '5': return Math.max(5, ceilTo(x, 5));
      case '9': return x < 10 ? ceilTo(x, 1) : ceilTo(x + 1, 10) - 1;
      default: return Math.round(x * 100) / 100;
    }
  }
  function tierPrice(price, disc) { return ceilTo(price * (1 - num(disc) / 100), 0.5); }

  // ---------- رسم صفحة الحساب ----------
  function renderTemplates() {
    $('#templates').innerHTML = TEMPLATES.map(t =>
      `<button class="tpl ${J.tpl === t.key ? 'on' : ''}" data-tpl="${t.key}"><span class="e">${(window.ICONS || window.ICONS3D || {})[t.key] || t.icon || t.emoji}</span><b>${t.title}</b><small>${t.sub}</small></button>`).join('');
  }

  function renderFilRows() {
    const opts = S.filaments.map(f => `<option value="${f.id}">‏${esc(f.name)}‏ — ${fmt(num(f.price) / Math.max(1, num(f.spool)) * 1000)} ر.س للكيلو</option>`).join('');
    $('#filRows').innerHTML = J.fil.map((r, i) => {
      const f = S.filaments.find(x => x.id === r.f) || S.filaments[0] || {};
      return `<div class="fil-row">
        <label class="field">${i === 0 ? 'النوع' : 'لون / نوع ' + (i + 1)}
          <select data-fil="${i}" data-fk="f">${opts}</select></label>
        <label class="field"><span><span class="dot" style="background:${esc(f.color || '#ccc')}"></span>كم جرام؟</span>
          <input type="number" min="0" step="0.1" inputmode="decimal" data-fil="${i}" data-fk="g" value="${r.g}"></label>
        ${J.fil.length > 1 ? `<button class="icon-btn" data-delfil="${i}" title="احذف" aria-label="احذف">${TRASH}</button>` : '<span style="width:42px"></span>'}
      </div>`;
    }).join('');
    J.fil.forEach((r, i) => { const sel = $(`select[data-fil="${i}"]`); sel.value = r.f; if (sel.value !== r.f && S.filaments[0]) { r.f = S.filaments[0].id; sel.value = r.f; } });
  }

  function renderExtrasPick() {
    const p = piecesOf(J);
    $('#linkExtras').checked = !!J.linkExtras;
    $('#linkHint').textContent = J.linkExtras ? `شغّال — لو غيّرت عدد القطع (${p}) تتغير الإضافات معه` : 'طافي — الإضافات ثابتة مهما غيّرت عدد القطع';
    $('#extrasPick').innerHTML = S.extras.map(e => {
      const q = num((J.extras || {})[e.id]);
      const per = q / p;
      return `<div class="extra ${q > 0 ? 'on' : ''}">
        <span class="e">${extraIcon(e)}</span>
        <span class="t">${esc(e.name)}<small>${fmt(num(e.price))} ر.س للحبة${q > 0 && p > 1 ? ` · ${fmt(per)} لكل قطعة` : ''}</small></span>
        <div class="stepper"><button data-ex="${e.id}" data-d="-1">−</button><input type="number" min="0" data-exq="${e.id}" value="${q}"><button data-ex="${e.id}" data-d="1">+</button></div>
      </div>`;
    }).join('') || '<p class="hint">ما فيه إضافات — أضفها من الإعدادات.</p>';
  }

  function fillJobInputs() {
    $$('[data-job]').forEach(el => { const k = el.dataset.job; el.value = J[k] ?? ''; });
    $('#marginVal').textContent = num(J.margin);
    $('#purgeHint').textContent = fmt(num(S.purgePerChange), 1);
  }

  // ---------- كم كليكر (حرف) في الميدالية ----------
  const HARAKAT = /[\u064B-\u0652\u0640]/g;
  const isAr = c => /[\u0621-\u064A]/.test(c);
  function lettersOf(text, mode) {
    if (mode === 'en') return [...text].filter(c => /[A-Za-z]/.test(c)).map(c => c.toUpperCase());
    return [...text.replace(HARAKAT, '')].filter(isAr);
  }
  function englishOf(name) {
    try { return window.Translit ? window.Translit.toEnglish(name).text : name; } catch (e) { return name; }
  }
  function clickText() { return (J.ckMode || 'ar') === 'en' ? (J.ckEn || '') : (J.ckName || ''); }
  function renderClickers(r) {
    const box = $('#ckKeys'); if (!box) return;
    const mode = J.ckMode || 'ar';
    $$('[data-ckmode]').forEach(b => b.classList.toggle('on', b.dataset.ckmode === mode));
    const en = $('#ckEnRow'); if (en) en.hidden = mode !== 'en';
    const chars = lettersOf(clickText(), mode);
    box.dir = mode === 'en' ? 'ltr' : 'rtl';
    box.innerHTML = chars.length ? chars.map(c => `<span class="kc">${esc(c)}</span>`).join('') : '<span class="hint">اكتب الاسم ونعدّ الحروف لك</span>';
    const sum = $('#ckSum');
    if (sum) sum.innerHTML = r.units > 1 ? `الميدالية فيها <b>${r.units}</b> كليكرات، وتكلفتها كلها <b>${fmt(r.cost)}</b> ريال` : 'كليكر واحد (سعر حرف واحد)';
  }
  function syncClickersFromName() {
    const n = lettersOf(clickText(), J.ckMode || 'ar').length;
    if (n > 0) J.clickers = n;
  }

  function renderAll() {
    renderTemplates(); renderFilRows(); renderExtrasPick(); fillJobInputs(); renderResult();
  }

  function renderResult() {
    const r = compute(J);
    $('#rPrice').textContent = fmt(r.price);
    $('#rCost').textContent = fmtR(r.cost);
    $('#rProfit').textContent = fmtR(r.profit);
    $('#rProfit').parentElement.classList.toggle('neg', r.profit < 0);
    $('#mPrice').textContent = fmt(r.price);
    $('#mProfit').textContent = fmtR(r.profit);
    const msg = $('#rMsg');
    msg.classList.remove('bad');
    if (r.cost <= 0) msg.textContent = 'اكتب الجرامات والوقت عشان نحسب 👆';
    else if (r.profit <= 0) { msg.textContent = '⚠️ بهالسعر تخسر! زيد الربح'; msg.classList.add('bad'); }
    else {
      const n = r.pieces > 1 ? r.pieces : 10;
      msg.textContent = (r.manual ? `سعر يدوي — ربحك ${Math.round((r.price / r.cost - 1) * 100)}% فوق التكلفة. ` : '')
        + `كل قطعة تكسب منها ${fmtR(r.profit)} ريال — لو بعت ${n} تكسب ${fmtR(r.profit * n)} ريال`;
    }
    const mr = $('#manualNote');
    if (mr) mr.textContent = r.manual ? `بالحساب كان بيطلع ${fmt(roundPrice(r.raw, S.rounding))} ريال (ربح ${num(J.margin)}%)` : '';
    renderClickers(r);
    // معاينة السعر تحت شريط الربح مباشرة
    $('#mlPrice').innerHTML = sar(r.price);
    $('#mlProfit').innerHTML = sar(r.profit);
    $('#mlBatchBox').hidden = r.pieces <= 1;
    $('#mlN').textContent = r.pieces;
    $('#mlBatch').innerHTML = sar(r.price * r.pieces);
    $('#mlBatchProfit').innerHTML = sar(r.profit * r.pieces);
    $$('.margin-live i').forEach(i => i.classList.toggle('neg', r.profit <= 0));
    // مجموع الطبعة كاملة حسب عدد القطع المختار
    const batch = $('#rBatch');
    batch.hidden = r.pieces <= 1 || r.cost <= 0;
    if (!batch.hidden) {
      $('#bN').textContent = r.pieces;
      $('#bPrice').textContent = fmtR(r.price * r.pieces);
      $('#bCost').textContent = fmtR(r.cost * r.pieces);
      $('#bProfit').textContent = fmtR(r.profit * r.pieces);
    }
    const total = r.cost || 1;
    $('#rBar').innerHTML = r.parts.filter(p => p.v > 0).map(p => `<span title="${p.label}" style="width:${p.v / total * 100}%;background:${p.color}"></span>`).join('');
    $('#rBreak').innerHTML = r.parts.filter(p => p.v > 0.0001).map(p =>
      `<li><span class="sq" style="background:${p.color}"></span><span class="lbl">${p.label}${p.sub ? `<small>${esc(p.sub)}</small>` : ''}</span><b>${fmt(p.v)}</b></li>`).join('')
      + `<li class="total"><span class="lbl">التكلفة</span><b>${fmt(r.cost)}</b></li>`
      + `<li><span class="lbl">+ ربح ${num(J.margin)}%</span><b>${fmt(r.raw - r.cost)}</b></li>`
      + (Math.abs(r.price - r.raw) > 0.004 ? `<li><span class="lbl">${r.manual ? 'فرق السعر اليدوي' : '+ تقريب لسعر حلو'}</span><b>${fmt(r.price - r.raw)}</b></li>` : '')
      + `<li class="total"><span class="lbl">سعر البيع</span><b>${fmt(r.price)}</b></li>`;
    $('#rPlate').innerHTML = [
      ['الوقت', fmt(r.hours, 2) + ' ساعة'], ['الجرامات', fmt(r.grams) + ' جم + هدر ' + fmt(r.purgeG) + ' جم'],
      ...r.filLines.map(l => ['فلامنت ' + l.name, fmt(l.c)]),
      ['هدر الألوان', fmt(r.purgeCost)], ['الكهرباء (' + fmt(r.kwh, 3) + ' ك.و.س)', fmt(r.elec)],
      ['اهتلاك الطابعة', fmt(r.wear)], ['الصيانة', fmt(r.maint)],
      ['تكلفة الطبعة', fmt(r.plateBase)], ['+ احتياط فشل ' + num(S.failRate) + '%', fmt(r.failCost)],
      ['تكلفة الطبعة كاملة', fmt(r.plateTotal)], ['÷ عدد القطع', r.pieces], ['طباعة القطعة الوحدة', fmt(r.plateTotal / r.pieces)]
    ].map(([a, b]) => `<li><span class="lbl">${esc(a)}</span><b>${esc(b)}</b></li>`).join('');

    $('#rTiers').innerHTML = S.tiers.slice().sort((a, b) => a.qty - b.qty).map(t => {
      const u = num(t.disc) ? tierPrice(r.price, t.disc) : r.price;
      const q = Math.max(1, num(t.qty)); const pr = (u - r.cost) * q;
      return `<tr class="${u < r.cost ? 'loss' : ''}"><td>${q}</td><td>${num(t.disc)}%</td><td class="u">${fmt(u)}</td><td>${fmt(u * q)}</td><td>${u < r.cost ? '⚠️ ' : ''}${fmt(pr)}</td></tr>`;
    }).join('');
    const cq = Math.max(1, num($('#customQty').value)), cd = num($('#customDisc').value);
    const cu = cd ? tierPrice(r.price, cd) : r.price;
    $('#customOut').innerHTML = `${cq} حبة × ${fmt(cu)} = <b>${sar(cu * cq)}</b><small class="hint">ربحك ${sar((cu - r.cost) * cq)}${cu < r.cost ? ' ⚠️ خسارة' : ''}</small>`;
    save(KEY_JOB, J);
    return r;
  }

  // ---------- أحداث صفحة الحساب ----------
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.job !== undefined) {
      const k = el.dataset.job;
      J[k] = (el.type === 'number' || el.type === 'range') ? el.value : el.value;
      if (k === 'margin') { $('#marginVal').textContent = num(el.value); }
      if (k === 'pieces') { onPiecesChanged(); renderExtrasPick(); }
      if (k === 'ckName') { J.ckEn = englishOf(J.ckName); const e = $('#ckEn'); if (e) e.value = J.ckEn; syncClickersFromName(); fillJobInputs(); }
      if (k === 'ckEn') { syncClickersFromName(); fillJobInputs(); }
      renderResult();
    } else if (el.dataset.fil !== undefined) {
      const i = +el.dataset.fil; J.fil[i][el.dataset.fk] = el.dataset.fk === 'g' ? el.value : el.value;
      if (el.dataset.fk === 'f') renderFilRows();
      renderResult();
    } else if (el.dataset.exq !== undefined) {
      setExtraQty(el.dataset.exq, el.value);
      el.closest('.extra').classList.toggle('on', num(el.value) > 0);
      renderResult();
    } else if (el.id === 'linkExtras') {
      J.linkExtras = el.checked;
      for (const k in J.extras) J.exPer[k] = num(J.extras[k]) / piecesOf(J); // يبدأ الربط من الكميات الحالية
      renderExtrasPick(); renderResult();
    } else if (el.id === 'customQty' || el.id === 'customDisc') renderResult();
    else if (el.dataset.set !== undefined) onSettingInput(el);
    else if (el.dataset.ft !== undefined || el.dataset.et !== undefined || el.dataset.tt !== undefined) onTableInput(el);
    else if (el.id === 'prodSearch') renderProducts();
  });
  document.addEventListener('change', e => { if (e.target.dataset.fil !== undefined && e.target.dataset.fk === 'f') renderFilRows(); });

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tpl) {
      const t = TEMPLATES.find(x => x.key === b.dataset.tpl);
      J = newJob(t.job); J.tpl = t.key; J.margin = S.margin; editingId = null; renderAll();
    } else if (b.dataset.step) {
      const k = b.dataset.step; J[k] = Math.max(1, num(J[k]) + num(b.dataset.d));
      if (k === 'pieces') { onPiecesChanged(); renderExtrasPick(); }
      fillJobInputs(); renderResult();
    } else if (b.dataset.ex) {
      setExtraQty(b.dataset.ex, num(J.extras[b.dataset.ex]) + num(b.dataset.d)); renderExtrasPick(); renderResult();
    } else if (b.dataset.delfil !== undefined) {
      J.fil.splice(+b.dataset.delfil, 1); renderFilRows(); renderResult();
    } else if (b.dataset.ckmode) {
      J.ckMode = b.dataset.ckmode;
      if (J.ckMode === 'en' && !J.ckEn) J.ckEn = englishOf(J.ckName || '');
      syncClickersFromName(); fillJobInputs(); renderResult();
    } else if (b.id === 'clearManual') {
      J.manualPrice = ''; fillJobInputs(); renderResult();
    } else if (b.dataset.margin) {
      J.margin = +b.dataset.margin; fillJobInputs(); renderResult();
    } else if (b.dataset.tab) showTab(b.dataset.tab);
  });

  $('#addFil').onclick = () => { const used = J.fil.map(r => r.f); const f = S.filaments.find(x => !used.includes(x.id)) || S.filaments[0]; J.fil.push({ f: f.id, g: 0 }); if (J.fil.length > 1 && !num(J.colorChanges)) J.colorChanges = J.fil.length - 1; renderFilRows(); fillJobInputs(); renderResult(); };
  $('#newJob').onclick = () => { J = newJob(TEMPLATES[TEMPLATES.length - 1].job); J.tpl = 'blank'; editingId = null; renderAll(); toast('صفحة جديدة ✨'); };
  $('#copyPrice').onclick = async () => {
    const r = compute(J);
    const txt = `${J.emoji || ''} ${J.name || 'القطعة'}: ${fmt(r.price)} ر.س` + S.tiers.filter(t => num(t.disc) > 0).map(t => `\n• ${t.qty} حبات وفوق: ${fmt(tierPrice(r.price, t.disc))} ر.س للحبة`).join('');
    try { await navigator.clipboard.writeText(txt); toast('انسخ السعر 📋'); } catch (err) { toast('ما قدرت أنسخ — السعر: ' + fmt(r.price)); }
  };

  // ---------- قراءة الملف ----------
  const drop = $('#drop');
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) handleFile(f); });
  $('#fileInput').addEventListener('change', e => { const f = e.target.files[0]; if (f) handleFile(f); e.target.value = ''; });

  let lastPlates = [];
  async function handleFile(file) {
    const box = $('#fileResult'); box.hidden = false; box.classList.remove('err'); box.textContent = '⏳ أقرأ الملف…';
    try {
      const res = await PrintFile.parseFile(file);
      if (res.error) { box.classList.add('err'); box.textContent = '⚠️ ' + res.error; return; }
      lastPlates = res.plates;
      const fname = file.name.replace(/\.gcode\.3mf$|\.3mf$|\.gcode$/i, '');
      if (!J.name || J.tpl) { J.name = fname; }
      applyPlate(0);
      if (res.plates.length > 1) {
        box.innerHTML += `<label class="field">الملف فيه ${res.plates.length} صحون — اختار:
          <select id="plateSel">${res.plates.map((p, i) => `<option value="${i}">صحن ${p.index} — ${fmt(p.grams)} جم · ${fmtDur(p.seconds)}</option>`).join('')}</select></label>`;
        $('#plateSel').onchange = e => applyPlate(+e.target.value, true);
      }
    } catch (err) {
      box.classList.add('err'); box.textContent = '⚠️ ما قدرت أقرأ الملف: ' + err.message;
    }
  }
  function fmtDur(s) { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return (h ? h + 'س ' : '') + m + 'د'; }
  function matchFil(type) {
    const t = (type || '').toLowerCase();
    if (!t) return null;
    const f = S.filaments.find(x => x.name.toLowerCase() === t) || S.filaments.find(x => t.includes(x.name.toLowerCase().split(' ')[0]) && (t.includes('silk') === x.name.toLowerCase().includes('silk')));
    return f ? f.id : null;
  }
  function applyPlate(i, keepSelect) {
    const p = lastPlates[i]; if (!p) return;
    const s = Math.round(p.seconds);
    J.hours = Math.floor(s / 3600); J.minutes = Math.round((s % 3600) / 60);
    if (J.minutes === 60) { J.hours++; J.minutes = 0; }
    const fils = (p.filaments || []).filter(f => f.grams > 0);
    if (fils.length) J.fil = fils.map(f => ({ f: matchFil(f.type) || (J.fil[0] || {}).f || S.filaments[0].id, g: +f.grams.toFixed(2) }));
    else J.fil = [{ f: (J.fil[0] || {}).f || S.filaments[0].id, g: +(+p.grams).toFixed(2) }];
    // وزن الملف يشمل هدر التبديل والبرج، فما نحسبه مرتين
    J.colorChanges = 0;
    J.tpl = null;
    const box = $('#fileResult');
    const html = `✅ <b>لقيتها:</b> ${fmt(p.grams)} جرام · ${fmtDur(p.seconds)}${fils.length > 1 ? ' · ' + fils.length + ' ألوان' : ''}${p.colorChanges ? ' · ' + p.colorChanges + ' تبديلة لون' : ''}${p.objects ? ' · ' + p.objects + ' قطعة على الصحن' : ''}
      <br><small>الوزن من الملف يشمل هدر تبديل الألوان والبرج، فخلّينا «تبديلات الألوان» صفر. لا تنسى تكتب كم قطعة في الطبعة.</small>`;
    if (keepSelect) { const sel = box.querySelector('label'); box.innerHTML = html; if (sel) box.appendChild(sel); }
    else box.innerHTML = html;
    if (p.objects > 1 && num(J.pieces) <= 1) { J.pieces = p.objects; onPiecesChanged(); }
    renderAll();
  }

  // ---------- حفظ المنتجات ----------
  $('#saveProd').onclick = () => {
    const r = compute(J);
    if (r.cost <= 0) { toast('اكتب الجرامات والوقت أول 👆'); return; }
    let name = (J.name || '').trim();
    if (!name) { toast('اكتب اسم المنتج أول ✍️'); const n = $('#jobName'); n.focus(); n.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    const existing = editingId && products.find(p => p.id === editingId);
    const rec = { id: existing ? existing.id : uid(), name, emoji: J.emoji || '📦', job: clone(J), price: r.price, cost: r.cost, profit: r.profit, date: new Date().toISOString() };
    if (existing) Object.assign(existing, rec); else products.unshift(rec);
    editingId = rec.id;
    save(KEY_PROD, products); renderProducts();
    toast(existing ? 'تحدّث المنتج ✅' : 'انحفظ في منتجاتي 💾');
  };

  function renderProducts() {
    $('#prodCount').textContent = products.length;
    const q = ($('#prodSearch').value || '').trim();
    const list = products.filter(p => !q || p.name.includes(q));
    $('#prodEmpty').style.display = products.length ? 'none' : '';
    $('#products').innerHTML = list.map(p => {
      const now = compute(p.job);
      const changed = Math.abs(now.price - p.price) > 0.009;
      return `<div class="prod">
        <div class="ph"><span class="e">${esc(p.emoji)}</span><b>${esc(p.name)}<small>${new Date(p.date).toLocaleDateString('ar-SA-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' })}</small></b></div>
        <div class="pp"><div class="p">السعر<b>${fmt(p.price)}</b></div><div>التكلفة<b>${fmt(p.cost)}</b></div><div class="g">الربح<b>${fmt(p.profit)}</b></div></div>
        ${changed ? `<small class="hint">⚡ بالإعدادات الحالية صار سعره ${fmt(now.price)} ر.س</small>` : ''}
        <div class="pa"><button class="btn ghost small" data-open="${p.id}">افتح</button><button class="btn ghost small" data-dup="${p.id}">نسخة</button><button class="btn ghost small" data-del="${p.id}" aria-label="احذف">${TRASH}</button></div>
      </div>`;
    }).join('');
  }
  $('#products').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const p = products.find(x => x.id === (b.dataset.open || b.dataset.dup || b.dataset.del)); if (!p) return;
    if (b.dataset.open) { J = normalizeJob(clone(p.job)); J.tpl = null; editingId = p.id; renderAll(); showTab('calc'); toast('فتحت «' + p.name + '»'); }
    else if (b.dataset.dup) { J = normalizeJob(clone(p.job)); J.tpl = null; J.name = p.name + ' (نسخة)'; editingId = null; renderAll(); showTab('calc'); }
    else if (b.dataset.del && armed(b, 'احذف؟')) { products = products.filter(x => x !== p); if (editingId === p.id) editingId = null; save(KEY_PROD, products); renderProducts(); }
  });
  $('#exportBtn').onclick = () => {
    const blob = new Blob([JSON.stringify({ app: 'tasira', v: 1, settings: S, products }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'تسعيرة-نسخة-' + new Date().toISOString().slice(0, 10) + '.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('#importFile').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.products)) throw new Error();
      const ids = new Set(products.map(p => p.id));
      products = products.concat(d.products.filter(p => !ids.has(p.id)));
      if (d.settings) { S = Object.assign(clone(DEFAULT_SETTINGS), d.settings); save(KEY_SET, S); renderSettings(); }
      save(KEY_PROD, products); renderProducts(); renderAll(); toast('رجعت النسخة ✅');
    } catch (err) { toast('الملف مو نسخة تسعيرة صالحة'); }
    e.target.value = '';
  });

  // ---------- الإعدادات ----------
  function renderSettings() {
    $$('[data-set]').forEach(el => el.value = S[el.dataset.set]);
    $('#filTable').innerHTML = S.filaments.map((f, i) => `<tr>
      <td><input data-ft="${i}" data-k="name" value="${esc(f.name)}"></td>
      <td><input type="number" min="0" data-ft="${i}" data-k="price" value="${f.price}"></td>
      <td><input type="number" min="1" data-ft="${i}" data-k="spool" value="${f.spool}"></td>
      <td class="ppg">${fmt(num(f.price) / Math.max(1, num(f.spool)), 3)}</td>
      <td><button class="icon-btn" data-delft="${i}" aria-label="احذف">${TRASH}</button></td></tr>`).join('');
    $('#extraTable').innerHTML = S.extras.map((x, i) => `<tr>
      <td class="em"><input data-et="${i}" data-k="emoji" value="${esc(x.emoji)}"></td>
      <td><input data-et="${i}" data-k="name" value="${esc(x.name)}"></td>
      <td><input type="number" min="0" step="0.05" data-et="${i}" data-k="price" value="${x.price}"></td>
      <td><button class="icon-btn" data-delet="${i}" aria-label="احذف">${TRASH}</button></td></tr>`).join('');
    $('#tierTable').innerHTML = S.tiers.map((t, i) => `<tr>
      <td><input type="number" min="1" data-tt="${i}" data-k="qty" value="${t.qty}"></td>
      <td><input type="number" min="0" max="90" data-tt="${i}" data-k="disc" value="${t.disc}"></td>
      <td><button class="icon-btn" data-deltt="${i}" aria-label="احذف">${TRASH}</button></td></tr>`).join('');
  }
  function settingsChanged() { save(KEY_SET, S); renderFilRows(); renderExtrasPick(); fillJobInputs(); renderResult(); renderProducts(); }
  function onSettingInput(el) {
    const k = el.dataset.set; S[k] = el.tagName === 'SELECT' ? el.value : num(el.value); settingsChanged();
  }
  function onTableInput(el) {
    const k = el.dataset.k, isNum = el.classList.contains('numin');
    const v = isNum ? num(el.value) : el.value;
    if (el.dataset.ft !== undefined) { S.filaments[+el.dataset.ft][k] = v; const td = el.closest('tr').querySelector('.ppg'); const f = S.filaments[+el.dataset.ft]; td.textContent = fmt(num(f.price) / Math.max(1, num(f.spool)), 3); }
    if (el.dataset.et !== undefined) S.extras[+el.dataset.et][k] = v;
    if (el.dataset.tt !== undefined) S.tiers[+el.dataset.tt][k] = v;
    settingsChanged();
  }
  $('#tab-settings').addEventListener('change', e => { if (e.target.tagName === 'SELECT' && e.target.dataset.set) onSettingInput(e.target); });
  $('#tab-settings').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.delft !== undefined) { if (S.filaments.length <= 1) return toast('لازم يبقى نوع واحد على الأقل'); S.filaments.splice(+b.dataset.delft, 1); }
    else if (b.dataset.delet !== undefined) S.extras.splice(+b.dataset.delet, 1);
    else if (b.dataset.deltt !== undefined) S.tiers.splice(+b.dataset.deltt, 1);
    else if (b.id === 'addFilType') S.filaments.push({ id: uid(), name: 'نوع جديد', color: '#999999', price: 80, spool: 1000 });
    else if (b.id === 'addExtra') S.extras.push({ id: uid(), emoji: '⭐', name: 'إضافة جديدة', price: 1 });
    else if (b.id === 'addTier') S.tiers.push({ qty: 100, disc: 25 });
    else if (b.id === 'resetSettings') { if (!armed(b)) return; S = clone(DEFAULT_SETTINGS); toast('رجعت الإعدادات الأصلية ♻️'); }
    else return;
    renderSettings(); settingsChanged();
  });

  // ---------- عام ----------
  function showTab(t) {
    $$('.tab').forEach(x => x.classList.toggle('active', x.dataset.tab === t));
    $$('.page').forEach(x => x.classList.toggle('active', x.id === 'tab-' + t));
    document.body.classList.toggle('on-calc', t === 'calc');
    if (t === 'products') renderProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  let tt; function toast(m) { const el = $('#toast'); el.textContent = m; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2200); }

  const kid = $('#kidMode');
  kid.checked = !!load(KEY_KID, false); document.body.classList.toggle('kid', kid.checked);
  kid.onchange = () => { document.body.classList.toggle('kid', kid.checked); save(KEY_KID, kid.checked); toast(kid.checked ? 'هلا خالد 👋 الشاشة صارت أبسط' : 'رجعت كل الخيارات'); };

  // الأرقام في الخانات تكون إنجليزية (123) مثل باقي الصفحة
  // (كروم يعرض خانات type=number بأرقام عربية إذا لغة الجهاز عربي، فنحولها خانات نص رقمية)
  const latinNums = () => $$('input[type=number]').forEach(i => {
    i.type = 'text'; i.classList.add('numin');
    if (!i.inputMode) i.inputMode = (i.step && i.step.includes('.')) ? 'decimal' : 'numeric';
    i.autocomplete = 'off';
  });
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.classList && el.classList.contains('numin') && /[٠-٩۰-۹٫،]/.test(el.value)) {
      el.value = toLatin(el.value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }, true);
  new MutationObserver(latinNums).observe(document.body, { childList: true, subtree: true });

  $('#mini').onclick = () => $('.price-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  document.body.classList.add('on-calc');

  renderSettings(); renderAll(); renderProducts(); latinNums();
  window.Tasira = { compute, roundPrice, get S() { return S; }, get J() { return J; } }; // للفحص
})();
