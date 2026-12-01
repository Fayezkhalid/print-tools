// Font library: Google Fonts with real Arabic support + Latin display fonts + user-uploaded fonts.

export const CATS = [
  ['all', 'الكل'], ['kufi', 'كوفي'], ['naskh', 'نسخ'], ['hand', 'رقعة ويدوي'], ['display', 'عناوين عريضة'],
  ['modern', 'عصري'], ['deco', 'زخرفي'], ['latin', 'إنجليزي (الكل)'], ['bubble', 'إنجليزي منفوخ'], ['script', 'إنجليزي يدوي'],
  ['bold', 'إنجليزي عريض'], ['games', 'ألعاب وبكسل'], ['movies', 'أفلام ومغامرات'], ['kids', 'أطفال وكرتون'], ['mine', 'خطوطي'],
];

// does font f belong to category c?
export function inCat(f, c) {
  if (c === 'all') return true;
  if (c === 'latin') return !f.ar && !f.custom;
  if (['bubble', 'script', 'bold', 'games', 'movies', 'kids'].includes(c)) return f.sub === c;
  return f.cat === c;
}

const A = (family, label, cat, weights, def) => ({ family, label, cat, ar: true, weights, def: def ?? weights[weights.length > 1 ? weights.length - 2 : 0] });
const L = (family, label, cat, weights, def) => ({ family, label, cat: 'latin', sub: cat, ar: false, weights, def: def ?? weights[weights.length > 1 ? weights.length - 2 : 0] });
const W9 = [100, 200, 300, 400, 500, 600, 700, 800, 900];
// pixel / block fonts: the whole tag (letters, outline, back) is built with square corners
const P = (family, label, weights, def) => ({ ...L(family, label, 'games', weights, def), pixel: true });

