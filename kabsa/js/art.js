// Built-in sample artwork and small illustrations (all original, drawn here).

const O = '#2B1B2E';
const svg = (inner, vb = '0 0 400 400') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="400" height="400">${inner}</svg>`;

const catShape = `<path d="M92 190 L104 62 L186 118 Q200 114 214 118 L296 62 L308 190 Q334 250 300 300 Q256 352 200 352 Q144 352 100 300 Q66 250 92 190 Z"/>`;
// palm tree with date clusters
const frond = (a, len) => {
  const r = (a * Math.PI) / 180, ex = 200 + Math.cos(r) * len, ey = 150 + Math.sin(r) * len * 0.75;
  const nx = -Math.sin(r) * 30, ny = Math.cos(r) * 22;
  const mx = (200 + ex) / 2, my = (150 + ey) / 2 - 26;
  return `M200 150 Q${(mx + nx).toFixed(1)} ${(my + ny).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)} Q${(mx - nx * 0.2).toFixed(1)} ${(my - ny * 0.2 - 18).toFixed(1)} 200 150 Z`;
};
const fronds = [[-170, 150], [-140, 160], [-105, 120], [-75, 120], [-40, 160], [-10, 150], [-200, 120], [20, 120]].map(([a, l]) => frond(a, l)).join(' ');
const trunk = `M184 160 Q178 260 168 352 L232 352 Q222 260 216 160 Z`;
const palm = svg(`
<g stroke="#fff" stroke-width="40" stroke-linejoin="round" fill="#fff"><path d="${fronds}"/><path d="${trunk}"/><rect x="120" y="340" width="160" height="34" rx="17"/></g>
<path d="${trunk}" fill="#B9773E" stroke="${O}" stroke-width="10" stroke-linejoin="round"/>
<path d="M182 200 h36 M178 240 h44 M174 280 h52 M171 318 h58" stroke="${O}" stroke-width="7" stroke-linecap="round"/>
<path d="${fronds}" fill="#3DAA5C" stroke="${O}" stroke-width="10" stroke-linejoin="round"/>
<g fill="#D9822B" stroke="${O}" stroke-width="6"><circle cx="176" cy="176" r="12"/><circle cx="196" cy="186" r="12"/><circle cx="214" cy="174" r="12"/><circle cx="226" cy="192" r="12"/><circle cx="186" cy="200" r="11"/></g>
<rect x="120" y="340" width="160" height="34" rx="17" fill="#F3D58A" stroke="${O}" stroke-width="10"/>`);

// laughing cartoon kid
const kidHead = `<circle cx="200" cy="212" r="122"/><circle cx="82" cy="220" r="26"/><circle cx="318" cy="220" r="26"/>`;
const kidHair = `M82 196 Q74 92 178 78 Q206 60 236 82 Q330 92 318 196 Q300 150 262 140 Q270 120 250 108 Q232 138 186 132 Q196 114 180 104 Q150 140 104 146 Q88 166 82 196 Z`;
const kid = svg(`
<g stroke="#fff" stroke-width="44" stroke-linejoin="round" fill="#fff">${kidHead}<path d="${kidHair}"/></g>
<g fill="#F5C69B" stroke="${O}" stroke-width="11">${kidHead}</g>
<path d="M76 214 q8 -10 16 2 M324 214 q-8 -10 -16 2" fill="none" stroke="${O}" stroke-width="7" stroke-linecap="round"/>
<path d="${kidHair}" fill="#4A2C1D" stroke="${O}" stroke-width="10" stroke-linejoin="round"/>
<path d="M128 198 q22 -24 44 0 M228 198 q22 -24 44 0" fill="none" stroke="${O}" stroke-width="11" stroke-linecap="round"/>
<path d="M140 244 Q200 330 260 244 Z" fill="${O}" stroke="${O}" stroke-width="8" stroke-linejoin="round"/>
<path d="M156 250 H244 Q240 262 230 266 H170 Q160 262 156 250 Z" fill="#FFFFFF"/>
<path d="M172 292 Q200 270 228 292 Q200 306 172 292 Z" fill="#FF6F7D"/>
<circle cx="120" cy="246" r="17" fill="#FF9AA2"/><circle cx="280" cy="246" r="17" fill="#FF9AA2"/>`);

const cat = svg(`
<g stroke="#fff" stroke-width="44" stroke-linejoin="round" fill="#fff">${catShape}</g>
<g stroke="${O}" stroke-width="12" stroke-linejoin="round" fill="#FF9F43">${catShape}</g>
<path d="M118 112 L124 172 L166 136 Z" fill="#FFB8C6" stroke="${O}" stroke-width="8" stroke-linejoin="round"/>
<path d="M282 112 L276 172 L234 136 Z" fill="#FFB8C6" stroke="${O}" stroke-width="8" stroke-linejoin="round"/>
<ellipse cx="200" cy="282" rx="74" ry="52" fill="#FFF6E8" stroke="${O}" stroke-width="8"/>
<ellipse cx="148" cy="222" rx="20" ry="26" fill="${O}"/><ellipse cx="252" cy="222" rx="20" ry="26" fill="${O}"/>
<circle cx="155" cy="212" r="7" fill="#fff"/><circle cx="259" cy="212" r="7" fill="#fff"/>
<path d="M186 258 L214 258 L200 274 Z" fill="#FF6F91" stroke="${O}" stroke-width="7" stroke-linejoin="round"/>
<path d="M200 274 Q200 296 178 296 M200 274 Q200 296 222 296" fill="none" stroke="${O}" stroke-width="8" stroke-linecap="round"/>
<circle cx="118" cy="262" r="15" fill="#FF8FA3"/><circle cx="282" cy="262" r="15" fill="#FF8FA3"/>`);

const sunRays = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  const p = (r, da) => `${(200 + Math.cos(a + da) * r).toFixed(1)},${(200 + Math.sin(a + da) * r).toFixed(1)}`;
  return `M${p(118, -0.16)} L${p(178, 0)} L${p(118, 0.16)} Z`;
}).join(' ');
const sun = svg(`
<g stroke="#fff" stroke-width="40" stroke-linejoin="round" fill="#fff"><path d="${sunRays}"/><circle cx="200" cy="200" r="120"/></g>
<path d="${sunRays}" fill="#FFB020" stroke="${O}" stroke-width="10" stroke-linejoin="round"/>
<circle cx="200" cy="200" r="120" fill="#FFD43B" stroke="${O}" stroke-width="12"/>
<path d="M150 176 q14 -18 28 0 M222 176 q14 -18 28 0" fill="none" stroke="${O}" stroke-width="11" stroke-linecap="round"/>
<path d="M156 226 Q200 276 244 226 Z" fill="${O}" stroke="${O}" stroke-width="8" stroke-linejoin="round"/>
<path d="M176 248 Q200 262 224 248 Q200 240 176 248 Z" fill="#FF6F61"/>
<circle cx="138" cy="222" r="14" fill="#FF8A5B"/><circle cx="262" cy="222" r="14" fill="#FF8A5B"/>`);

const cactusBody = `<path d="M170 300 V120 Q170 76 200 76 Q230 76 230 120 V300 Z M170 222 H132 Q108 222 108 196 V150 Q108 132 124 132 Q140 132 140 150 V190 H170 Z M230 196 H260 V138 Q260 120 276 120 Q292 120 292 138 V188 Q292 222 262 222 H230 Z"/>`;
const pot = `<path d="M118 290 H282 L266 360 Q264 372 250 372 H150 Q136 372 134 360 Z"/>`;
const cactus = svg(`
<g stroke="#fff" stroke-width="40" stroke-linejoin="round" fill="#fff">${cactusBody}${pot}</g>
<g fill="#45B36B" stroke="${O}" stroke-width="11" stroke-linejoin="round">${cactusBody}</g>
<path d="M200 100 V280 M124 150 V200 M276 140 V196" stroke="#2F8F52" stroke-width="7" stroke-linecap="round"/>
<g fill="#E9724C" stroke="${O}" stroke-width="11" stroke-linejoin="round">${pot}</g>
<rect x="108" y="282" width="184" height="30" rx="8" fill="#F28C5F" stroke="${O}" stroke-width="11"/>
<circle cx="200" cy="66" r="18" fill="#FF6FA8" stroke="${O}" stroke-width="8"/>
<circle cx="182" cy="160" r="8" fill="${O}"/><circle cx="218" cy="160" r="8" fill="${O}"/>
<path d="M186 182 Q200 196 214 182" fill="none" stroke="${O}" stroke-width="7" stroke-linecap="round"/>`);

const cupBody = `<path d="M96 168 H274 V300 Q274 352 222 352 H148 Q96 352 96 300 Z M274 196 Q330 196 330 246 Q330 296 274 296 V270 Q302 270 302 246 Q302 222 274 222 Z"/>`;
const cup = svg(`
<g stroke="#fff" stroke-width="40" stroke-linejoin="round" fill="#fff">${cupBody}<path d="M150 70 Q130 100 150 130 M200 56 Q180 92 200 128 M250 70 Q230 100 250 130" stroke-width="64"/></g>
<g fill="#4D96FF" stroke="${O}" stroke-width="12" stroke-linejoin="round">${cupBody}</g>
<rect x="96" y="160" width="178" height="26" rx="6" fill="#7DB3FF" stroke="${O}" stroke-width="11"/>
<path d="M185 238 C185 222 160 222 160 242 C160 262 185 276 185 286 C185 276 210 262 210 242 C210 222 185 222 185 238 Z" fill="#FF5C7A" stroke="${O}" stroke-width="8" stroke-linejoin="round"/>
<path d="M150 70 Q130 100 150 130 M200 56 Q180 92 200 128 M250 70 Q230 100 250 130" fill="none" stroke="#A9A2B5" stroke-width="12" stroke-linecap="round"/>`);

export const SAMPLES = [
  { name: 'ولد يضحك', svg: kid },
  { name: 'نخلة', svg: palm },
  { name: 'شمس', svg: sun },
  { name: 'صبّار', svg: cactus },
  { name: 'كوب', svg: cup },
];

export const svgUrl = (s) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);

// ---------- tips (not this / this) ----------
const tile = (inner) => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
export const TIPS = [
  {
    title: 'تجنب الصور الفوتوغرافية',
    text: 'اختر رسمة مسطحة واضحة التفاصيل.',
    bad: tile(`<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ec5e8"/><stop offset="1" stop-color="#f4d7b5"/></linearGradient><radialGradient id="tr" cx=".4" cy=".35"><stop offset="0" stop-color="#7fae63"/><stop offset="1" stop-color="#2f5a2a"/></radialGradient><filter id="bl"><feGaussianBlur stdDeviation="1.4"/></filter></defs><rect width="100" height="100" fill="url(#sk)"/><g filter="url(#bl)"><path d="M0 72 Q30 60 55 70 T100 66 V100 H0Z" fill="#6c8f4e"/><circle cx="34" cy="48" r="20" fill="url(#tr)"/><rect x="31" y="58" width="6" height="18" fill="#5a3d2b"/><circle cx="76" cy="26" r="9" fill="#ffe9a8" opacity=".8"/></g>`),
    good: tile(`<rect width="100" height="100" fill="#fff"/><path d="M8 80 L40 34 L58 58 L70 44 L92 80 Z" fill="#45B36B" stroke="${O}" stroke-width="4" stroke-linejoin="round"/><path d="M33 44 L40 34 L47 44 Z" fill="#fff"/><circle cx="74" cy="24" r="10" fill="#FFD43B" stroke="${O}" stroke-width="4"/>`),
  },
  {
    title: 'تجنب التدرجات والظلال الناعمة',
    text: 'اختر ألوان مسطحة ومساحات لون واضحة.',
    bad: tile(`<defs><radialGradient id="g1" cx=".35" cy=".3"><stop offset="0" stop-color="#ffe0f0"/><stop offset=".5" stop-color="#ff5fa2"/><stop offset="1" stop-color="#6a0f4a"/></radialGradient></defs><rect width="100" height="100" fill="#fff"/><circle cx="50" cy="52" r="34" fill="url(#g1)"/>`),
    good: tile(`<rect width="100" height="100" fill="#fff"/><circle cx="50" cy="52" r="34" fill="#FF5FA2" stroke="${O}" stroke-width="4"/><path d="M34 40 Q40 30 52 30" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`),
  },
  {
    title: 'تجنب التفاصيل الكثيرة',
    text: 'اختر أشكال واضحة وتفاصيل مبسطة.',
    bad: tile(`<rect width="100" height="100" fill="#fff"/>${Array.from({ length: 70 }, (_, i) => { const x = (i * 37) % 92 + 4, y = (i * 53) % 88 + 6, r = (i % 4) + 1.2; const c = ['#FF6F61', '#4D96FF', '#FFD43B', '#45B36B', '#9B5DE5'][i % 5]; return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`; }).join('')}<path d="M10 50 Q30 20 50 50 T90 50" stroke="${O}" stroke-width=".8" fill="none"/>`),
    good: tile(`<rect width="100" height="100" fill="#fff"/><path d="M50 82 C20 62 14 44 24 32 C34 20 48 26 50 36 C52 26 66 20 76 32 C86 44 80 62 50 82 Z" fill="#FF6F61" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>`),
  },
  {
    title: 'تجنب الرسومات ثلاثية الأبعاد',
    text: 'اختر رسومات مسطحة بدون إضاءة واقعية.',
    bad: tile(`<defs><linearGradient id="c1" x1="0" x2="1"><stop offset="0" stop-color="#3a7bd5"/><stop offset="1" stop-color="#173a6b"/></linearGradient><linearGradient id="c2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9cc6ff"/><stop offset="1" stop-color="#5b95e6"/></linearGradient></defs><rect width="100" height="100" fill="#fff"/><ellipse cx="54" cy="84" rx="32" ry="6" fill="#000" opacity=".18"/><path d="M22 36 L50 22 L78 36 L50 50 Z" fill="url(#c2)"/><path d="M22 36 L50 50 V82 L22 68 Z" fill="#2c5fa8"/><path d="M78 36 L50 50 V82 L78 68 Z" fill="url(#c1)"/>`),
    good: tile(`<rect width="100" height="100" fill="#fff"/><rect x="24" y="24" width="52" height="52" rx="8" fill="#4D96FF" stroke="${O}" stroke-width="4"/><rect x="36" y="36" width="28" height="28" rx="4" fill="#fff" stroke="${O}" stroke-width="4"/>`),
  },
  {
    title: 'تجنب الصور الضعيفة',
    text: 'اختر صورة بدقة عالية وحواف حادة.',
    bad: tile(`<rect width="100" height="100" fill="#fff"/>${(() => { let s = ''; for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) { const dx = x - 4.5, dy = y - 4.5, d = Math.hypot(dx, dy); if (d < 4.3) { const c = d > 3.5 ? '#c99a35' : (y < 4 && Math.abs(dx) > 1 && Math.abs(dx) < 2.6) ? '#3b2a20' : '#f2c14e'; s += `<rect x="${x * 10}" y="${y * 10}" width="10.4" height="10.4" fill="${c}"/>`; } } return s; })()}`),
    good: tile(`<rect width="100" height="100" fill="#fff"/><circle cx="50" cy="50" r="40" fill="#FFD43B" stroke="${O}" stroke-width="4"/><circle cx="36" cy="42" r="5" fill="${O}"/><circle cx="64" cy="42" r="5" fill="${O}"/><path d="M34 60 Q50 76 66 60" stroke="${O}" stroke-width="5" fill="none" stroke-linecap="round"/>`),
  },
];

// ---------- attachment icons ----------
// The clicker is drawn quiet (pale), the attachment loud (orange) so it reads at a glance,
// with the real-world thing that goes through it: a key ring, a cord or a strap.
export function attachIcon(type) {
  const A = '#FF7A1A', hole = 'var(--panel,#fff)', s = `stroke="${O}" stroke-width="2.6" stroke-linejoin="round"`;
  const body = `<rect x="20" y="50" width="60" height="42" rx="12" fill="#E9E3F0" ${s}/><rect x="29" y="54" width="42" height="27" rx="8" fill="#FFFFFF" ${s}/>`;
  let back = '', tab = '';
  if (type === 'ring') {
    tab = `<rect x="43" y="36" width="14" height="18" fill="${A}" ${s}/><circle cx="50" cy="30" r="14" fill="${A}" ${s}/><circle cx="50" cy="30" r="6.5" fill="${hole}" ${s}/>`;
    back = `<circle cx="50" cy="15" r="12" fill="none" stroke="#8A9099" stroke-width="4"/>`;
    tab += `<path d="M44.5 25 A12 12 0 0 1 55.5 25" fill="none" stroke="#8A9099" stroke-width="4" stroke-linecap="round"/>`;
  } else if (type === 'loop') {
    // the flexi-style V loop with a round tip, ring through it
    tab = `<path d="M37 52 L44 26 A6.5 6.5 0 0 1 56 26 L63 52" fill="none" stroke="${O}" stroke-width="10.5" stroke-linejoin="round"/><path d="M37 52 L44 26 A6.5 6.5 0 0 1 56 26 L63 52" fill="none" stroke="${A}" stroke-width="6" stroke-linejoin="round"/>`;
    back = `<circle cx="50" cy="14" r="12" fill="none" stroke="#8A9099" stroke-width="4"/>`;
    tab += `<path d="M45 24 A12 12 0 0 1 55 24" fill="none" stroke="#8A9099" stroke-width="4" stroke-linecap="round"/>`;
  } else if (type === 'two') {
    tab = `<rect x="16" y="26" width="68" height="28" rx="14" fill="${A}" ${s}/><circle cx="32" cy="40" r="5.5" fill="${hole}" ${s}/><circle cx="68" cy="40" r="5.5" fill="${hole}" ${s}/>`;
    back = `<path d="M32 40 C30 6 70 6 68 40" fill="none" stroke="#7B4BC4" stroke-width="4" stroke-linecap="round"/>`;
  } else if (type === 'slot') {
    back = `<rect x="34" y="3" width="32" height="40" rx="4" fill="#4DB3E6" ${s}/>`;
    tab = `<rect x="18" y="24" width="64" height="30" rx="11" fill="${A}" ${s}/><rect x="30" y="35" width="40" height="9" rx="4.5" fill="#4DB3E6" ${s}/>`;
  } else {
    tab = `<circle cx="50" cy="28" r="13" fill="none" stroke="#B9B2C2" stroke-width="4"/><path d="M41 37 L59 19" stroke="#B9B2C2" stroke-width="4" stroke-linecap="round"/>`;
  }
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${back}${tab}${body}</svg>`;
}

