import {
  fileToImage, loadImage, imgSize, backgroundMask, shapeMask, autoK, quantize, components,
  maskToPolys, fieldToPolys, polysBounds, textField, rgbToHex, hexToRgb, luminance,
} from './imaging.js?v=e9050c3472';
import { initManifold, buildClicker, buildKeyStrip, buildNameTag } from './geometry.js?v=e9050c3472';
import { threeMF, stlZip, download } from './export.js?v=e9050c3472';
import { SAMPLES, svgUrl, TIPS, attachIcon, trendArt } from './art.js?v=e9050c3472';
import { CATS, WEIGHT_NAMES, inCat, AR_LETTER, NO_LEFT_JOIN, allFonts, fontBy, loadFont, applyKashida, hasArabic, addUserFont, removeUserFont, loadUserFonts } from './fonts.js?v=e9050c3472';
import { toEnglish } from './translit.js?v=e9050c3472';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

// ---------------------------------------------------------------- constants
const HERO_FONTS_LATIN = ['Pacifico', 'Pixelify Sans', 'Lobster', 'Modak', 'Creepster', 'Titan One', 'Press Start 2P', 'Bubblegum Sans', 'Rye', 'Fredoka', 'Slackey', 'Bungee', 'Pirata One', 'Russo One'];
const HERO_FONTS = ['Lalezar', 'Aref Ruqaa', 'Reem Kufi', 'Cairo', 'Ruwudu', 'Marhey', 'Rakkas', 'Amiri', 'Jomhuria', 'Lemonada', 'Kufam', 'Blaka', 'Alexandria', 'Changa'];

const PRESETS = [
  ['#FFFFFF', 'أبيض'], ['#F5E6C8', 'بيج'], ['#C9C9C9', 'رمادي فاتح'], ['#7D7F7C', 'رمادي'], ['#1A1A1A', 'أسود'], ['#24132F', 'بنفسجي غامق'], ['#7A4A2A', 'بني'], ['#C9A227', 'ذهبي'],
  ['#FFD200', 'أصفر'], ['#FFA51F', 'برتقالي فاتح'], ['#FF6A13', 'برتقالي'], ['#E1251B', 'أحمر'], ['#F7A8C4', 'وردي'], ['#E8417A', 'فوشي'], ['#8E44AD', 'بنفسجي'], ['#B7A3E8', 'لافندر'],
  ['#1F5FBF', 'أزرق'], ['#5BC0EB', 'سماوي'], ['#0E7C86', 'تركوازي'], ['#2E9E44', 'أخضر'], ['#9ACD32', 'فسفوري'], ['#1D4D2B', 'زيتي'], ['#F2C9A0', 'جلدي'], ['#A8DADC', 'نعناعي'],
];

const SIDES = [['top', 'فوق'], ['right', 'يمين'], ['left', 'يسار'], ['bottom', 'تحت']];
// clickers and key strips hang from the flexi loop (the old round tab stays only on flat name tags)
const ATTACH = [['none', 'بدون'], ['loop', 'حلقة فليكسي'], ['two', 'فتحتين'], ['slot', 'شريط']];
const ATTACH_TAG = [['none', 'بدون'], ['ring', 'حلقة'], ['two', 'فتحتين'], ['slot', 'شريط']];
const attachType = () => (state.mode === 'tag' ? (state.attach.type === 'loop' ? 'ring' : state.attach.type) : (state.attach.type === 'ring' ? 'loop' : state.attach.type));

// ---------------------------------------------------------------- state
const state = {
  mode: 'image',
  step: null,
  img: null, imgW: 0, imgH: 0,
  crop: { x: 0, y: 0, w: 1, h: 1 },
  shape: 'original', removeBg: true, bgTol: 42,
  art: null, K: null,
  slots: [], clusterSlot: [], override: new Map(), selSlot: 0,
  capSlot: 0, baseSlot: 0,
  size: 32, margin: 1.6, reliefs: {},
  attach: { type: 'loop', side: 'top' },
  baseText: '', baseFont: 'Cairo', texture: 'none',
  adv: { clear: 0.5, stemTol: 0, inlay: 0.8, protrude: 3, wall: 2.2 },
  name: {
    text: 'فهد', font: 'Lalezar', weight: 400, size: 14, thicken: 0.1, shape: 'contour', margin: 2.4, border: true, borderW: 1.4, relief: 0.6,
    scaleX: 1, skew: 0, kashida: 0, lineH: 1.2, align: 'center', spacing: 0,
  },
  fontCat: 'all', fontQuery: '',
  tag: { style: 'stack', puffy: false, outline: 1.6, border: 2.2, baseT: 2.4, midH: 1.0, topH: 1.2, initial: false, initialChar: '', initialFont: 'Bebas Neue', initialSize: 40, groove: true },
  keys: { colorMode: 'alt', dividers: true, letterSize: 10, relief: 0.6, upper: true, joined: false, shape: 'keyboard', flexi: false },
  view: 'assembled',
  result: null,
};

let viewer = null, ViewerMod = null;

// ---------------------------------------------------------------- theme
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem('kabsa-theme', t);
  viewer?.setTheme(t === 'dark');
}
$$('.theme-toggle').forEach(b => b.addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')));
applyTheme(localStorage.getItem('kabsa-theme') || 'light');

// ---------------------------------------------------------------- toast
let toastT;
function toast(msg, ms = 2800) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms);
}

// ---------------------------------------------------------------- colour popover
let popCb = null;
const pop = $('#colorPop');
$('#popGrid').innerHTML = PRESETS.map(([c, n]) => `<button style="background:${c}" data-c="${c}" title="${n}"></button>`).join('');
$('#popGrid').addEventListener('click', e => { const c = e.target.dataset.c; if (c && popCb) { popCb(c); closePop(); } });
$('#popInput').addEventListener('input', e => popCb && popCb(e.target.value.toUpperCase()));
function openColor(anchor, hex, cb) {
  popCb = cb;
  $('#popInput').value = hex;
  pop.hidden = false;
  const r = anchor.getBoundingClientRect();
  const pw = pop.offsetWidth, ph = pop.offsetHeight;
  let left = Math.min(window.innerWidth - pw - 8, Math.max(8, r.left + r.width / 2 - pw / 2));
  let top = r.bottom + 8; if (top + ph > window.innerHeight - 8) top = r.top - ph - 8;
  pop.style.left = left + 'px'; pop.style.top = top + 'px';
}
let onPopClose = null;
function closePop() {
  pop.hidden = true; popCb = null;
  const f = onPopClose; onPopClose = null; if (f) f();
}
document.addEventListener('pointerdown', e => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('[data-color-anchor]')) closePop(); });