export const GOOGLE_FONTS = [
  // كوفي
  A('Reem Kufi', 'ريم كوفي', 'kufi', [400, 500, 600, 700], 700),
  A('Noto Kufi Arabic', 'نوتو كوفي', 'kufi', W9, 900),
  A('Kufam', 'كوفام', 'kufi', [400, 500, 600, 700, 800, 900], 800),
  A('Qahiri', 'قاهري', 'kufi', [400]),
  A('Alexandria', 'الإسكندرية', 'kufi', W9, 800),
  { ...A('Handjet', 'هاندجت (بكسل)', 'deco', W9, 700), pixel: true },
  // نسخ
  A('Amiri', 'أميري', 'naskh', [400, 700], 700),
  A('Scheherazade New', 'شهرزاد', 'naskh', [400, 500, 600, 700], 700),
  A('Markazi Text', 'مركزي', 'naskh', [400, 500, 600, 700], 700),
  A('Alkalami', 'القلمي', 'naskh', [400]),
  // رقعة ويدوي
  A('Aref Ruqaa', 'رقعة عارف', 'hand', [400, 700], 700),
  A('Ruwudu', 'رُوضو (ديواني)', 'hand', [400, 500, 600, 700], 700),
  A('Marhey', 'مرحي', 'hand', [300, 400, 500, 600, 700], 700),
  A('Playpen Sans Arabic', 'بلاي بن', 'hand', [100, 200, 300, 400, 500, 600, 700, 800], 700),
  A('Gulzar', 'كلزار (نستعليق)', 'hand', [400]),
  // عناوين عريضة
  A('Lalezar', 'لاله‌زار', 'display', [400]),
  A('Rakkas', 'ركّاس', 'display', [400]),
  A('Jomhuria', 'جمهورية', 'display', [400]),
  A('Katibeh', 'كاتبة', 'display', [400]),
  A('Lemonada', 'ليمونادة', 'display', [300, 400, 500, 600, 700], 700),
  A('Baloo Bhaijaan 2', 'بالو بهايجان', 'display', [400, 500, 600, 700, 800], 800),
  A('Changa', 'تشانقا', 'display', [200, 300, 400, 500, 600, 700, 800], 800),
  A('Badeen Display', 'بديع', 'display', [400]),
  // عصري
  A('Cairo', 'القاهرة', 'modern', [200, 300, 400, 500, 600, 700, 800, 900], 900),
  A('Tajawal', 'تجوال', 'modern', [200, 300, 400, 500, 700, 800, 900], 800),
  A('Almarai', 'المراعي', 'modern', [300, 400, 700, 800], 800),
  A('IBM Plex Sans Arabic', 'آي بي إم بلكس', 'modern', [100, 200, 300, 400, 500, 600, 700], 700),
  A('Zain', 'زين', 'modern', [200, 300, 400, 700, 800, 900], 900),
  A('Beiruti', 'بيروتي', 'modern', [200, 300, 400, 500, 600, 700, 800, 900], 800),
  A('Mada', 'مدى', 'modern', [200, 300, 400, 500, 600, 700, 800, 900], 900),
  A('El Messiri', 'المسيري', 'modern', [400, 500, 600, 700], 700),
  // زخرفي
  A('Blaka', 'بلاكا', 'deco', [400]),
  // English: games & pixel (pixel fonts build fully square tags)
  P('Pixelify Sans', 'Pixelify Sans', [400, 500, 600, 700], 700),
  P('Silkscreen', 'Silkscreen', [400, 700], 700),
  P('Press Start 2P', 'Press Start 2P', [400]),
  P('Jersey 10', 'Jersey 10', [400]),
  P('Jersey 25', 'Jersey 25', [400]),
  P('Tiny5', 'Tiny5', W9, 700),
  P('VT323', 'VT323', [400]),
  P('Sixtyfour', 'Sixtyfour', [400]),
  P('Workbench', 'Workbench', [400]),
  L('Russo One', 'Russo One', 'games', [400]),
  L('Zen Dots', 'Zen Dots', 'games', [400]),
  L('Wallpoet', 'Wallpoet', 'games', [400]),
  L('Black Han Sans', 'Black Han Sans', 'games', [400]),
  L('Stalinist One', 'Stalinist One', 'games', [400]),
  L('Danfo', 'Danfo', 'games', [400]),
  L('Racing Sans One', 'Racing Sans One', 'games', [400]),
  L('Teko', 'Teko', 'games', [300, 400, 500, 600, 700], 600),
  L('Graduate', 'Graduate', 'games', [400]),
  L('Bowlby One SC', 'Bowlby One SC', 'games', [400]),
  L('Ultra', 'Ultra', 'games', [400]),
  L('Climate Crisis', 'Climate Crisis', 'games', [400]),
  L('Sonsie One', 'Sonsie One', 'games', [400]),
  L('Turret Road', 'Turret Road', 'games', [200, 300, 400, 500, 700, 800], 800),
  L('Gugi', 'Gugi', 'games', [400]),
  L('Sedgwick Ave Display', 'Sedgwick (Graffiti)', 'games', [400]),
  L('Stick No Bills', 'Stick No Bills', 'games', [200, 300, 400, 500, 600, 700, 800], 700),
  // English: movies & adventure (horror, western, fantasy, pirates, retro)
  L('Creepster', 'Creepster', 'movies', [400]),
  L('Nosifer', 'Nosifer', 'movies', [400]),
  L('Butcherman', 'Butcherman', 'movies', [400]),
  L('Eater', 'Eater', 'movies', [400]),
  L('Metal Mania', 'Metal Mania', 'movies', [400]),
  L('Rubik Beastly', 'Rubik Beastly', 'movies', [400]),
  L('Rubik Wet Paint', 'Rubik Wet Paint', 'movies', [400]),
  L('Jolly Lodger', 'Jolly Lodger', 'movies', [400]),
  L('Mystery Quest', 'Mystery Quest', 'movies', [400]),
  L('Rye', 'Rye', 'movies', [400]),
  L('Smokum', 'Smokum', 'movies', [400]),
  L('Sancreek', 'Sancreek', 'movies', [400]),
  L('Cinzel Decorative', 'Cinzel Decorative', 'movies', [400, 700, 900], 900),
  L('Uncial Antiqua', 'Uncial Antiqua', 'movies', [400]),
  L('MedievalSharp', 'MedievalSharp', 'movies', [400]),
  L('Pirata One', 'Pirata One', 'movies', [400]),
  L('New Rocker', 'New Rocker', 'movies', [400]),
  L('Germania One', 'Germania One', 'movies', [400]),
  { ...L('Jacquard 24', 'Jacquard 24', 'movies', [400]), pixel: true },
  { ...L('Jacquarda Bastarda 9', 'Jacquarda Bastarda', 'movies', [400]), pixel: true },
  L('Griffy', 'Griffy', 'movies', [400]),
  L('Fontdiner Swanky', 'Fontdiner Swanky', 'movies', [400]),
  L('Fascinate', 'Fascinate', 'movies', [400]),
  L('Irish Grover', 'Irish Grover', 'movies', [400]),
  L('Mountains of Christmas', 'Mountains of Christmas', 'movies', [400, 700], 700),
  // English: kids & cartoons
  L('Slackey', 'Slackey', 'kids', [400]),
  L('Darumadrop One', 'Darumadrop One', 'kids', [400]),
  L('Bagel Fat One', 'Bagel Fat One', 'kids', [400]),
  L('Freckle Face', 'Freckle Face', 'kids', [400]),
  L('Kranky', 'Kranky', 'kids', [400]),
  L('Love Ya Like A Sister', 'Love Ya Like A Sister', 'kids', [400]),
  L('Frijole', 'Frijole', 'kids', [400]),
  L('Reggae One', 'Reggae One', 'kids', [400]),
  L('RocknRoll One', 'RocknRoll One', 'kids', [400]),
  L('Rock Salt', 'Rock Salt', 'kids', [400]),
  L('Gochi Hand', 'Gochi Hand', 'kids', [400]),
  L('Schoolbell', 'Schoolbell', 'kids', [400]),
  // English: bubbly / puffy
  L('Modak', 'Modak', 'bubble', [400]),
  L('Titan One', 'Titan One', 'bubble', [400]),
  L('Lilita One', 'Lilita One', 'bubble', [400]),
  L('Bubblegum Sans', 'Bubblegum Sans', 'bubble', [400]),
  L('Rammetto One', 'Rammetto One', 'bubble', [400]),
  L('Coiny', 'Coiny', 'bubble', [400]),
  L('Sniglet', 'Sniglet', 'bubble', [400, 800], 800),
  L('Cherry Bomb One', 'Cherry Bomb One', 'bubble', [400]),
  L('Mochiy Pop One', 'Mochiy Pop One', 'bubble', [400]),
  L('Grandstander', 'Grandstander', 'bubble', [100, 200, 300, 400, 500, 600, 700, 800, 900], 900),
  L('Sour Gummy', 'Sour Gummy', 'bubble', [100, 200, 300, 400, 500, 600, 700, 800, 900], 800),
  L('Gluten', 'Gluten', 'bubble', [100, 200, 300, 400, 500, 600, 700, 800, 900], 800),
  L('Chewy', 'Chewy', 'bubble', [400]),
  L('Luckiest Guy', 'Luckiest Guy', 'bubble', [400]),
  L('Spicy Rice', 'Spicy Rice', 'bubble', [400]),
  L('Boogaloo', 'Boogaloo', 'bubble', [400]),
  L('Londrina Solid', 'Londrina Solid', 'bubble', [100, 300, 400, 900], 900),
  L('Carter One', 'Carter One', 'bubble', [400]),
  L('Mouse Memoirs', 'Mouse Memoirs', 'bubble', [400]),
  L('Emilys Candy', 'Emilys Candy', 'bubble', [400]),
  // English: script
  L('Leckerli One', 'Leckerli One', 'script', [400]),
  L('Cookie', 'Cookie', 'script', [400]),
  L('Damion', 'Damion', 'script', [400]),
  L('Norican', 'Norican', 'script', [400]),
  L('Lily Script One', 'Lily Script One', 'script', [400]),
  L('Playball', 'Playball', 'script', [400]),
  L('Chicle', 'Chicle', 'script', [400]),
  L('Pacifico', 'Pacifico', 'script', [400]),
  L('Lobster', 'Lobster', 'script', [400]),
  L('Dancing Script', 'Dancing Script', 'script', [400, 500, 600, 700], 700),
  L('Great Vibes', 'Great Vibes', 'script', [400]),
  L('Satisfy', 'Satisfy', 'script', [400]),
  L('Kaushan Script', 'Kaushan Script', 'script', [400]),
  L('Sacramento', 'Sacramento', 'script', [400]),
  L('Yellowtail', 'Yellowtail', 'script', [400]),
  L('Courgette', 'Courgette', 'script', [400]),
  L('Caveat', 'Caveat', 'script', [400, 500, 600, 700], 700),
  L('Permanent Marker', 'Permanent Marker', 'script', [400]),
  L('Bebas Neue', 'Bebas Neue', 'bold', [400]),
  L('Anton', 'Anton', 'bold', [400]),
  L('Bungee', 'Bungee', 'bold', [400]),
  L('Bangers', 'Bangers', 'bold', [400]),
  L('Shrikhand', 'Shrikhand', 'bold', [400]),
  L('Black Ops One', 'Black Ops One', 'bold', [400]),
  L('Alfa Slab One', 'Alfa Slab One', 'bold', [400]),
  L('Abril Fatface', 'Abril Fatface', 'bold', [400]),
  L('Rubik Mono One', 'Rubik Mono One', 'bold', [400]),
  L('Righteous', 'Righteous', 'bold', [400]),
  L('Fredoka', 'Fredoka', 'bold', [300, 400, 500, 600, 700], 700),
  L('Baloo 2', 'Baloo 2', 'bold', [400, 500, 600, 700, 800], 800),
  L('Comfortaa', 'Comfortaa', 'clean', [300, 400, 500, 600, 700], 700),
  L('Poppins', 'Poppins', 'clean', W9, 800),
  L('Playfair Display', 'Playfair Display', 'clean', [400, 500, 600, 700, 800, 900], 800),
  L('Cinzel', 'Cinzel', 'clean', [400, 500, 600, 700, 800, 900], 800),
  L('Orbitron', 'Orbitron', 'clean', [400, 500, 600, 700, 800, 900], 800),
  L('Audiowide', 'Audiowide', 'clean', [400]),
];