// ---------- trend product illustrations ----------
export function trendArt(type) {
  if (type === 'tag') {
    const t = (txt, y, fill, stroke, sw) => `<text x="150" y="${y}" text-anchor="middle" font-family="Pacifico, cursive" font-size="54" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke">${txt}</text>`;
    return `<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg">
      <circle cx="34" cy="86" r="17" fill="#F7A8C4"/><circle cx="34" cy="86" r="7" fill="var(--panel,#fff)"/>
      <g transform="translate(4,8)">${t('Lily', 100, '#C2548A', '#C2548A', 30)}</g>
      ${t('Lily', 100, '#F7A8C4', '#F7A8C4', 30)}
      ${t('Lily', 100, '#E8417A', '#FFFFFF', 12)}
    </svg>`;
  }
  if (type === 'keys') {
    const letters = ['N', 'O', 'R', 'A'];
    const cols = ['#FFFFFF', '#FFD200', '#FFFFFF', '#FFD200'];
    const keys = letters.map((l, i) => {
      const x = 40 + i * 56;
      return `<g><rect x="${x}" y="52" width="48" height="50" rx="9" fill="#00000022"/><rect x="${x}" y="44" width="48" height="50" rx="9" fill="${cols[i]}" stroke="#24132F" stroke-width="2.5"/><rect x="${x + 6}" y="48" width="36" height="36" rx="7" fill="${cols[i]}" stroke="#24132F22" stroke-width="2"/><text x="${x + 24}" y="76" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="24" fill="#24132F">${l}</text></g>`;
    }).join('');
    return `<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg">
      <path d="M22 70 Q-6 20 18 6" fill="none" stroke="#9B5DE5" stroke-width="7" stroke-linecap="round"/>
      <circle cx="26" cy="72" r="9" fill="none" stroke="#E8417A" stroke-width="5"/>
      <rect x="30" y="36" width="244" height="76" rx="14" fill="#E8417A" stroke="#24132F" stroke-width="3"/>
      ${keys}
    </svg>`;
  }
  return `<svg viewBox="0 0 300 160" xmlns="http://www.w3.org/2000/svg">
    <circle cx="58" cy="82" r="24" fill="none" stroke="#FFA51F" stroke-width="9"/>
    <rect x="76" y="66" width="26" height="30" rx="6" fill="#FFA51F" stroke="#24132F" stroke-width="3"/>
    <rect x="92" y="44" width="180" height="84" rx="42" fill="#FFA51F" stroke="#24132F" stroke-width="3"/>
    <rect x="104" y="40" width="156" height="66" rx="33" fill="#FFC35E" stroke="#24132F" stroke-width="3"/>
    <text x="182" y="86" text-anchor="middle" font-family="Lalezar, sans-serif" font-size="40" fill="#24132F" stroke="#fff" stroke-width="6" paint-order="stroke" stroke-linejoin="round">فهد</text>
  </svg>`;
}