// ---------------------------------------------------------------- landing
const fileInput = $('#fileInput');
$$('[data-pick]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); fileInput.click(); }));
fileInput.addEventListener('change', () => { const f = fileInput.files[0]; fileInput.value = ''; if (f) handleFile(f); });

$$('[data-dropzone]').forEach(dz => {
  dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('drag'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('drag'));
  dz.addEventListener('drop', e => {
    e.preventDefault(); dz.classList.remove('drag');
    const f = e.dataTransfer.files[0]; if (f) handleFile(f);
  });
});
window.addEventListener('paste', e => {
  const item = [...(e.clipboardData?.items || [])].find(i => i.type.startsWith('image/'));
  if (item && !$('#landing').hidden) handleFile(item.getAsFile());
});

let heroProduct = 'name';
const PRODUCT_GO = { name: 'سوّه كليكر', tag: 'سوّه ميدالية', keys: 'سوّه كيبورد' };
const PRODUCT_LABEL = { name: 'اكتب الاسم اللي تبيه كليكر', tag: 'اكتب الاسم اللي تبيه ميدالية', keys: 'اكتب الحروف اللي تبيها على الأزرار' };
$$('[data-mode-tab]').forEach(t => t.addEventListener('click', () => {
  $$('[data-mode-tab]').forEach(x => x.classList.toggle('active', x === t));
  $$('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== t.dataset.modeTab; });
  if (t.dataset.product) {
    heroProduct = t.dataset.product;
    $('#heroNameGo').textContent = PRODUCT_GO[heroProduct];
    $('.name-label').textContent = PRODUCT_LABEL[heroProduct];
  }
  if (t.dataset.modeTab === 'name') $('#heroName').focus();
}));
function startProduct(p, text) {
  if (p === 'tag') startTag(text);
  else if (p === 'keys') startKeys(text);
  else if (p === 'pill') { state.name.shape = 'pill'; startName(text); }
  else startName(text);
}
$$('[data-start-product]').forEach(b => b.addEventListener('click', () => startProduct(b.dataset.startProduct, $('#heroName').value)));

$('#sampleRow').innerHTML = SAMPLES.map((s, i) => `<button class="sample" data-sample="${i}" title="${s.name}"><img src="${svgUrl(s.svg)}" alt="${s.name}"></button>`).join('');
$('#sampleRow').addEventListener('click', async e => {
  const b = e.target.closest('[data-sample]'); if (!b) return;
  const img = await loadImage(svgUrl(SAMPLES[+b.dataset.sample].svg));
  startImage(img);
});

// hero name
const heroFonts = $('#heroFonts');
let heroLatin = null;
function renderHeroFonts() {
  const latin = !hasArabic($('#heroName').value || 'ف');
  if (latin === heroLatin) return;
  heroLatin = latin;
  const list = latin ? HERO_FONTS_LATIN : HERO_FONTS;
  heroFonts.innerHTML = list.map(fontBy).map(f => `<button data-font="${f.family}" style="font-family:'${f.family}';font-weight:${f.def}">${latin ? escapeHtml($('#heroName').value.split(' ')[0] || f.label) : f.label}</button>`).join('');
  list.forEach(fam => loadFont(fam, fontBy(fam).def, latin ? 'Abc' : 'فهد'));
  const cur = fontBy(state.name.font);
  if ((latin && cur.cat !== 'latin') || (!latin && !cur.ar)) selectFont(list[0]);
  syncHeroFont();
}
$('#heroName').addEventListener('input', () => {
  renderHeroFonts();
  if (heroLatin) $$('button', heroFonts).forEach(b => { b.textContent = $('#heroName').value.split(' ')[0] || fontBy(b.dataset.font).label; });
});
function syncHeroFont() {
  const f = fontBy(state.name.font);
  loadFont(f.family, state.name.weight);
  $('#heroName').style.fontFamily = `'${f.family}'`; $('#heroName').style.fontWeight = state.name.weight;
  $$('button', heroFonts).forEach(b => b.classList.toggle('active', b.dataset.font === f.family));
}
function selectFont(family) {
  const f = fontBy(family);
  state.name.font = f.family;
  state.name.weight = f.def;
  loadFont(f.family, f.def);
}
heroFonts.addEventListener('click', e => { const b = e.target.closest('[data-font]'); if (!b) return; selectFont(b.dataset.font); syncHeroFont(); });
renderHeroFonts();
syncHeroFont();
$('#heroNameGo').addEventListener('click', () => startProduct(heroProduct, $('#heroName').value));
$('#heroName').addEventListener('keydown', e => { if (e.key === 'Enter') startProduct(heroProduct, $('#heroName').value); });
$$('[data-start-name]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); startName($('#heroName').value || 'فهد'); }));

$('#tipsGrid').innerHTML = TIPS.map(t => `<div class="tip"><div class="tip-pair"><figure class="bad">${t.bad}<figcaption>✕ مو كذا</figcaption></figure><figure class="good">${t.good}<figcaption>✓ كذا</figcaption></figure></div><h4>${t.title}</h4><p>${t.text}</p></div>`).join('');
$$('[data-attach-art]').forEach(el => { el.innerHTML = attachIcon(el.dataset.attachArt, true); });
$$('[data-trend-art]').forEach(el => { el.innerHTML = trendArt(el.dataset.trendArt); });
['Pacifico', 'Fredoka', 'Lalezar'].forEach(f => loadFont(f, fontBy(f).def));
$$('[data-go="home"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); goHome(); }));

// names demo canvas
(function namesDemo() {
  const c = $('#namesDemo'); const ctx = c.getContext('2d');
  const demos = [
    ['فهد', 'Lalezar', '#FFA51F', '#24132F'], ['نورة', 'Aref Ruqaa', '#F7A8C4', '#8E2453'], ['Sara', 'Pacifico', '#5BC0EB', '#0F3057'],
    ['عبدالله', 'Reem Kufi', '#9ACD32', '#1D4D2B'], ['ريم', 'Marhey', '#B7A3E8', '#3D246C'], ['HAMAD', 'Bungee', '#FFD200', '#1A1A1A'],
  ];
  let i = 0, alpha = 0;
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  function draw() {
    const [name, fam, capC, inkC] = demos[i];
    const f = fontBy(fam);
    ctx.clearRect(0, 0 , c.width, c.height);
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.font = `${f.def} 112px "${fam}"`;
    ctx.direction = /[؀-ۿ]/.test(name) ? 'rtl' : 'ltr';
    const tw = ctx.measureText(name).width;
    const w = Math.max(300, tw + 140), h = 190, x = (c.width - w) / 2, y = 120;
    // base
    ctx.fillStyle = '#160b1c'; rr(x - 22, y + 64, w + 44, h + 30, 50); ctx.fill();
    ctx.fillStyle = '#2e1a38'; rr(x - 22, y + 30, w + 44, h + 30, 50); ctx.fill();
    // cap side + top
    ctx.fillStyle = shade(capC, -0.28); rr(x, y + 16, w, h, 40); ctx.fill();
    ctx.fillStyle = capC; rr(x, y - 6, w, h, 40); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(x + 14, y + 4, w - 28, 16, 8); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 20; ctx.strokeStyle = '#fff';
    ctx.strokeText(name, c.width / 2, y + h / 2 - 2);
    ctx.fillStyle = inkC; ctx.fillText(name, c.width / 2, y + h / 2 - 2);
    ctx.globalAlpha = 1;
  }
  Promise.all(demos.map(d => loadFont(d[1], fontBy(d[1]).def, d[0]))).then(() => {
    let t0 = performance.now();
    const loop = (t) => {
      const dt = t - t0;
      alpha = dt < 300 ? dt / 300 : dt > 2300 ? Math.max(0, 1 - (dt - 2300) / 300) : 1;
      if (dt > 2600) { i = (i + 1) % demos.length; t0 = t; }
      if (!$('#landing').hidden) draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
})();

function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => amt < 0 ? v * (1 + amt) : v + (255 - v) * amt;
  return rgbToHex([f(r), f(g), f(b)]);
}

// ---------------------------------------------------------------- navigation
function goHome() {
  $('#app').hidden = true; $('#landing').hidden = false; window.scrollTo(0, 0);
  if (location.hash) { try { history.pushState(null, '', location.pathname); } catch { /* sandboxed page */ } }
}
window.addEventListener('popstate', () => { if (!location.hash) { $('#app').hidden = true; $('#landing').hidden = false; } });
$('#backHome').addEventListener('click', goHome);

const MODE_TITLE = { name: 'كليكر اسم', tag: 'ميدالية اسم', keys: 'كيبورد الحروف' };
function stepsFor() {
  return state.mode === 'image'
    ? [['crop', 'الصورة'], ['colors', 'الألوان'], ['design', 'التصميم']]
    : [['design', MODE_TITLE[state.mode]]];
}
function renderStepper() {
  const steps = stepsFor();
  const ci = steps.findIndex(s => s[0] === state.step);
  $('#stepper').innerHTML = steps.map(([k, l], i) => `<li class="${i < ci ? 'done' : i === ci ? 'current' : ''}" data-step="${k}"><b>${i + 1}</b><span>${l}</span></li>`).join('');
}
$('#stepper').addEventListener('click', e => { const li = e.target.closest('li.done'); if (li) goStep(li.dataset.step); });

function openApp() {
  $('#landing').hidden = true; $('#app').hidden = false;
  if (!location.hash) { try { history.pushState(null, '', '#editor'); } catch { /* sandboxed page */ } }
  window.scrollTo(0, 0);
}

async function goStep(step) {
  state.step = step;
  $$('.step').forEach(s => { s.hidden = s.id !== 'step-' + step; });
  renderStepper();
  if (step === 'crop') enterCrop();
  if (step === 'colors') enterColors();
  if (step === 'design') await enterDesign();
}

// ---------------------------------------------------------------- start flows
async function handleFile(file) {
  if (!file.type.startsWith('image/')) return toast('الملف لازم يكون صورة');
  if (file.size > 10 * 1024 * 1024) return toast('الصورة أكبر من 10 ميقا');
  try { startImage(await fileToImage(file)); } catch (err) { toast(err.message); }
}

function startImage(img) {
  state.mode = 'image';
  state.img = img;
  const { w, h } = imgSize(img);
  state.imgW = w; state.imgH = h;
  state.crop = { x: 0, y: 0, w, h };
  state.shape = 'original';
  state.removeBg = true;
  state.K = null;
  state.art = null;
  bgPreview = null;
  openApp();
  goStep('crop');
}

function startName(text) {
  state.mode = 'name';
  state.name.text = (text || '').trim() || 'فهد';
  autoFontForScript();
  state.slots = [{ color: '#24132F' }, { color: '#FFFFFF' }, { color: '#FFA51F' }, { color: '#FFFFFF' }];
  state.capSlot = 2; state.baseSlot = 3; state.result = null;
  state.attach = { type: 'loop', side: 'top' };
  textCache = null;
  openApp();
  goStep('design');
}

const isLatinOnly = (s) => !hasArabic(s);
function startTag(text) {
  state.mode = 'tag';
  state.name.text = (text || '').trim() || 'نورة';
  autoFontForScript();
  state.name.size = Math.max(state.name.size, 14);
  state.slots = [{ color: '#E8417A' }, { color: '#FFFFFF' }, { color: '#F7A8C4' }, { color: '#A8DADC' }];
  state.attach = { type: 'ring', side: 'start', hole: 4.4 };
  state.capSlot = 2; state.baseSlot = 2; state.result = null;
  textCache = null; initialCache = null;
  openApp();
  goStep('design');
}

function startKeys(text) {
  state.mode = 'keys';
  state.name.text = ((text || '').trim() || 'فهد').replace(/\n/g, ' ');
  const f = fontBy(state.name.font);
  if (!['Baloo Bhaijaan 2', 'Fredoka', 'Cairo', 'Rubik', 'Lalezar', 'Titan One', 'Sniglet', 'Grandstander'].includes(f.family)) selectFont(hasArabic(state.name.text) ? 'Baloo Bhaijaan 2' : 'Fredoka');
  autoFontForScript();
  state.slots = [{ color: '#24132F' }, { color: '#FFFFFF' }, { color: '#E8417A' }, { color: '#FFD200' }];
  state.capSlot = 1; state.baseSlot = 2; state.result = null;
  state.attach = { type: 'loop', side: 'start', hole: 5.6 };
  keyCache = new Map();
  openApp();
  goStep('design');
}

// ---------------------------------------------------------------- crop step
let bgPreview = null; // canvas with bg removed
let cropView = null;  // {scale, ox, oy}
const cropCanvas = $('#cropCanvas');

function enterCrop() {
  $$('#shapeChips .chip').forEach(c => c.classList.toggle('active', c.dataset.shape === state.shape));
  $('#removeBg').checked = state.removeBg;
  $('#bgTol').value = state.bgTol; $('#bgTolOut').textContent = state.bgTol;
  $('#bgTolWrap').hidden = !state.removeBg;
  if (!bgPreview) computeBgPreview();
  requestAnimationFrame(drawCrop);
}

function computeBgPreview() {
  const { img, imgW, imgH } = state;
  const s = Math.min(1, 900 / Math.max(imgW, imgH));
  const W = Math.max(1, Math.round(imgW * s)), H = Math.max(1, Math.round(imgH * s));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, W, H);
  if (state.removeBg) {
    const id = ctx.getImageData(0, 0, W, H);
    const bg = backgroundMask(id.data, W, H, state.bgTol);
    for (let p = 0; p < W * H; p++) if (bg[p]) id.data[p * 4 + 3] = 0;
    ctx.putImageData(id, 0, 0);
  }
  bgPreview = c;
}

function drawCrop() {
  const wrap = $('#cropWrap');
  const ww = wrap.clientWidth, wh = wrap.clientHeight;
  if (!ww || !bgPreview) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cropCanvas.width = ww * dpr; cropCanvas.height = wh * dpr;
  cropCanvas.style.width = ww + 'px'; cropCanvas.style.height = wh + 'px';
  const ctx = cropCanvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const pad = 30;
  const scale = Math.min((ww - pad * 2) / state.imgW, (wh - pad * 2) / state.imgH);
  const ox = (ww - state.imgW * scale) / 2, oy = (wh - state.imgH * scale) / 2;
  cropView = { scale, ox, oy };
  ctx.clearRect(0, 0, ww, wh);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bgPreview, ox, oy, state.imgW * scale, state.imgH * scale);
  const c = state.crop;
  const x = ox + c.x * scale, y = oy + c.y * scale, w = c.w * scale, h = c.h * scale;
  ctx.save();
  ctx.fillStyle = 'rgba(30,16,40,.45)';
  ctx.beginPath(); ctx.rect(0, 0, ww, wh);
  if (state.shape === 'circle') { ctx.moveTo(x + w, y + h / 2); ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2, true); }
  else if (state.shape === 'rounded') { ctx.roundRect(x + w, y, -w, h, w * 0.2); }
  else ctx.rect(x + w, y, -w, h);
  ctx.fill('evenodd');
  ctx.setLineDash([6, 5]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  ctx.setLineDash([]);
  for (const [hx, hy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h], [x + w / 2, y], [x + w / 2, y + h], [x, y + h / 2], [x + w, y + h / 2]]) {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#24132F'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.rect(hx - 5, hy - 5, 10, 10); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function squareCrop() {
  if (state.shape === 'original') return;
  const c = state.crop;
  const s = Math.min(c.w, c.h, state.imgW, state.imgH);
  const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
  c.w = c.h = s;
  c.x = Math.max(0, Math.min(state.imgW - s, cx - s / 2));
  c.y = Math.max(0, Math.min(state.imgH - s, cy - s / 2));
}

(function cropPointer() {
  let drag = null;
  const toImg = (e) => {
    const r = cropCanvas.getBoundingClientRect();
    return [(e.clientX - r.left - cropView.ox) / cropView.scale, (e.clientY - r.top - cropView.oy) / cropView.scale];
  };
  cropCanvas.addEventListener('pointerdown', e => {
    if (!cropView) return;
    const [px, py] = toImg(e);
    const c = state.crop, tol = 14 / cropView.scale;
    const near = (a, b) => Math.abs(a - b) < tol;
    let hx = 0, hy = 0;
    if (near(px, c.x)) hx = -1; else if (near(px, c.x + c.w)) hx = 1;
    if (near(py, c.y)) hy = -1; else if (near(py, c.y + c.h)) hy = 1;
    const inside = px > c.x && px < c.x + c.w && py > c.y && py < c.y + c.h;
    if ((hx || hy) && px > c.x - tol && px < c.x + c.w + tol && py > c.y - tol && py < c.y + c.h + tol) drag = { mode: 'resize', hx, hy, start: { ...c } };
    else if (inside) drag = { mode: 'move', px, py, start: { ...c } };
    else return;
    cropCanvas.setPointerCapture(e.pointerId);
  });
  cropCanvas.addEventListener('pointermove', e => {
    if (!cropView) return;
    const [px, py] = toImg(e);
    if (!drag) {
      const c = state.crop, tol = 14 / cropView.scale;
      const onEdge = (Math.abs(px - c.x) < tol || Math.abs(px - c.x - c.w) < tol || Math.abs(py - c.y) < tol || Math.abs(py - c.y - c.h) < tol);
      const inside = px > c.x && px < c.x + c.w && py > c.y && py < c.y + c.h;
      cropCanvas.style.cursor = onEdge ? 'nwse-resize' : inside ? 'move' : 'default';
      return;
    }
    const W = state.imgW, H = state.imgH, s = drag.start, c = state.crop;
    const minS = Math.max(12, Math.min(W, H) * 0.04);
    if (drag.mode === 'move') {
      c.x = Math.max(0, Math.min(W - s.w, s.x + px - drag.px));
      c.y = Math.max(0, Math.min(H - s.h, s.y + py - drag.py));
    } else {
      let x0 = s.x, y0 = s.y, x1 = s.x + s.w, y1 = s.y + s.h;
      if (drag.hx < 0) x0 = Math.max(0, Math.min(px, x1 - minS));
      if (drag.hx > 0) x1 = Math.min(W, Math.max(px, x0 + minS));
      if (drag.hy < 0) y0 = Math.max(0, Math.min(py, y1 - minS));
      if (drag.hy > 0) y1 = Math.min(H, Math.max(py, y0 + minS));
      if (state.shape !== 'original') {
        let side = Math.max(x1 - x0, y1 - y0);
        if (!drag.hx) side = y1 - y0; if (!drag.hy) side = x1 - x0;
        const ax = drag.hx < 0 ? x1 : x0, ay = drag.hy < 0 ? y1 : y0;
        const maxSide = Math.min(drag.hx < 0 ? ax : W - ax, drag.hy < 0 ? ay : H - ay, drag.hx ? Infinity : W, drag.hy ? Infinity : H);
        side = Math.max(minS, Math.min(side, maxSide));
        if (drag.hx < 0) { x0 = ax - side; x1 = ax; } else if (drag.hx > 0) { x0 = ax; x1 = ax + side; } else { const cx = (s.x + s.w / 2); x0 = Math.max(0, Math.min(W - side, cx - side / 2)); x1 = x0 + side; }
        if (drag.hy < 0) { y0 = ay - side; y1 = ay; } else if (drag.hy > 0) { y0 = ay; y1 = ay + side; } else { const cy = (s.y + s.h / 2); y0 = Math.max(0, Math.min(H - side, cy - side / 2)); y1 = y0 + side; }
      }
      c.x = x0; c.y = y0; c.w = x1 - x0; c.h = y1 - y0;
    }
    drawCrop();
  });
  const end = () => { if (drag) { drag = null; state.art = null; } };
  cropCanvas.addEventListener('pointerup', end);
  cropCanvas.addEventListener('pointercancel', end);
})();

$('#shapeChips').addEventListener('click', e => {
  const b = e.target.closest('[data-shape]'); if (!b) return;
  state.shape = b.dataset.shape; state.art = null;
  squareCrop(); enterCrop();
});
$('#removeBg').addEventListener('change', e => { state.removeBg = e.target.checked; state.art = null; computeBgPreview(); enterCrop(); });
let tolT;
$('#bgTol').addEventListener('input', e => {
  state.bgTol = +e.target.value; $('#bgTolOut').textContent = state.bgTol; state.art = null;
  $('#bgTolReset').hidden = state.bgTol === 42;
  clearTimeout(tolT); tolT = setTimeout(() => { computeBgPreview(); drawCrop(); }, 120);
});
$('#bgTolReset').addEventListener('click', () => { const r = $('#bgTol'); r.value = 42; r.dispatchEvent(new Event('input')); });
$('#toColors').addEventListener('click', async () => {
  const btn = $('#toColors'); btn.disabled = true; btn.textContent = 'نحلل الألوان…';
  await nextFrame();
  try {
    if (!state.art) processImage();
    if (state.art) goStep('colors');
  } catch (err) { console.error(err); toast('صار خطأ في تحليل الصورة'); }
  btn.disabled = false; btn.textContent = 'سوّ الكليكر';
});
new ResizeObserver(() => { if (state.step === 'crop') drawCrop(); if (state.step === 'colors') drawColors(); }).observe(document.body);

// ---------------------------------------------------------------- image processing
function processImage(keepK = false) {
  const { x, y, w, h } = state.crop;
  const L = 320;
  const s = L / Math.max(w, h);
  const W = Math.max(16, Math.round(w * s)), H = Math.max(16, Math.round(h * s));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(state.img, x, y, w, h, 0, 0, W, H);
  const data = ctx.getImageData(0, 0, W, H).data;
  const fg = new Uint8Array(W * H);
  const sm = shapeMask(W, H, state.shape);
  const bg = state.removeBg ? backgroundMask(data, W, H, state.bgTol) : null;
  let n = 0;
  for (let p = 0; p < W * H; p++) { fg[p] = sm[p] && data[p * 4 + 3] >= 128 && !(bg && bg[p]) ? 1 : 0; n += fg[p]; }
  if (n < 40) { toast('ما لقينا رسمة واضحة، جرّب تخفف حساسية شيل الخلفية'); return; }
  if (!keepK || state.K == null) state.K = state.K ?? autoK(data, fg, W, H);
  const q = quantize(data, fg, W, H, state.K);
  const comps = components(q.labels, W, H);
  state.art = { W, H, data, fg, labels: q.labels, clusters: q.clusters, comp: comps.comp, compLabel: comps.compLabel };
  initSlots();
}

function initSlots() {
  const cl = state.art.clusters;
  state.slots = cl.map(c => ({ color: rgbToHex(c.rgb) }));
  state.clusterSlot = cl.map((_, i) => i);
  state.override = new Map();
  state.selSlot = 0;
  let li = 0, lv = -1;
  cl.forEach((c, i) => { const l = luminance(c.rgb); if (l > lv) { lv = l; li = i; } });
  state.capSlot = li; state.baseSlot = li;
  if (lv < 200) { state.slots.push({ color: '#FFFFFF' }); state.capSlot = state.baseSlot = state.slots.length - 1; }
  state.reliefs = {};
  computeSlotPolys();
}

function slotGrid() {
  const { W, H, labels, comp } = state.art;
  const g = new Int16Array(W * H).fill(-1);
  for (let p = 0; p < W * H; p++) {
    const l = labels[p]; if (l < 0) continue;
    const o = state.override.get(comp[p]);
    g[p] = o != null ? o : state.clusterSlot[l];
  }
  return g;
}

function computeSlotPolys() {
  const a = state.art; const { W, H } = a;
  const g = slotGrid();
  const used = [...new Set(g)].filter(s => s >= 0);
  a.slotPolys = used.map(slot => {
    const m = new Uint8Array(W * H); let area = 0;
    for (let p = 0; p < W * H; p++) if (g[p] === slot) { m[p] = 1; area++; }
    return { slot, area, polys: maskToPolys(m, W, H, { eps: 0.3, minArea: 3 }) };
  }).sort((x, y) => y.area - x.area);
  a.fgPolys = maskToPolys(a.fg, W, H, { eps: 0.3, minArea: 6 });
  a.slotGridCache = g;
}

// ---------------------------------------------------------------- colours step
const colorsCanvas = $('#colorsCanvas');
let colorsView = null;

function enterColors() {
  const k = state.art.clusters.length;
  $('#kRange').value = state.K; $('#kOut').textContent = state.K;
  renderSlotUI();
  requestAnimationFrame(drawColors);
  void k;
}

function usedColors() {
  const set = new Set();
  if (state.mode === 'image' && state.art?.slotPolys) state.art.slotPolys.forEach(s => set.add(state.slots[s.slot].color.toUpperCase()));
  if (state.mode === 'name') { set.add(state.slots[0].color.toUpperCase()); if (state.name.border) set.add(state.slots[1].color.toUpperCase()); }
  set.add(state.slots[state.capSlot].color.toUpperCase());
  set.add(state.slots[state.baseSlot].color.toUpperCase());
  return [...set];
}

function renderSlotUI() {
  const used = new Set(state.art.slotPolys.map(s => s.slot));
  $('#slotList').innerHTML = state.slots.map((s, i) => `<button class="slot ${i === state.selSlot ? 'sel' : ''}" data-slot="${i}" data-color-anchor style="background:${s.color};color:${luminance(hexToRgb(s.color)) > 150 ? '#24132F' : '#fff'};opacity:${used.has(i) ? 1 : .45}" title="اضغط مرتين لتغيير اللون">${i + 1}</button>`).join('');
  $('#mapList').innerHTML = state.art.clusters.map((c, k) => `<div class="map-row"><span class="src" style="background:${rgbToHex(c.rgb)}"></span><span class="arrow">←</span><div class="targets">${state.slots.map((s, i) => `<button class="slot mini ${state.clusterSlot[k] === i ? 'on' : ''}" data-map="${k}" data-to="${i}" style="background:${s.color};color:${luminance(hexToRgb(s.color)) > 150 ? '#24132F' : '#fff'}">${i + 1}</button>`).join('')}</div></div>`).join('');
  const n = usedColors().length;
  const pill = $('#colorCount');
  pill.textContent = `${n} / 4 ألوان`;
  pill.classList.toggle('warn', n > 4);
  pill.title = n > 4 ? 'أكثر من 4 ألوان يحتاج أكثر من وحدة AMS أو تبديل يدوي' : '';
}

$('#slotList').addEventListener('click', e => {
  const b = e.target.closest('[data-slot]'); if (!b) return;
  state.selSlot = +b.dataset.slot; renderSlotUI();
});
$('#slotList').addEventListener('dblclick', e => {
  const b = e.target.closest('[data-slot]'); if (!b) return;
  const i = +b.dataset.slot;
  openColor(b, state.slots[i].color, c => { state.slots[i].color = c; renderSlotUI(); drawColors(); });
});
$('#addSlot').addEventListener('click', e => {
  state.slots.push({ color: '#FFFFFF' });
  state.selSlot = state.slots.length - 1;
  renderSlotUI();
  const i = state.selSlot;
  openColor(e.currentTarget, '#FFFFFF', c => { state.slots[i].color = c; renderSlotUI(); drawColors(); });
});
$('#mapList').addEventListener('click', e => {
  const b = e.target.closest('[data-map]'); if (!b) return;
  const k = +b.dataset.map, to = +b.dataset.to;
  state.clusterSlot[k] = to;
  for (const [comp] of state.override) if (state.art.compLabel[comp] === k) state.override.delete(comp);
  computeSlotPolys(); renderSlotUI(); drawColors();
});
$('#resetMap').addEventListener('click', () => {
  state.clusterSlot = state.art.clusters.map((_, i) => i);
  state.override.clear();
  computeSlotPolys(); renderSlotUI(); drawColors();
});
let kT;
$('#kRange').addEventListener('input', e => {
  state.K = +e.target.value; $('#kOut').textContent = state.K;
  clearTimeout(kT); kT = setTimeout(() => { processImage(true); enterColors(); }, 150);
});
$('#kAuto').addEventListener('click', () => { state.K = null; processImage(); enterColors(); });
$('#colorsBack').addEventListener('click', () => goStep('crop'));
$('#toDesign').addEventListener('click', () => goStep('design'));

function drawColors() {
  if (!state.art) return;
  const wrap = $('#colorsWrap');
  const ww = wrap.clientWidth, wh = wrap.clientHeight;
  if (!ww) return;
  const { W, H } = state.art;
  const pad = 30;
  const scale = Math.min((ww - pad * 2) / W, (wh - pad * 2) / H);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  colorsCanvas.width = ww * dpr; colorsCanvas.height = wh * dpr;
  colorsCanvas.style.width = ww + 'px'; colorsCanvas.style.height = wh + 'px';
  const ctx = colorsCanvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, ww, wh);
  const ox = ww / 2, oy = wh / 2;
  colorsView = { scale, ox, oy };
  const path = (polys) => {
    const p = new Path2D();
    for (const poly of polys) {
      poly.forEach(([x, y], i) => { const X = ox + x * scale, Y = oy - y * scale; i ? p.lineTo(X, Y) : p.moveTo(X, Y); });
      p.closePath();
    }
    return p;
  };
  // filler (cap colour) behind the art
  ctx.fillStyle = state.slots[state.capSlot].color;
  if (state.shape === 'original') {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineWidth = state.margin / (state.size / Math.max(W, H)) * scale * 2;
    ctx.strokeStyle = state.slots[state.capSlot].color;
    const fp = path(state.art.fgPolys); ctx.stroke(fp); ctx.fill(fp, 'evenodd'); ctx.restore();
  } else {
    const s = Math.max(W, H) * scale;
    ctx.beginPath();
    if (state.shape === 'circle') ctx.arc(ox, oy, s / 2, 0, Math.PI * 2);
    else ctx.roundRect(ox - s / 2, oy - s / 2, s, s, state.shape === 'rounded' ? s * 0.2 : 6);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,.08)';
  for (const sp of state.art.slotPolys) {
    const p = path(sp.polys);
    ctx.fillStyle = state.slots[sp.slot].color;
    ctx.fill(p, 'evenodd');
  }
}

colorsCanvas.addEventListener('click', e => {
  if (!colorsView || !state.art) return;
  const r = colorsCanvas.getBoundingClientRect();
  const { W, H } = state.art;
  const x = Math.floor((e.clientX - r.left - colorsView.ox) / colorsView.scale + W / 2);
  const y = Math.floor((e.clientY - r.top - colorsView.oy) / colorsView.scale + H / 2);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const p = y * W + x;
  const comp = state.art.comp[p];
  if (comp < 0) return;
  state.override.set(comp, state.selSlot);
  computeSlotPolys(); renderSlotUI(); drawColors();
});

// ---------------------------------------------------------------- design step
let textCache = null, baseTextCache = null, initialCache = null, keyCache = new Map();

async function enterDesign() {
  $('#vpError').hidden = true;
  renderDesignPanel();
  if (!viewer) {
    $('#vpLoading').hidden = false;
    try {
      ViewerMod = await import('./viewer.js?v=e9050c3472');
      viewer = new ViewerMod.Viewer($('#viewer3d'));
      viewer.setTheme(document.documentElement.dataset.theme === 'dark');
      await initManifold();
    } catch (err) {
      console.error(err);
      $('#vpLoading').hidden = true;
      showError('تعذر تحميل محرك الـ 3D. تأكد من اتصال الإنترنت وحدّث الصفحة.');
      return;
    }
  }
  viewer.fitted = false;
  scheduleBuild(0);
}

function showError(msg) { const e = $('#vpError'); e.textContent = msg; e.hidden = false; }

const ICO = { art: '🖼️', text: '✍️', cap: '🔲', base: '🧱', attach: '🔑', engrave: '🔤', adv: '⚙️', colors: '🎨', shape: '⬭' };
const acc = (key, title, body, open = false) => `<details class="acc" data-acc="${key}" ${open ? 'open' : ''}><summary><span class="ico">${ICO[key] || '•'}</span>${title}</summary><div class="acc-body">${body}</div></details>`;
// starting value of every slider, for the ↺ reset button
const RANGE_DEFAULTS = {
  size: 32, margin: 1.6, nsize: 14, thicken: 0.1, nrelief: 0.6, borderW: 1.4, nmargin: 2.4,
  scaleX: 100, skew: 0, kashida: 0, spacing: 0, lineH: 1.2,
  tOutline: 1.6, tBorder: 2.2, tBaseT: 2.4, tMidH: 1.0, tTopH: 1.2, tInitSize: 40,
  kLetter: 10, kRelief: 0.6, protrude: 3, clear: 0.5, stemTol: 0, inlay: 0.8, wall: 2.2,
};
const rangeDefault = (id) => id === 'holeD' ? (state.mode === 'tag' ? 4.4 : 5.6) : RANGE_DEFAULTS[id];
const same = (a, b) => Math.abs(+a - +b) < 1e-6;
const resetBtn = (attr, show) => `<button class="reset-btn" ${attr} title="رجّع القيمة الأصلية" aria-label="رجّع القيمة الأصلية" ${show ? '' : 'hidden'}><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/></svg></button>`;
const range = (id, label, min, max, step, val, unit = 'مم') => {
  const def = rangeDefault(id);
  return `<div class="ctrl"><div class="range-head"><span>${label}</span><span class="rv">${def != null ? resetBtn(`data-reset="${id}"`, !same(val, def)) : ''}<output data-out="${id}">${fmt(val)} ${unit}</output></span></div><input type="range" data-range="${id}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
};
const fmt = (v) => (Math.round(v * 100) / 100).toString();
const slotChips = (role, active) => `<div class="color-row">${state.slots.map((s, i) => `<button class="slot mini ${i === active ? 'on' : ''}" data-role="${role}" data-to="${i}" style="background:${s.color}" title="${i + 1}"></button>`).join('')}<button class="slot mini add" data-role-add="${role}" data-color-anchor title="لون جديد">＋</button></div>`;
const colorBtn = (slot, label) => `<button class="color-btn" data-color-anchor data-slot-color="${slot}"><i style="background:${state.slots[slot].color}"></i>${label}</button>`;

const RAINBOW = ['#FF5C7A', '#FF9F1C', '#FFD200', '#2EC4B6', '#4D96FF', '#9B5DE5', '#F15BB5'];
const TAG_SIDES = [['start', 'بداية الاسم'], ['end', 'نهاية الاسم'], ['top', 'فوق']];
const KEY_SIDES = [['start', 'بداية الكلمة'], ['end', 'نهاية الكلمة']];
// key top shapes for the letter keyboard (names match KEY_SHAPES in geometry.js)
const KS_FILL = 'fill="#FFD200" stroke="#24132F" stroke-width="2.2" stroke-linejoin="round"';
const KEY_SHAPE_UI = [
  ['keyboard', 'كيبورد A-Z', `<rect x="4" y="4" width="32" height="32" rx="6" ${KS_FILL}/><rect x="9" y="9" width="22" height="22" rx="3.5" fill="none" stroke="#24132F" stroke-width="1.6"/>`],
  ['classic', 'كلاسيك', `<rect x="5" y="5" width="30" height="30" rx="5" ${KS_FILL}/>`],
  ['soft', 'ناعم', `<rect x="5" y="5" width="30" height="30" rx="11" ${KS_FILL}/>`],
  ['circle', 'دائري', `<circle cx="20" cy="20" r="15" ${KS_FILL}/>`],
  ['hexagon', 'سداسي', `<path d="M35 20 L27.5 33 L12.5 33 L5 20 L12.5 7 L27.5 7 Z" ${KS_FILL}/>`],
  ['triangle', 'مثلث', `<path d="M20 5 L35 33 L5 33 Z" ${KS_FILL}/>`],
  ['octagon', 'ثماني', `<path d="M14 5 L26 5 L35 14 L35 26 L26 35 L14 35 L5 26 L5 14 Z" ${KS_FILL}/>`],
  ['heart', 'قلب', `<path d="M20 34 C8 25 4 19 4 13 C4 8 8 5 12.5 5 C16 5 18.5 7 20 10 C21.5 7 24 5 27.5 5 C32 5 36 8 36 13 C36 19 32 25 20 34 Z" ${KS_FILL}/>`],
  ['flower', 'وردة', `<g ${KS_FILL}><circle cx="20" cy="9.5" r="6"/><circle cx="30.5" cy="17" r="6"/><circle cx="26.5" cy="29.5" r="6"/><circle cx="13.5" cy="29.5" r="6"/><circle cx="9.5" cy="17" r="6"/><circle cx="20" cy="20" r="7" stroke="none"/></g>`],
];
// patterns carved round the outside of the base (names match wallTexture in geometry.js)
const TEXTURES = [['none', 'بدون'], ['rings', 'حلقات بارزة']];
const textureChips = () => `<div class="ctrl"><span class="lbl">نقش جوانب القاعدة</span><div class="chips">${TEXTURES.map(([v, l]) => `<button class="chip ${(state.texture || 'none') === v ? 'active' : ''}" data-texture="${v}">${l}</button>`).join('')}</div></div>`;

// Arabic name -> English with the usual spelling, plus other spellings to pick from
let translit = null; // { ar: original Arabic text, words: [{ ar, options, pick }] }
function translitBlock() {
  const n = state.name;
  if (translit && translit.text !== n.text) translit = null; // user typed something else
  if (!translit) {
    return hasArabic(n.text) ? `<button class="btn btn-ghost sm-btn translit-btn" data-to-english>🔤 حوّل الاسم للإنجليزي</button>` : '';
  }
  const rows = translit.words.filter(w => w.options.length > 1).map((w, wi) => `<div class="tl-row"><span class="tl-ar">${escapeHtml(w.ar)}</span><div class="chips">${w.options.map(o => `<button class="chip ${o === w.pick ? 'active' : ''}" data-tl-word="${translit.words.indexOf(w)}" data-tl-pick="${escapeHtml(o)}">${escapeHtml(o)}</button>`).join('')}</div></div>`).join('');
  return `<div class="translit">${rows ? `<span class="lbl">تهجئات ثانية للاسم</span>${rows}` : ''}<button class="btn btn-link small" data-to-arabic>↺ رجّع الاسم بالعربي</button></div>`;
}
function setNameText(text) {
  const was = hasArabic(state.name.text);
  state.name.text = text; textCache = null; keyCache.clear();
  if (was !== hasArabic(text)) autoFontForScript();
  renderKeepOpen(); scheduleBuild();
}
function translitText() { return translit.lines.map(line => line.map(i => (typeof i === 'number' ? translit.words[i].pick : i)).join(' ')).join('\n'); }

const toggle = (attr, on, label) => `<div class="row-between"><span class="row-title" style="font-weight:500;font-size:14px">${label}</span><label class="switch"><input type="checkbox" ${attr} ${on ? 'checked' : ''}><span></span></label></div>`;

function fontSections(cur, n, { kashida = true, multiline = true } = {}) {
  let s = acc('fonts', 'مكتبة الخطوط', `
      <div class="font-lib">
        <div class="font-search"><input class="input" data-font-search placeholder="ابحث عن خط…" value="${escapeHtml(state.fontQuery)}"><button class="btn btn-ghost sm-btn" data-font-upload title="ارفع ملف خط TTF / OTF / WOFF">＋ ارفع خطك</button></div>
        <div class="font-cats">${CATS.map(([k, l]) => `<button class="chip ${state.fontCat === k ? 'active' : ''}" data-font-cat="${k}">${l}</button>`).join('')}</div>
        <div class="font-current">الخط الحالي: <b style="font-family:'${cur.family}';font-weight:${n.weight}">${cur.label}</b></div>
        <div class="font-grid" data-font-grid></div>
      </div>
    `, true);
  s += acc('typo', 'تعديل الخط', `
      <div class="ctrl"><span class="lbl">الوزن</span><div class="chips weights">${cur.weights.map(w => `<button class="chip ${n.weight === w ? 'active' : ''}" data-weight="${w}" style="font-family:'${cur.family}';font-weight:${w}">${WEIGHT_NAMES[w]}</button>`).join('')}</div>
      ${cur.weights.length === 1 ? '<p class="note" style="margin:0">هذا الخط له وزن واحد، استخدم «تسميك الحروف» تحت.</p>' : ''}</div>
      ${range('thicken', 'تسميك الحروف', 0, 0.8, 0.05, n.thicken)}
      ${range('scaleX', 'عرض الحروف', 60, 150, 1, Math.round(n.scaleX * 100), '%')}
      ${range('skew', 'الميلان', -25, 25, 1, n.skew, '°')}
      ${kashida ? (hasArabic(n.text) ? range('kashida', 'الكشيدة (التطويل)', 0, 6, 1, n.kashida, 'ـ') : range('spacing', 'المسافة بين الحروف', -0.05, 0.5, 0.01, n.spacing, 'em')) : ''}
      ${multiline && n.text.includes('\n') ? `${range('lineH', 'المسافة بين الأسطر', 0.8, 2, 0.05, n.lineH, '×')}
      <div class="ctrl"><span class="lbl">المحاذاة</span><div class="chips">${[['right', 'يمين'], ['center', 'وسط'], ['left', 'يسار']].map(([k, l]) => `<button class="chip ${n.align === k ? 'active' : ''}" data-align="${k}">${l}</button>`).join('')}</div></div>` : ''}
      <button class="btn btn-link small" data-typo-reset>↺ رجّع التعديلات</button>
    `);
  return s;
}

function attachSection(sides, extra = '') {
  return acc('attach', 'التعليقة', `
      <div class="attach-opts">${(state.mode === 'tag' ? ATTACH_TAG : ATTACH).map(([k, l]) => `<button class="attach-opt ${attachType() === k ? 'active' : ''}" data-attach="${k}">${attachIcon(k)}<span>${l}</span></button>`).join('')}</div>
      <div class="ctrl" ${state.attach.type === 'none' ? 'hidden' : ''}><span class="lbl">المكان</span><div class="chips">${sides.map(([k, l]) => `<button class="chip ${state.attach.side === k ? 'active' : ''}" data-side="${k}">${l}</button>`).join('')}</div></div>
      ${attachType() === 'ring' ? range('holeD', 'قطر فتحة الحلقة', 3, 8, 0.1, state.attach.hole || 5.6) : ''}
      ${extra}
    `, true);
}

const engraveSection = () => acc('engrave', 'كتابة محفورة تحت القاعدة', `
      <input class="input" data-base-text maxlength="30" placeholder="مثلاً: من فهد لنورة ♥" value="${escapeHtml(state.baseText)}">
      <select class="input" data-base-font>${allFonts().filter(f => f.ar || !hasArabic(state.baseText)).map(f => `<option value="${f.family}" ${f.family === state.baseFont ? 'selected' : ''}>${f.label}</option>`).join('')}</select>
      <p class="note">تنحفر 0.6 مم في وجه القاعدة السفلي، معكوسة عشان تنقرا صح.</p>
    `);

const advSection = (capWord = 'الغطاء') => acc('adv', 'إعدادات متقدمة', `
      ${range('clear', `الفراغ حول ${capWord}`, 0.2, 1.0, 0.05, state.adv.clear)}
      ${range('stemTol', 'سماحية الستم', -0.15, 0.3, 0.01, state.adv.stemTol)}
      ${range('inlay', 'عمق ألوان الوجه', 0.4, 1.6, 0.2, state.adv.inlay)}
      ${range('wall', 'سماكة جدار القاعدة', 1.6, 3.2, 0.1, state.adv.wall)}
      <p class="note">السويتش: MX متوافق. فتحة اللوحة 14×14 مم بسماكة 1.5 مم.</p>
    `);

function renderDesignPanel() {
  quietToggleUntil = performance.now() + 250;
  const P = $('#designPanel');
  const mode = state.mode;
  const n = state.name;
  const cur = fontBy(n.font);
  let top = '', bottom = '', titles = ['فوق · الغطاء', 'تحت · القاعدة'];

  if (mode === 'name') {
    top += acc('text', 'النص', `
      <textarea class="textarea" data-name-text rows="2" style="font-family:'${cur.family}';font-weight:${n.weight}">${escapeHtml(n.text)}</textarea>
      <p class="note" style="margin:0">سطر جديد = Enter (لين 3 أسطر)</p>
      ${translitBlock()}
      ${range('nsize', 'حجم الخط', 6, 30, 0.5, n.size)}
      ${range('nrelief', 'بروز الحروف', 0, 1.6, 0.1, n.relief)}
    `, true);
    top += fontSections(cur, n);
    top += acc('colors', 'الألوان', `
      <div class="color-row">${colorBtn(0, 'الحروف')}${colorBtn(2, 'الغطاء')}</div>
      ${toggle('data-border', n.border, 'إطار حول الحروف')}
      <div ${n.border ? '' : 'hidden'} data-border-ctrls style="display:grid;gap:10px">
        <div class="color-row">${colorBtn(1, 'لون الإطار')}</div>
        ${range('borderW', 'سماكة الإطار', 0.6, 3, 0.1, n.borderW)}
      </div>
    `, true);
    top += acc('shape', 'شكل الغطاء', `
      <div class="chips">${[['contour', 'حول الاسم'], ['pill', 'كبسولة'], ['rect', 'مستطيل'], ['ellipse', 'دائرة']].map(([k, l]) => `<button class="chip ${n.shape === k ? 'active' : ''}" data-nshape="${k}">${l}</button>`).join('')}</div>
      ${range('nmargin', 'الهامش', 0.8, 6, 0.1, n.margin)}
    `);
  } else if (mode === 'image') {
    const usedArt = state.art.slotPolys.map(s => s.slot);
    top += acc('art', 'الرسمة', `
      ${range('size', 'عرض الرسمة', 18, 70, 0.5, state.size)}
      ${state.shape === 'original' ? range('margin', 'الهامش حول الرسمة', 0.4, 5, 0.1, state.margin) : range('margin', 'إطار حول الرسمة', 0, 5, 0.1, state.margin)}
      <div class="ctrl"><span class="lbl">النقش البارز لكل لون</span>
      ${usedArt.map(s => `<div class="relief-row"><span class="slot mini" style="background:${state.slots[s].color}"></span><input type="range" data-relief="${s}" min="0" max="1.6" step="0.1" value="${state.reliefs[s] || 0}"><span class="rv">${resetBtn(`data-reset-relief="${s}"`, !!state.reliefs[s])}<output data-relief-out="${s}">${fmt(state.reliefs[s] || 0)} مم</output></span></div>`).join('')}
      </div>
      <div class="chips"><button class="btn btn-link small" data-goto="colors">← تعديل الألوان</button><button class="btn btn-link small" data-goto="crop">← تغيير القص والشكل</button></div>
    `, true);
    top += acc('cap', 'لون الغطاء', `${slotChips('cap', state.capSlot)}<p class="note">هذا لون الهامش وخلفية الرسمة على الغطاء.</p>`, true);
  } else if (mode === 'tag') {
    const t = state.tag;
    titles = ['الاسم', 'الشكل والتعليقة'];
    top += acc('text', 'النص', `
      <textarea class="textarea" data-name-text rows="2" style="font-family:'${cur.family}';font-weight:${n.weight}">${escapeHtml(n.text)}</textarea>
      ${translitBlock()}
      ${range('nsize', 'حجم الخط', 8, 34, 0.5, n.size)}
    `, true);
    top += fontSections(cur, n);
    top += acc('layers', 'الطبقات والألوان', `
      <div class="chips">${[['stack', 'طبقات بارزة'], ['flat', 'مسطّح']].map(([k, l]) => `<button class="chip ${t.style === k ? 'active' : ''}" data-tstyle="${k}">${l}</button>`).join('')}</div>
      ${t.style === 'stack' ? toggle('data-puffy', t.puffy, 'حروف منفوخة (أطراف دائرية)') : ''}
      <div class="color-row">${colorBtn(0, 'الحروف')}${colorBtn(1, 'الإطار')}${colorBtn(2, 'الخلفية')}</div>
      ${range('tOutline', 'سماكة الإطار حول الحروف', 0.6, 4, 0.1, t.outline)}
      ${range('tBorder', 'سماكة الخلفية', 0.8, 5, 0.1, t.border)}
      ${range('tBaseT', 'سماكة الخلفية (ارتفاع)', 1.6, 4, 0.1, t.baseT)}
      ${t.style === 'stack' ? range('tMidH', 'ارتفاع الإطار', 0.4, 2, 0.1, t.midH) + range('tTopH', 'ارتفاع الحروف', 0.4, 2.4, 0.1, t.topH) : ''}
    `, true);
    top += acc('initial', 'حرف كبير خلف الاسم', `
      ${toggle('data-initial', t.initial, 'أضف الحرف الأول كبير ورا الاسم')}
      <div ${t.initial ? '' : 'hidden'} style="display:grid;gap:10px">
        <div class="font-search"><input class="input" data-initial-char maxlength="2" placeholder="الحرف" value="${escapeHtml(t.initialChar || firstLetter(n.text))}" style="max-width:90px;text-align:center;font-weight:700">
        <select class="input" data-initial-font>${allFonts().filter(f => f.ar || !hasArabic(t.initialChar || firstLetter(n.text))).map(f => `<option value="${f.family}" ${f.family === t.initialFont ? 'selected' : ''}>${f.label}</option>`).join('')}</select></div>
        ${range('tInitSize', 'حجم الحرف', 20, 80, 1, t.initialSize)}
        <div class="color-row">${colorBtn(3, 'لون الحرف')}</div>
        ${toggle('data-groove', t.groove, 'خط محفور داخل الحرف')}
      </div>
    `);
    bottom += attachSection(TAG_SIDES);
  } else if (mode === 'keys') {
    const k = state.keys;
    titles = ['الأزرار', 'الشريط'];
    top += acc('text', 'الحروف', `
      <input class="input textarea" data-name-text maxlength="14" value="${escapeHtml(n.text)}" style="font-family:'${cur.family}';font-weight:${n.weight};min-height:0">
      <p class="note" style="margin:0">كل حرف يصير زر لحاله (لين 14 حرف). المسافة تصير زر فاضي.</p>
      ${translitBlock()}
      ${hasArabic(n.text) ? toggle('data-joined', k.joined, 'حروف موصولة (الكلمة مشبوكة بين الأزرار)') : toggle('data-upper', k.upper, 'حروف كبيرة (CAPS)')}
      ${range('kLetter', 'حجم الحرف', 5, 13, 0.5, k.letterSize)}
      ${range('kRelief', 'بروز الحرف', 0, 1.6, 0.1, k.relief)}
    `, true);
    top += fontSections(cur, n, { kashida: false, multiline: false });
    top += acc('keycolors', 'ألوان الأزرار', `
      <div class="chips">${[['same', 'لون واحد'], ['alt', 'متبادل'], ['rainbow', 'قوس قزح']].map(([v, l]) => `<button class="chip ${k.colorMode === v ? 'active' : ''}" data-kcolor="${v}">${l}</button>`).join('')}</div>
      <div class="color-row">${colorBtn(0, 'الحروف')}${k.colorMode !== 'rainbow' ? colorBtn(1, k.colorMode === 'alt' ? 'زر 1' : 'الأزرار') : ''}${k.colorMode === 'alt' ? colorBtn(3, 'زر 2') : ''}${colorBtn(2, 'الشريط')}</div>
    `, true);
    top += acc('keyshape', 'شكل الأزرار', `
      <div class="shape-opts">${KEY_SHAPE_UI.map(([v, l, svg]) => `<button class="attach-opt ${(k.shape || 'classic') === v ? 'active' : ''}" data-kshape="${v}"><svg viewBox="0 0 40 40" aria-hidden="true">${svg}</svg><span>${l}</span></button>`).join('')}</div>
      <p class="note" style="margin:0">كل الأشكال حوافها مدوّرة مثل أزرار الكيبورد. القاعدة تحت الزر تبقى مربعة عشان يركب على السويتش.</p>
    `, true);
    bottom += acc('base', 'الشريط', `
      ${k.flexi ? range('protrude', 'بروز الأزرار فوق القاعدة (الملف: 6.1)', 1, 7, 0.1, state.adv.protrude) : range('protrude', 'بروز الأزرار فوق الشريط', 1.5, 5.5, 0.1, state.adv.protrude)}
      ${toggle('data-flexi', k.flexi, 'فليكسي: كل زر بقاعدة لحاله ومشبوكين بمفصلات تتحرك')}
      ${k.flexi ? `<p class="note" style="margin:0">نفس تصميم ملف Flexi Name Clicker: قاعدة 23×23 لكل زر بحلقات بارزة، وكل قاعدة تشبك بالي بعدها بخطاف حول عمود. ينطبع وهو مركّب جاهز بدون دعامات؛ بعد الطباعة حرّكها يمين ويسار عشان تفك. لما تقلل البروز تطول القاعدة والزر يغطس فيها.</p>${textureChips()}` : `${toggle('data-dividers', k.dividers, 'فواصل بين الأزرار')}${textureChips()}`}
    `, true);
    bottom += attachSection(KEY_SIDES);
    bottom += engraveSection();
    bottom += advSection('الأزرار');
  }
  if (mode === 'name' || mode === 'image') {
    bottom += acc('base', 'القاعدة', `
      <div class="ctrl"><span class="lbl">لون القاعدة</span>${mode === 'name' ? `<div class="color-row">${colorBtn(3, 'القاعدة')}</div>` : slotChips('base', state.baseSlot)}</div>
      ${range('protrude', 'بروز الغطاء فوق القاعدة', 1.5, 5.5, 0.1, state.adv.protrude)}
      ${textureChips()}
    `, true);
    bottom += attachSection(SIDES);
    bottom += engraveSection();
    bottom += advSection();
  }
  P.innerHTML = `<div class="group-title">${titles[0]}</div>${top}<div class="group-title">${titles[1]}</div>${bottom}
    <div class="panel-foot">
      <div class="stats"><div class="stat"><b data-stat="dims">—</b><span>المقاس (مم)</span></div><div class="stat"><b data-stat="grams">—</b><span>فلامنت تقريباً</span></div><div class="stat"><b data-stat="colors">—</b><span>ألوان</span></div></div>
      <div class="filaments" data-filaments></div>
      <div class="dl-row"><button class="btn btn-primary" data-dl="3mf">⬇ حمّل 3MF</button><button class="btn btn-ghost" data-dl="stl">STL لكل لون</button></div>
    </div>`;
  updateFilaments();
  if (mode !== 'image') { renderFontGrid(); loadFont(state.name.font, state.name.weight); }
  const isTag = mode === 'tag';
  $('#viewSeg').hidden = isTag;
  $('#pressBtn').hidden = isTag;
}

function firstLetter(s) {
  const ch = [...(s || '').trim()][0] || 'A';
  return hasArabic(ch) ? ch : ch.toUpperCase();
}

function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// ---------------------------------------------------------------- font library
let fontObserver = null;
function renderFontGrid() {
  const grid = $('#designPanel [data-font-grid]'); if (!grid) return;
  const n = state.name;
  const ar = hasArabic(n.text);
  const q = state.fontQuery.trim().toLowerCase();
  let list = allFonts().filter(f => inCat(f, state.fontCat));
  if (q) list = list.filter(f => f.label.toLowerCase().includes(q) || f.family.toLowerCase().includes(q));
  list.sort((a, b) => (ar && !a.ar) - (ar && !b.ar));
  const sample = escapeHtml(n.text.split('\n')[0] || 'اسم');
  if (!list.length) {
    grid.innerHTML = `<p class="note">${state.fontCat === 'mine' ? 'ما رفعت خطوط للحين. اضغط «ارفع خطك» واختر ملف TTF أو OTF من جهازك.' : 'ما لقينا خط بهالاسم.'}</p>`;
    return;
  }
  grid.innerHTML = list.map(f => {
    const off = ar && !f.ar;
    return `<button data-font="${f.family}" class="${f.family === n.font ? 'active' : ''} ${off ? 'off' : ''}" ${off ? 'disabled title="هذا الخط ما فيه حروف عربية"' : ''}>
      <span class="fp" data-fam="${f.family}" style="font-family:'${f.family}','Readex Pro';font-weight:${f.def}">${off ? escapeHtml(f.label) : sample}</span>
      <span class="fn">${escapeHtml(f.label)}${off ? ' · إنجليزي فقط' : ''}${f.weights.length > 1 ? ` · ${f.weights.length} أوزان` : ''}</span>
      ${f.custom ? `<span class="fdel" data-font-del="${f.family}" title="احذف الخط">×</span>` : ''}
    </button>`;
  }).join('');
  fontObserver?.disconnect();
  fontObserver = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const fam = e.target.dataset.fam;
      loadFont(fam, fontBy(fam).def, e.target.textContent);
      fontObserver.unobserve(e.target);
    }
  }, { root: grid, rootMargin: '120px' });
  $$('.fp', grid).forEach(el => fontObserver.observe(el));
  const act = grid.querySelector('.active');
  if (act && !grid.dataset.scrolled) { grid.scrollTop = act.offsetTop - grid.offsetTop - 60; grid.dataset.scrolled = '1'; }
}

function styleTextarea() {
  const ta = $('#designPanel [data-name-text]'); if (!ta) return;
  const n = state.name;
  ta.style.fontFamily = `'${n.font}','Readex Pro'`;
  ta.style.fontWeight = n.weight;
}

const fontFileInput = document.createElement('input');
fontFileInput.type = 'file';
fontFileInput.accept = '.ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2';
fontFileInput.addEventListener('change', async () => {
  const file = fontFileInput.files[0]; fontFileInput.value = '';
  if (!file) return;
  if (file.size > 15 * 1024 * 1024) return toast('ملف الخط كبير مرة (أكثر من 15 ميقا)');
  try {
    const f = await addUserFont(file);
    selectFont(f.family); textCache = null;
    state.fontCat = 'mine';
    renderKeepOpen(); scheduleBuild();
    toast(f.ar || !hasArabic(state.name.text) ? `انضاف الخط «${f.label}» لخطوطك` : `انضاف «${f.label}» بس شكله ما يدعم العربي`, 3500);
  } catch (err) { console.error(err); toast('ما قدرنا نقرا ملف الخط. جرّب TTF أو OTF'); }
});
loadUserFonts();

const designPanel = $('#designPanel');
designPanel.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.range) {
    const id = t.dataset.range, v = +t.value;
    designPanel.querySelector(`[data-out="${id}"]`).textContent = `${fmt(v)} ${t.dataset.unit}`;
    const rb = designPanel.querySelector(`[data-reset="${id}"]`);
    if (rb) rb.hidden = same(v, rangeDefault(id));
    const n = state.name;
    if (id === 'size') state.size = v;
    else if (id === 'margin') state.margin = v;
    else if (id === 'nsize') { n.size = v; textCache = null; }
    else if (id === 'thicken') n.thicken = v;
    else if (id === 'nrelief') n.relief = v;
    else if (id === 'borderW') n.borderW = v;
    else if (id === 'nmargin') n.margin = v;
    else if (id === 'scaleX') n.scaleX = v / 100;
    else if (id === 'skew') n.skew = v;
    else if (id === 'kashida') { n.kashida = v; textCache = null; }
    else if (id === 'spacing') { n.spacing = v; textCache = null; }
    else if (id === 'lineH') { n.lineH = v; textCache = null; }
    else if (id === 'tOutline') state.tag.outline = v;
    else if (id === 'tBorder') state.tag.border = v;
    else if (id === 'tBaseT') state.tag.baseT = v;
    else if (id === 'tMidH') state.tag.midH = v;
    else if (id === 'tTopH') state.tag.topH = v;
    else if (id === 'tInitSize') { state.tag.initialSize = v; initialCache = null; }
    else if (id === 'kLetter') { state.keys.letterSize = v; keyCache.clear(); }
    else if (id === 'kRelief') state.keys.relief = v;
    else if (id === 'holeD') state.attach.hole = v;
    else if (id in state.adv) state.adv[id] = v;
    if (['scaleX', 'skew', 'kashida', 'spacing'].includes(id)) styleTextarea();
    scheduleBuild();
  } else if (t.dataset.relief != null) {
    const s = +t.dataset.relief; state.reliefs[s] = +t.value;
    designPanel.querySelector(`[data-relief-out="${s}"]`).textContent = `${fmt(+t.value)} مم`;
    const rb = designPanel.querySelector(`[data-reset-relief="${s}"]`);
    if (rb) rb.hidden = same(t.value, 0);
    scheduleBuild();
  } else if (t.matches('[data-name-text]')) {
    const hadAr = hasArabic(state.name.text), hadNl = state.name.text.includes('\n');
    state.name.text = t.value; textCache = null;
    if (hadAr !== hasArabic(t.value)) autoFontForScript();
    if (hadAr !== hasArabic(t.value) || hadNl !== t.value.includes('\n')) {
      const pos = t.selectionStart; renderKeepOpen();
      const ta = designPanel.querySelector('[data-name-text]'); ta.focus(); ta.setSelectionRange(pos, pos);
    } else {
      const first = escapeHtml(t.value.split('\n')[0] || 'اسم');
      $$('.font-grid button:not(.off) .fp', designPanel).forEach(el => { el.innerHTML = first; });
    }
    scheduleBuild(350);
  } else if (t.matches('[data-initial-char]')) {
    state.tag.initialChar = t.value.trim(); initialCache = null; scheduleBuild(350);
  } else if (t.matches('[data-font-search]')) {
    state.fontQuery = t.value; renderFontGrid();
  } else if (t.matches('[data-base-text]')) {
    state.baseText = t.value; baseTextCache = null; scheduleBuild(400);
  }
});
designPanel.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('[data-border]')) {
    state.name.border = t.checked;
    designPanel.querySelector('[data-border-ctrls]').hidden = !t.checked;
    scheduleBuild(); updateFilaments();
  } else if (t.matches('[data-base-font]')) { state.baseFont = t.value; loadFont(t.value, fontBy(t.value).def); baseTextCache = null; scheduleBuild(); }
  else if (t.matches('[data-puffy]')) { state.tag.puffy = t.checked; scheduleBuild(); }
  else if (t.matches('[data-initial]')) { state.tag.initial = t.checked; renderKeepOpen(); scheduleBuild(); updateFilaments(); }
  else if (t.matches('[data-groove]')) { state.tag.groove = t.checked; scheduleBuild(); }
  else if (t.matches('[data-initial-font]')) { state.tag.initialFont = t.value; loadFont(t.value, fontBy(t.value).def); initialCache = null; scheduleBuild(); }
  else if (t.matches('[data-dividers]')) { state.keys.dividers = t.checked; scheduleBuild(); }
  else if (t.matches('[data-flexi]')) { state.keys.flexi = t.checked; if (t.checked) { state.keys.shape = 'keyboard'; state.adv.protrude = 6.1; state.texture = 'rings'; } else state.adv.protrude = Math.min(state.adv.protrude, 5.5); renderKeepOpen(); scheduleBuild(); }
  else if (t.matches('[data-upper]')) { state.keys.upper = t.checked; keyCache.clear(); scheduleBuild(); }
  else if (t.matches('[data-joined]')) { state.keys.joined = t.checked; scheduleBuild(); }
});
designPanel.addEventListener('click', e => {
  const del = e.target.closest('[data-font-del]');
  if (del) {
    e.stopPropagation();
    const fam = del.dataset.fontDel;
    removeUserFont(fam).then(() => {
      if (state.name.font === fam) { selectFont('Lalezar'); textCache = null; scheduleBuild(); }
      renderKeepOpen(); toast('انحذف الخط');
    });
    return;
  }
  const t = e.target.closest('button'); if (!t) return;
  if (t.hasAttribute('data-to-english')) {
    const r = toEnglish(state.name.text);
    translit = { ar: state.name.text, words: r.words, lines: r.lines, text: r.text };
    setNameText(r.text);
    return;
  }
  if (t.hasAttribute('data-to-arabic') && translit) {
    const ar = translit.ar; translit = null; setNameText(ar);
    return;
  }
  if (t.dataset.tlWord != null && translit) {
    translit.words[+t.dataset.tlWord].pick = t.dataset.tlPick;
    translit.text = translitText();
    setNameText(translit.text);
    return;
  }
  if (t.dataset.reset || t.dataset.resetRelief != null) {
    const input = t.dataset.reset
      ? designPanel.querySelector(`[data-range="${t.dataset.reset}"]`)
      : designPanel.querySelector(`[data-relief="${t.dataset.resetRelief}"]`);
    if (input) { input.value = t.dataset.reset ? rangeDefault(t.dataset.reset) : 0; input.dispatchEvent(new Event('input', { bubbles: true })); }
    return;
  }
  if (t.dataset.font) {
    selectFont(t.dataset.font); textCache = null;
    syncHeroFont(); renderKeepOpen(); scheduleBuild();
  } else if (t.dataset.fontCat) {
    state.fontCat = t.dataset.fontCat;
    $$('[data-font-cat]', designPanel).forEach(b => b.classList.toggle('active', b === t));
    renderFontGrid();
  } else if (t.hasAttribute('data-font-upload')) {
    fontFileInput.click();
  } else if (t.dataset.weight) {
    state.name.weight = +t.dataset.weight; textCache = null;
    loadFont(state.name.font, state.name.weight);
    $$('[data-weight]', designPanel).forEach(b => b.classList.toggle('active', b === t));
    styleTextarea(); syncHeroFont(); scheduleBuild();
  } else if (t.dataset.align) {
    state.name.align = t.dataset.align; textCache = null;
    $$('[data-align]', designPanel).forEach(b => b.classList.toggle('active', b === t)); scheduleBuild();
  } else if (t.hasAttribute('data-typo-reset')) {
    Object.assign(state.name, { scaleX: 1, skew: 0, kashida: 0, lineH: 1.2, align: 'center', spacing: 0, thicken: 0.1, weight: fontBy(state.name.font).def });
    textCache = null; renderKeepOpen(); scheduleBuild();
  } else if (t.dataset.tstyle) {
    state.tag.style = t.dataset.tstyle; renderKeepOpen(); scheduleBuild();
  } else if (t.dataset.kcolor) {
    state.keys.colorMode = t.dataset.kcolor; renderKeepOpen(); scheduleBuild();
  } else if (t.dataset.texture) {
    state.texture = t.dataset.texture;
    $$('[data-texture]', designPanel).forEach(b => b.classList.toggle('active', b === t));
    scheduleBuild();
  } else if (t.dataset.kshape) {
    state.keys.shape = t.dataset.kshape;
    $$('[data-kshape]', designPanel).forEach(b => b.classList.toggle('active', b === t));
    scheduleBuild();
  } else if (t.dataset.nshape) {
    state.name.shape = t.dataset.nshape;
    $$('[data-nshape]', designPanel).forEach(b => b.classList.toggle('active', b === t)); scheduleBuild();
  } else if (t.dataset.attach) {
    state.attach.type = t.dataset.attach; pendingFocus = 'attach'; renderKeepOpen(); scheduleBuild();
  } else if (t.dataset.side) {
    state.attach.side = t.dataset.side; pendingFocus = 'attach'; renderKeepOpen(); scheduleBuild();
  } else if (t.dataset.role) {
    const to = +t.dataset.to;
    if (t.dataset.role === 'cap') state.capSlot = to; else state.baseSlot = to;
    renderKeepOpen(); recolor();
  } else if (t.dataset.roleAdd) {
    const role = t.dataset.roleAdd;
    const idx = state.slots.push({ color: '#FFFFFF' }) - 1;
    if (role === 'cap') state.capSlot = idx; else state.baseSlot = idx;
    recolor();
    openColor(t, '#FFFFFF', c => { state.slots[idx].color = c; recolor(); });
    onPopClose = () => renderKeepOpen();
  } else if (t.dataset.slotColor != null) {
    const i = +t.dataset.slotColor;
    openColor(t, state.slots[i].color, c => { state.slots[i].color = c; t.querySelector('i').style.background = c; recolor(); });
  } else if (t.dataset.goto) {
    goStep(t.dataset.goto);
  } else if (t.dataset.dl) {
    doDownload(t.dataset.dl);
  }
});

// ---------------------------------------------------------------- camera follows the section you work on
let pendingFocus = null;
function resolvedSide() {
  const s = state.attach.side, rtl = hasArabic(state.name.text);
  return s === 'start' ? (rtl ? 'right' : 'left') : s === 'end' ? (rtl ? 'left' : 'right') : s;
}
function focusCamera(what) {
  if (!viewer || !state.result) return;
  if (what === 'bottom') viewer.focusBottom();
  else if (what === 'attach' && state.attach.type !== 'none') viewer.focusSide(resolvedSide());
}
let quietToggleUntil = 0; // panel re-renders re-open sections; those are not user clicks
designPanel.addEventListener('toggle', (e) => {
  const d = e.target;
  if (!d.open || !d.matches('.acc') || performance.now() < quietToggleUntil) return;
  if (d.dataset.acc === 'engrave') focusCamera('bottom');
  if (d.dataset.acc === 'attach') focusCamera('attach');
}, true);
designPanel.addEventListener('focusin', (e) => {
  if (e.target.matches('[data-base-text], [data-base-font]')) focusCamera('bottom');
});

function renderKeepOpen() {
  const open = new Set($$('.acc[open]', designPanel).map(d => d.dataset.acc));
  const scroll = designPanel.scrollTop;
  const gridScroll = designPanel.querySelector('[data-font-grid]')?.scrollTop;
  renderDesignPanel();
  $$('.acc', designPanel).forEach(d => { d.open = open.has(d.dataset.acc); });
  designPanel.scrollTop = scroll;
  const g = designPanel.querySelector('[data-font-grid]');
  if (g && gridScroll != null) { g.scrollTop = gridScroll; g.dataset.scrolled = '1'; }
  if (state.result) updateStats(state.result);
}

function slotColorMap() { const m = {}; state.slots.forEach((s, i) => { m[i] = s.color; }); return m; }
function recolor() { viewer?.setColors(slotColorMap()); updateFilaments(); }

function updateFilaments() {
  const el = designPanel.querySelector('[data-filaments]'); if (!el) return;
  const cols = state.result ? filamentColors(state.result) : usedColors();
  el.innerHTML = 'الفلامنت: ' + cols.map((c, i) => `<i style="background:${c};color:${luminance(hexToRgb(c)) > 150 ? '#24132F' : '#fff'}">${i + 1}</i>`).join('');
  const s = designPanel.querySelector('[data-stat="colors"]'); if (s) s.textContent = cols.length;
}
function filamentColors(result) {
  const order = [...result.parts].sort((a, b) => (a.piece === 'base' ? -1 : 0) - (b.piece === 'base' ? -1 : 0));
  return [...new Set(order.map(p => state.slots[p.slot].color.toUpperCase()))];
}
function updateStats(r) {
  const d = designPanel.querySelector('[data-stat="dims"]'); if (!d) return;
  d.textContent = `${r.size.w.toFixed(0)}×${r.size.d.toFixed(0)}×${r.size.h.toFixed(0)}`;
  designPanel.querySelector('[data-stat="grams"]').textContent = `${(r.volume / 1000 * 1.24).toFixed(1)} g`;
  updateFilaments();
}

// ---------------------------------------------------------------- build
let buildTimer = null, buildSeq = 0;
function scheduleBuild(delay = 160) {
  clearTimeout(buildTimer);
  buildTimer = setTimeout(rebuild, delay);
}

// switch to a fitting font when the text changes between Arabic and English
const DEFAULT_FONTS = {
  ar: { name: 'Lalezar', tag: 'Aref Ruqaa', keys: 'Baloo Bhaijaan 2' },
  en: { name: 'Titan One', tag: 'Pacifico', keys: 'Fredoka' },
};
function autoFontForScript() {
  const ar = hasArabic(state.name.text);
  const cur = fontBy(state.name.font);
  if (ar && !cur.ar) selectFont(DEFAULT_FONTS.ar[state.mode] || 'Lalezar');
  else if (!ar && cur.cat !== 'latin' && !cur.custom) selectFont(DEFAULT_FONTS.en[state.mode] || 'Titan One');
  else return;
  textCache = null; keyCache.clear();
  syncHeroFont();
}

// text -> centred outline polygons in mm
async function shapeText(text, family, weight, sizeMM, opts) {
  await loadFont(family, weight, text);
  const tf = await textField(text, family, weight, sizeMM, 10, opts);
  let polys = tf ? fieldToPolys(tf.field, tf.W, tf.H, { scale: 1 / tf.pxPerMM, eps: 0.22, minArea: 3 }) : [];
  if (polys.length) { const b = polysBounds(polys); polys = polys.map(p => p.map(([x, y]) => [x - b.cx, y - b.cy])); }
  return polys;
}
// letters whose standalone form is easy to misread on a key get their usual
// "letter on its own" spelling: a lone ه looks like the digit ٥, so it is written هـ
function keyGlyph(ch) {
  return ch === 'ه' ? 'ه‍' : ch;
}

// one Arabic letter in its joined form, anchored on a shared baseline so the
// kashida strokes line up from key to key; the strokes are clipped at the key edge
async function joinedGlyph(ch, pre, suf, family, weight, sizeMM) {
  const str = 'ـ'.repeat(pre) + ch + 'ـ'.repeat(suf);
  await loadFont(family, weight, str);
  const tf = await textField(str, family, weight, sizeMM, 10);
  if (!tf) return [];
  const c = document.createElement('canvas').getContext('2d');
  c.font = `${weight} ${Math.max(20, Math.round(sizeMM * 10))}px "${family}"`;
  c.direction = 'rtl';
  const wPre = pre ? c.measureText('ـ'.repeat(pre)).width : 0;
  const wSuf = suf ? c.measureText('ـ'.repeat(suf)).width : 0;
  const cx = tf.W / 2 + (wSuf - wPre) / 2;
  const polys = fieldToPolys(tf.field, tf.W, tf.H, { scale: 1 / tf.pxPerMM, eps: 0.22, minArea: 3, cx, cy: tf.baseline });
  const base = -sizeMM * 0.2; // baseline a little under the key centre
  return polys.map(p => p.map(([x, y]) => [x, y + base]));
}

// width + slant from the typography panel
function transformPolys(polys) {
  const n = state.name;
  const sx = n.scaleX, k = Math.tan(-n.skew * Math.PI / 180);
  if (sx === 1 && !k) return polys;
  return polys.map(p => p.map(([x, y]) => [x * sx + y * k, y]));
}

async function getTextPolys() {
  const n = state.name;
  const key = [n.text, n.font, n.weight, n.size, n.kashida, n.spacing, n.lineH, n.align].join('|');
  if (!textCache || textCache.key !== key) {
    const f = fontBy(n.font);
    await loadFont(f.family, n.weight, n.text);
    const text = applyKashida(n.text, n.kashida);
    const tf = await textField(text, f.family, n.weight, n.size, 10, { lineH: n.lineH, align: n.align, spacing: n.spacing });
    let polys = tf ? fieldToPolys(tf.field, tf.W, tf.H, { scale: 1 / tf.pxPerMM, eps: 0.22, minArea: 3 }) : [];
    if (polys.length) {
      const b = polysBounds(polys);
      polys = polys.map(p => p.map(([x, y]) => [x - b.cx, y - b.cy]));
    }
    textCache = { key, polys };
  }
  // width + slant are cheap affine transforms on the outlines
  const sx = n.scaleX, k = Math.tan(-n.skew * Math.PI / 180);
  if (sx === 1 && !k) return textCache.polys;
  return textCache.polys.map(p => p.map(([x, y]) => [x * sx + y * k, y]));
}

async function getBaseTextPolys() {
  if (!state.baseText.trim()) return null;
  const key = state.baseText + '|' + state.baseFont;
  if (baseTextCache && baseTextCache.key === key) return baseTextCache.polys;
  const f = fontBy(state.baseFont);
  await loadFont(f.family, f.def, state.baseText);
  const tf = await textField(state.baseText, f.family, f.def, 6, 12);
  let polys = tf ? fieldToPolys(tf.field, tf.W, tf.H, { scale: 1 / tf.pxPerMM, eps: 0.15, minArea: 2 }) : [];
  if (polys.length) { const b = polysBounds(polys); polys = polys.map(p => p.map(([x, y]) => [x - b.cx, y - b.cy])); }
  baseTextCache = { key, polys };
  return polys;
}

const scalePolys = (polys, s) => polys.map(p => p.map(([x, y]) => [x * s, y * s]));

async function makeSpec() {
  const common = {
    capSlot: state.capSlot, baseSlot: state.baseSlot,
    attach: { ...state.attach, type: attachType() }, adv: { ...state.adv }, texture: state.texture,
    baseText: await getBaseTextPolys(),
  };
  const rtl = hasArabic(state.name.text);
  const side = state.attach.side === 'start' ? (rtl ? 'right' : 'left') : state.attach.side === 'end' ? (rtl ? 'left' : 'right') : state.attach.side;
  common.attach = { ...common.attach, side };
  if (state.mode === 'tag') {
    const n = state.name, t = state.tag;
    const polys = await getTextPolys();
    if (!polys.length) return null;
    let initial = null;
    if (t.initial) {
      const ch = t.initialChar || firstLetter(n.text);
      const key = [ch, t.initialFont, t.initialSize].join('|');
      if (!initialCache || initialCache.key !== key) {
        const f = fontBy(t.initialFont);
        let p = await shapeText(ch, f.family, f.def, 40);
        if (p.length) { const b = polysBounds(p); const k = t.initialSize / b.h; p = p.map(q => q.map(([x, y]) => [x * k, y * k])); }
        initialCache = { key, polys: p };
      }
      initial = initialCache.polys;
    }
    return {
      kind: 'tag', text: polys, grow: n.thicken, initial, pixel: !!fontBy(n.font).pixel,
      tag: { ...t }, textSlot: 0, outlineSlot: 1, backSlot: 2, initialSlot: 3,
      attach: common.attach,
    };
  }
  if (state.mode === 'keys') {
    const n = state.name, k = state.keys;
    const f = fontBy(n.font);
    let chars = [...n.text.replace(/\s+/g, ' ').trim()].slice(0, 14);
    if (!chars.length) return null;
    if (k.upper && !rtl) chars = chars.map(c => c.toUpperCase());
    if (k.colorMode === 'rainbow') RAINBOW.forEach((c, i) => { if (!state.slots[4 + i]) state.slots[4 + i] = { color: c }; });
    const keys = [];
    const joined = k.joined && rtl;
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      let polys = [];
      if (joined && AR_LETTER.test(ch)) {
        // each key shows the letter in its in-word form, with a kashida running to the key edge
        const joinPrev = i > 0 && AR_LETTER.test(chars[i - 1]) && !NO_LEFT_JOIN.has(chars[i - 1]);
        const joinNext = i < chars.length - 1 && AR_LETTER.test(chars[i + 1]) && !NO_LEFT_JOIN.has(ch);
        const pre = joinPrev ? 7 : 0, suf = joinNext ? 7 : 0;
        const ck = ['J', ch, pre, suf, f.family, n.weight, k.letterSize].join('|');
        const g = !pre && !suf ? keyGlyph(ch) : ch;
        if (!keyCache.has(ck)) keyCache.set(ck, await joinedGlyph(g, pre, suf, f.family, n.weight, k.letterSize * 1.15));
        polys = transformPolys(keyCache.get(ck));
      } else if (ch !== ' ') {
        const ck = [ch, f.family, n.weight, k.letterSize].join('|');
        if (!keyCache.has(ck)) {
          let p = await shapeText(keyGlyph(ch), f.family, n.weight, 20);
          if (p.length) {
            const b = polysBounds(p);
            const s = Math.min(k.letterSize / b.h, 12.6 / b.w, 12.6 / b.h);
            p = p.map(q => q.map(([x, y]) => [x * s, y * s]));
          }
          keyCache.set(ck, p);
        }
        polys = transformPolys(keyCache.get(ck));
      }
      const capSlot = k.colorMode === 'rainbow' ? 4 + (i % RAINBOW.length) : k.colorMode === 'alt' && i % 2 ? 3 : 1;
      keys.push({ polys, capSlot, letterSlot: 0 });
    }
    return {
      ...common, kind: 'keys', keys, rtl, grow: n.thicken, dividers: k.dividers, faceInset: joined ? 0.35 : 0.9, keyShape: k.shape || 'classic', flexi: !!k.flexi,
      reliefs: { 0: k.relief }, baseSlot: 2,
    };
  }
  if (state.mode === 'name') {
    const n = state.name;
    const polys = await getTextPolys();
    if (!polys.length) return null;
    return {
      ...common,
      art: [{ slot: 0, polys, grow: n.thicken }], pixel: !!fontBy(n.font).pixel,
      textBorder: n.border ? { slot: 1, width: n.borderW } : null,
      cap: { type: n.shape, margin: n.margin, bridge: true },
      reliefs: { 0: n.relief, 1: n.border ? n.relief : 0 },
    };
  }
  const a = state.art;
  const s = state.size / Math.max(a.W, a.H);
  return {
    ...common,
    art: a.slotPolys.map(sp => ({ slot: sp.slot, polys: scalePolys(sp.polys, s) })),
    basisPolys: state.shape === 'original' ? scalePolys(a.fgPolys, s) : null,
    cap: state.shape === 'original' ? { type: 'contour', margin: state.margin } : { type: state.shape, size: state.size, margin: state.margin },
    reliefs: { ...state.reliefs },
  };
}

async function rebuild() {
  if (state.step !== 'design' || !viewer) return;
  const seq = ++buildSeq;
  $('#vpLoading').hidden = false;
  $('#vpError').hidden = true;
  await nextFrame();
  try {
    const spec = await makeSpec();
    if (seq !== buildSeq) return;
    if (!spec) { showError('اكتب نص عشان نبني الكليكر'); $('#vpLoading').hidden = true; return; }
    const t0 = performance.now();
    const res = spec.kind === 'tag' ? buildNameTag(spec) : spec.kind === 'keys' ? buildKeyStrip(spec) : buildClicker(spec);
    if (seq !== buildSeq) return;
    state.result = res;
    viewer.setModel(res, slotColorMap());
    viewer.setView(state.view);
    if (pendingFocus) { focusCamera(pendingFocus); pendingFocus = null; }
    updateStats(res);
    console.debug('build ms', Math.round(performance.now() - t0));
  } catch (err) {
    console.error(err);
    showError('ما قدرنا نبني المجسم بهالإعدادات. جرّب تكبّر المقاس أو تغيّر الشكل.');
  }
  if (seq === buildSeq) $('#vpLoading').hidden = true;
}

// viewport controls
$('#viewSeg').addEventListener('click', e => {
  const b = e.target.closest('[data-view]'); if (!b) return;
  state.view = b.dataset.view;
  $$('#viewSeg button').forEach(x => x.classList.toggle('active', x === b));
  viewer?.setView(state.view);
});
const pressBtn = $('#pressBtn');
function doPress() {
  if (!viewer) return;
  viewer.press();
  ViewerMod.clickSound(false);
  setTimeout(() => ViewerMod.clickSound(true), 130);
}
pressBtn.addEventListener('click', doPress);
window.addEventListener('keydown', e => {
  if (e.code === 'Space' && state.step === 'design' && !$('#app').hidden && !e.target.closest('input,textarea,select')) { e.preventDefault(); pressBtn.classList.add('down'); doPress(); }
});
window.addEventListener('keyup', e => { if (e.code === 'Space') pressBtn.classList.remove('down'); });

function fileTitle() {
  const base = state.mode === 'image' ? 'image' : state.mode + '-' + state.name.text.split('\n')[0];
  return ('kabsa-' + base).replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 40);
}

async function doDownload(kind) {
  const r = state.result;
  if (!r) return toast('استنى لين يخلص بناء المجسم');
  try {
    if (kind === '3mf') {
      const { blob } = await threeMF(r, slotColorMap(), { title: fileTitle() });
      download(blob, fileTitle() + '.3mf');
      toast('تم تنزيل 3MF، افتحه في Bambu Studio وبتطلع الألوان جاهزة');
    } else {
      download(stlZip(r, slotColorMap(), fileTitle()), fileTitle() + '-stl.zip');
      toast('تم تنزيل ملفات STL لكل لون');
    }
  } catch (err) { console.error(err); toast('صار خطأ في التصدير'); }
}

// deep links from the product slider: #start-name | -tag | -keys | -image (old #start=… still works)
(function startFromHash() {
  const m = location.hash.match(/^#start[=-](\w+)/);
  if (!m) return;
  try { history.replaceState(null, '', location.pathname); } catch { /* sandboxed page */ }
  const p = m[1];
  if (p === 'image') { $('.drop-card [data-pick]')?.focus(); return; }
  const sample = { name: 'فهد', tag: 'نورة', keys: 'خالد' }[p];
  if (sample) startProduct(p, sample);
})();

// expose for debugging
// "المنتجات" buttons go back to the product slider (a hosted copy says where it lives)
if (window.KABSA_HOME) $$('[data-home-link]').forEach(a => { a.href = window.KABSA_HOME; });

window.__kabsa = { state, get viewer() { return viewer; } };