export const WEIGHT_NAMES = { 100: 'رفيع جداً', 200: 'رفيع', 300: 'خفيف', 400: 'عادي', 500: 'متوسط', 600: 'شبه عريض', 700: 'عريض', 800: 'عريض جداً', 900: 'أسود' };

// ---------- registry ----------
const custom = [];
export function allFonts() { return [...custom, ...GOOGLE_FONTS]; }
export function fontBy(family) { return allFonts().find(f => f.family === family) || GOOGLE_FONTS[0]; }

// ---------- loading ----------
const loaded = new Map(); // key family|weight -> Promise
const linked = new Set();
function linkCss(family, weights) {
  const key = family + '|' + weights.join(',');
  if (linked.has(key)) return;
  linked.add(key);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  const fam = encodeURIComponent(family).replace(/%20/g, '+');
  link.href = weights.length === 1 && weights[0] === 400
    ? `https://fonts.googleapis.com/css2?family=${fam}&display=swap`
    : `https://fonts.googleapis.com/css2?family=${fam}:wght@${weights.join(';')}&display=swap`;
  document.head.appendChild(link);
}

// Load one weight of a font (enough to render it). Resolves when glyphs are ready.
export function loadFont(family, weight, sample = 'أبجد Abc') {
  const f = fontBy(family);
  if (f.custom) return Promise.resolve();
  const w = f.weights.includes(weight) ? weight : f.def;
  const key = family + '|' + w;
  if (!loaded.has(key)) {
    linkCss(family, [w]);
    loaded.set(key, (async () => {
      for (let i = 0; i < 40; i++) {
        try {
          const r = await document.fonts.load(`${w} 40px "${family}"`, sample);
          if (r.length) return true;
        } catch { /* keep waiting */ }
        await new Promise(r => setTimeout(r, 120));
      }
      return false;
    })());
  }
  return loaded.get(key);
}

