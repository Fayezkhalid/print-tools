/* أيقونات بأسلوب 3D (صلصال لامع) — للتصميم الجديد فقط */
(function () {
  'use strict';
  const svg = (inner, vb = '0 0 96 96') =>
    `<svg viewBox="${vb}" width="64" height="64" aria-hidden="true" class="i3d">${inner}</svg>`;
  const shadowDef = p => `<filter id="${p}sh" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>`;
  const ground = (p, cx = 48, cy = 86, rx = 30) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="5" fill="#6b4426" opacity=".22" filter="url(#${p}sh)"/>`;
  const silver = (id, a = '#ffffff', b = '#a7afbd', c = '#eef1f6') =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  const grad = (id, top, bottom) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
  const FONT = `font-family="IBM Plex Sans Arabic,Segoe UI,Tahoma,sans-serif"`;

  // لوحة ميدالية سميكة مع اسم بارز
  function plate(p, x, y, w, h, top, bottom, side, text, fs) {
    return `
      <rect x="${x}" y="${y + 6}" width="${w}" height="${h}" rx="${h / 2.6}" fill="${side}"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2.6}" fill="url(#${p})"/>
      <rect x="${x + 4}" y="${y + 3}" width="${w - 8}" height="${h * .36}" rx="${h * .18}" fill="#fff" opacity=".28"/>
      <circle cx="${x + h * .32}" cy="${y + h / 2}" r="${h * .12}" fill="${side}"/>
      <circle cx="${x + h * .32}" cy="${y + h / 2 + 1}" r="${h * .07}" fill="#fff" opacity=".35"/>
      ${text ? `<text x="${x + w * .6}" y="${y + h * .7 + 2}" text-anchor="middle" font-size="${fs}" font-weight="800" ${FONT} fill="${side}">${text}</text>
      <text x="${x + w * .6}" y="${y + h * .7}" text-anchor="middle" font-size="${fs}" font-weight="800" ${FONT} fill="#fff">${text}</text>` : ''}
      <defs>${grad(p, top, bottom)}</defs>`;
  }
  // حلقة معدنية (torus)
  const ring = (p, cx, cy, r, sw) => `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#7d8696" stroke-width="${sw + 2}"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="url(#${p})" stroke-width="${sw}"/>
    <path d="M${cx - r * .7} ${cy - r * .7} A${r} ${r} 0 0 1 ${cx + r * .5} ${cy - r * .87}" fill="none" stroke="#fff" stroke-width="${sw * .35}" stroke-linecap="round" opacity=".9"/>
    <defs>${silver(p)}</defs>`;

  const I = {};

  I.name = svg(`<defs>${shadowDef('nm')}</defs>${ground('nm', 54, 82, 34)}
    ${ring('nmr', 27, 50, 13, 6)}
    ${plate('nmp', 26, 30, 64, 36, '#ffb88f', '#ff7a40', '#c9542a', 'خالد', 18)}`);

  I.name10 = svg(`<defs>${shadowDef('nt')}</defs>${ground('nt', 52, 86, 36)}
    <g transform="rotate(-12 60 30)">${plate('ntp1', 30, 10, 58, 30, '#d9cbfb', '#a98ff0', '#7c62c9', '', 0)}</g>
    <g transform="rotate(-5 60 44)">${plate('ntp2', 26, 26, 60, 31, '#b6efd9', '#5cc7a2', '#33957a', '', 0)}</g>
    ${ring('ntr', 22, 61, 11, 5)}
    ${plate('ntp3', 22, 44, 64, 34, '#ffb88f', '#ff7a40', '#c9542a', 'خالد', 17)}
    <g transform="translate(78 14)"><circle r="11" fill="#2b2722"/><text y="4.5" text-anchor="middle" font-size="12" font-weight="800" ${FONT} fill="#fff" style="direction:ltr;unicode-bidi:bidi-override">×10</text></g>`);

  I.clicker = svg(`<defs>${shadowDef('ck')}${grad('ckb', '#9cc2ff', '#4f83e3')}${grad('ckk', '#ffffff', '#ece3d3')}</defs>${ground('ck', 46, 86, 32)}
    ${ring('ckr', 82, 66, 8, 4)}
    <rect x="12" y="50" width="64" height="30" rx="11" fill="#3767c2"/>
    <rect x="12" y="44" width="64" height="30" rx="11" fill="url(#ckb)"/>
    <rect x="17" y="47" width="54" height="9" rx="4.5" fill="#fff" opacity=".3"/>
    <rect x="28" y="30" width="32" height="26" rx="8" fill="#cbbfab"/>
    <rect x="28" y="22" width="32" height="28" rx="8" fill="#e2d8c7"/>
    <rect x="31" y="20" width="26" height="22" rx="6" fill="url(#ckk)"/>
    <ellipse cx="44" cy="30" rx="8" ry="4" fill="#fff"/>`);

  I.figure = svg(`<defs>${shadowDef('fg')}
      <radialGradient id="fgb" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#b8f0a8"/><stop offset=".55" stop-color="#6cc768"/><stop offset="1" stop-color="#3d9a48"/></radialGradient>
      ${grad('fgs', '#c9cfdb', '#8d96a8')}</defs>${ground('fg', 48, 88, 32)}
    <ellipse cx="48" cy="80" rx="32" ry="8" fill="#6f788a"/>
    <ellipse cx="48" cy="77" rx="32" ry="8" fill="url(#fgs)"/>
    <path d="M22 66 Q8 62 10 50 Q18 60 28 58 Z" fill="url(#fgb)"/>
    <path d="M30 40 l4 -9 l5 8 Z M39 35 l5 -9 l4 9 Z M48 34 l6 -8 l3 9 Z" fill="#ff9a5a"/>
    <ellipse cx="44" cy="56" rx="22" ry="18" fill="url(#fgb)"/>
    <rect x="30" y="64" width="9" height="13" rx="4.5" fill="#4fae55"/>
    <rect x="48" y="64" width="9" height="13" rx="4.5" fill="#4fae55"/>
    <circle cx="64" cy="34" r="15" fill="url(#fgb)"/>
    <ellipse cx="60" cy="27" rx="6" ry="3.5" fill="#fff" opacity=".45"/>
    <circle cx="68" cy="31" r="4.6" fill="#fff"/><circle cx="69.3" cy="31.6" r="2.5" fill="#2b2722"/><circle cx="70" cy="30.6" r=".9" fill="#fff"/>
    <circle cx="72" cy="40" r="3" fill="#ff9fb4" opacity=".75"/>
    <path d="M70 44 q4 2 7 -1" stroke="#2f7a38" stroke-width="1.8" fill="none" stroke-linecap="round"/>`);

  I.blank = svg(`<defs>${shadowDef('bl')}
      <radialGradient id="blf" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffc6a6"/><stop offset=".6" stop-color="#ff8a4f"/><stop offset="1" stop-color="#d9602c"/></radialGradient>
      ${grad('blr', '#5b6272', '#2c313c')}</defs>${ground('bl', 48, 88, 30)}
    <circle cx="48" cy="48" r="34" fill="url(#blr)"/>
    <circle cx="48" cy="48" r="28" fill="url(#blf)"/>
    <g opacity=".22" fill="none" stroke="#7a2e0e" stroke-width="1"><circle cx="48" cy="48" r="24"/><circle cx="48" cy="48" r="20"/><circle cx="48" cy="48" r="16"/></g>
    <circle cx="48" cy="48" r="12" fill="#3c4250"/><circle cx="48" cy="48" r="9" fill="#e9ecf2"/><circle cx="48" cy="48" r="4" fill="#3c4250"/>
    <path d="M24 30 A30 30 0 0 1 52 19" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".55"/>
    <path d="M80 54 Q92 62 84 74 Q78 82 88 88" stroke="#ff8a4f" stroke-width="4" fill="none" stroke-linecap="round"/>`);

  // ---- الإضافات ----
  I.ring = svg(`<defs>${shadowDef('rg')}</defs>${ground('rg', 48, 86, 26)}${ring('rgs', 48, 46, 26, 9)}
    <path d="M64 25 A26 26 0 0 1 74 42" fill="none" stroke="#7d8696" stroke-width="11"/>
    <path d="M64 25 A26 26 0 0 1 74 42" fill="none" stroke="#e7eaf0" stroke-width="7"/>`);

  I.chain = svg(`<defs>${shadowDef('ch')}${silver('chg')}</defs>${ground('ch', 48, 86, 32)}
    <g fill="none" stroke-linecap="round">
      <rect x="6" y="34" width="34" height="22" rx="11" stroke="#7d8696" stroke-width="9" transform="rotate(-25 23 45)"/>
      <rect x="6" y="34" width="34" height="22" rx="11" stroke="url(#chg)" stroke-width="6" transform="rotate(-25 23 45)"/>
      <rect x="56" y="34" width="34" height="22" rx="11" stroke="#7d8696" stroke-width="9" transform="rotate(-25 73 45)"/>
      <rect x="56" y="34" width="34" height="22" rx="11" stroke="url(#chg)" stroke-width="6" transform="rotate(-25 73 45)"/>
      <rect x="35" y="38" width="26" height="9" rx="4.5" stroke="#7d8696" stroke-width="8" transform="rotate(-25 48 42.5)"/>
      <rect x="35" y="38" width="26" height="9" rx="4.5" stroke="url(#chg)" stroke-width="5" transform="rotate(-25 48 42.5)"/>
    </g>`);

  I.mx = svg(`<defs>${shadowDef('mx')}</defs>${ground('mx', 48, 86, 30)}
    <path d="M18 40 L48 55 L48 78 L18 63 Z" fill="#3c4250"/>
    <path d="M48 55 L78 40 L78 63 L48 78 Z" fill="#2a2f3a"/>
    <path d="M48 25 L78 40 L48 55 L18 40 Z" fill="#6b7384"/>
    <path d="M48 29 L70 40 L48 51 L26 40 Z" fill="#8a93a5" opacity=".6"/>
    <path d="M40 37 L48 41 L48 47 L40 43 Z" fill="#b8361b"/>
    <path d="M48 41 L56 37 L56 43 L48 47 Z" fill="#9a2a12"/>
    <path d="M48 27 L56 31 L56 37 L48 41 L40 37 L40 31 Z" fill="#9a2a12" opacity="0"/>
    <path d="M48 27 L56 31 L48 35 L40 31 Z" transform="translate(0 6)" fill="#ff6a3d"/>
    <path d="M44.5 37.2 L51.5 33.8 M44.5 33.8 L51.5 37.2" transform="translate(0 0)" stroke="#a72a10" stroke-width="2" stroke-linecap="round"/>
    <path d="M26 41 L48 52" stroke="#fff" stroke-width="1.5" opacity=".25"/>`);

  function disc(cx, cy, rx, ry, h, id) {
    return `<path d="M${cx - rx} ${cy} v${h} a${rx} ${ry} 0 0 0 ${rx * 2} 0 v-${h} Z" fill="#7f8899"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>
      <ellipse cx="${cx - rx * .25}" cy="${cy - ry * .3}" rx="${rx * .45}" ry="${ry * .35}" fill="#fff" opacity=".7"/>`;
  }
  I.magnet = svg(`<defs>${shadowDef('mg')}${silver('mgg', '#ffffff', '#b9c0cc', '#f2f4f8')}</defs>${ground('mg', 48, 86, 32)}
    ${disc(36, 62, 20, 8, 9, 'mgg')}${disc(36, 52, 20, 8, 9, 'mgg')}${disc(64, 40, 16, 6.5, 8, 'mgg')}`);

  I.bag = svg(`<defs>${shadowDef('bg')}<linearGradient id="bgg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eaf6ff" stop-opacity=".95"/><stop offset="1" stop-color="#b9dcf3" stop-opacity=".9"/></linearGradient></defs>${ground('bg', 48, 88, 28)}
    <rect x="20" y="12" width="56" height="72" rx="7" fill="url(#bgg)" stroke="#8cc0e0" stroke-width="2"/>
    <rect x="20" y="22" width="56" height="5" fill="#ff6a5a"/><rect x="20" y="27" width="56" height="3" fill="#5a8cff"/>
    <g transform="rotate(-8 48 56)"><rect x="30" y="46" width="38" height="20" rx="7" fill="#d9602c"/><rect x="30" y="43" width="38" height="20" rx="7" fill="#ff8a4f"/><circle cx="37" cy="53" r="2.6" fill="#c9542a"/></g>
    <path d="M28 76 L44 34" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>
    <path d="M36 80 L46 54" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".45"/>`);

  I.sticker = svg(`<defs>${shadowDef('st')}<radialGradient id="stg" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffe8a6"/><stop offset=".6" stop-color="#ffc83d"/><stop offset="1" stop-color="#e9a100"/></radialGradient></defs>${ground('st', 48, 86, 28)}
    <path d="M48 12 A34 34 0 1 0 82 46 L64 46 A16 16 0 0 1 48 30 Z" fill="url(#stg)"/>
    <path d="M48 12 L48 30 A16 16 0 0 0 64 46 L82 46 Z" fill="#fff8e1"/>
    <path d="M48 30 A16 16 0 0 0 64 46 L82 46 Q66 52 56 42 Q48 36 48 30 Z" fill="#b78400" opacity=".25"/>
    <path d="M40 40 l3.6 7.4 8 1.2 -5.8 5.6 1.4 8 -7.2 -3.8 -7.2 3.8 1.4 -8 -5.8 -5.6 8 -1.2 Z" fill="#fff" opacity=".95"/>
    <path d="M22 34 A30 30 0 0 1 36 18" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".6"/>`);

  I.card = svg(`<defs>${shadowDef('cd')}${grad('cdg', '#fffaf3', '#efe3d2')}<radialGradient id="cdh" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffb3c4"/><stop offset="1" stop-color="#e2456b"/></radialGradient></defs>${ground('cd', 48, 84, 34)}
    <rect x="12" y="28" width="72" height="50" rx="7" fill="#d8c7ae"/>
    <rect x="12" y="24" width="72" height="50" rx="7" fill="url(#cdg)"/>
    <path d="M14 27 L48 54 L82 27" fill="none" stroke="#d8c7ae" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M48 66 s-13 -8 -13 -17 a7 7 0 0 1 13 -3 a7 7 0 0 1 13 3 c0 9 -13 17 -13 17 z" fill="url(#cdh)"/>
    <ellipse cx="43" cy="47" rx="3.5" ry="2.3" fill="#fff" opacity=".6"/>`);

  window.ICONS3D = I;
})();