// ---------- kashida (tatweel) ----------
export const AR_LETTER = /[ؠ-ؿف-يٮ-ۓۺ-ۼ]/;
export const NO_LEFT_JOIN = new Set([...'اأإآٱدذرزوؤةءژڈڑ']);
export function applyKashida(text, n) {
  if (!n) return text;
  return text.split('\n').map(line => line.split(' ').map(word => {
    const ch = [...word];
    let pos = -1;
    for (let i = 0; i < ch.length - 1; i++) {
      if (AR_LETTER.test(ch[i]) && !NO_LEFT_JOIN.has(ch[i]) && AR_LETTER.test(ch[i + 1])) pos = i;
    }
    if (pos < 0) return word;
    // prefer the join before the last letter, the classic place for a kashida
    return ch.slice(0, pos + 1).join('') + 'ـ'.repeat(n) + ch.slice(pos + 1).join('');
  }).join(' ')).join('\n');
}

export const hasArabic = (s) => /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/.test(s);

// ---------- user fonts (IndexedDB) ----------
function db() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('kabsa-fonts', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('fonts', { keyPath: 'family' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

async function register(family, label, buf) {
  const face = new FontFace(family, buf);
  await face.load();
  document.fonts.add(face);
  const ar = supportsArabic(family);
  const entry = { family, label, cat: 'mine', ar, weights: [400], def: 400, custom: true };
  const i = custom.findIndex(c => c.family === family);
  if (i >= 0) custom[i] = entry; else custom.unshift(entry);
  return entry;
}

export async function addUserFont(file) {
  const buf = await file.arrayBuffer();
  const label = file.name.replace(/\.(ttf|otf|woff2?|ttc)$/i, '');
  const family = 'User ' + label.replace(/[^\w؀-ۿ -]/g, '').trim();
  const entry = await register(family, label, buf.slice(0));
  try {
    const d = await db();
    d.transaction('fonts', 'readwrite').objectStore('fonts').put({ family, label, buf });
  } catch { /* storage unavailable: keep for this session */ }
  return entry;
}

export async function removeUserFont(family) {
  const i = custom.findIndex(c => c.family === family);
  if (i >= 0) custom.splice(i, 1);
  try { const d = await db(); d.transaction('fonts', 'readwrite').objectStore('fonts').delete(family); } catch { /* ignore */ }
}

export async function loadUserFonts() {
  try {
    const d = await db();
    const all = await new Promise((res, rej) => {
      const r = d.transaction('fonts').objectStore('fonts').getAll();
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    for (const f of all) { try { await register(f.family, f.label, f.buf); } catch { /* broken file */ } }
  } catch { /* no storage */ }
}

// Does this (loaded) font draw Arabic itself, rather than falling back?
function supportsArabic(family) {
  const c = document.createElement('canvas').getContext('2d');
  const s = 'بسم الله كتب';
  c.font = `60px "${family}", monospace`; const a = c.measureText(s).width;
  c.font = `60px "${family}", serif`; const b = c.measureText(s).width;
  c.font = '60px monospace'; const m = c.measureText(s).width;
  c.font = '60px serif'; const sf = c.measureText(s).width;
  return !(Math.abs(a - m) < 0.5 && Math.abs(b - sf) < 0.5);
}
