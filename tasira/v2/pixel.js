/* أيقونات بيكسل آرت — ترسم على شبكة صغيرة وتطلع SVG حاد الحواف */
(function () {
  'use strict';
  const OUT = '#3a2c26';

  function grid(w, h) {
    const g = Array.from({ length: h }, () => Array(w).fill(null));
    const api = {
      w, h, g,
      px(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; return api; },
      rect(x, y, rw, rh, c) { for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) api.px(i, j, c); return api; },
      // دائرة/حلقة: لون حسب الموقع (shade) عشان الإضاءة من فوق يسار
      shape(test, c) {
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (test(x + .5, y + .5)) api.px(x, y, typeof c === 'function' ? c(x, y) : c);
        return api;
      },
      disc(cx, cy, r, c) { return api.shape((x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r, c); },
      ell(cx, cy, rx, ry, c) { return api.shape((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, c); },
      ring(cx, cy, r1, r2, c) { return api.shape((x, y) => { const d = (x - cx) ** 2 + (y - cy) ** 2; return d <= r2 * r2 && d >= r1 * r1; }, c); },
      eRing(cx, cy, rx, ry, t, c) {
        return api.shape((x, y) => { const o = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2, i = ((x - cx) / (rx - t)) ** 2 + ((y - cy) / (ry - t)) ** 2; return o <= 1 && i >= 1; }, c);
      },
      bitmap(x, y, rows, c) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') api.px(x + i, y + j, c); })); return api; },
      outline(c = OUT) {
        const add = [];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!g[y][x]) {
          if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const r = g[y + dy]; return r && r[x + dx] && r[x + dx] !== c; })) add.push([x, y]);
        }
        add.forEach(([x, y]) => g[y][x] = c);
        return api;
      },
      svg(scale = 2) {
        let out = '';
        for (let y = 0; y < h; y++) {
          let x = 0;
          while (x < w) {
            const c = g[y][x];
            if (!c) { x++; continue; }
            let n = 1; while (x + n < w && g[y][x + n] === c) n++;
            out += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${c}"/>`;
            x += n;
          }
        }
        return `<svg viewBox="0 0 ${w} ${h}" width="${w * scale}" height="${h * scale}" shape-rendering="crispEdges" class="i3d ipx" aria-hidden="true">${out}</svg>`;
      }
    };
    return api;
  }
  // تظليل: فاتح فوق يسار، غامق تحت يمين
  const shade = (cx, cy, light, mid, dark) => (x, y) => { const s = (x - cx) + (y - cy); return s < -2 ? light : s > 2 ? dark : mid; };

  // «خالد» بالبيكسل (13×5)
  // «خالد» موصولة: خـا + لـد (15×7، من اليمين لليسار)
  const KHALID = [
    '.....#.........',
    '.....#..#...#..',
    '.....#..#......',
    '.#...#..#..####',
    '..#..#..#..#...',
    '...#.#..#.#....',
    '######..###....'
  ];

  function nameplate(G, x, y, w, h, light, mid, dark, text) {
    G.rect(x, y, w, h, mid).rect(x, y, w, 1, light).rect(x, y + 1, 1, h - 2, light)
     .rect(x, y + h - 1, w, 1, dark).rect(x + w - 1, y + 1, 1, h - 1, dark);
    G.rect(x + 1, y + h, w - 1, 1, dark); // سماكة
    G.px(x + 2, y + Math.floor(h / 2), OUT).px(x + 2, y + Math.floor(h / 2) - 1, OUT); // الثقب
    if (text) G.bitmap(x + w - 17, y + Math.floor((h - 7) / 2), KHALID, '#ffffff');
    return G;
  }
  const silverShade = (cx, cy) => shade(cx, cy, '#f4f6fa', '#c3c9d4', '#8a93a3');

  const I = {};

  // ميدالية اسم
  {
    const G = grid(24, 16);
    G.ring(4.5, 8, 2.2, 3.8, silverShade(4.5, 8));
    nameplate(G, 5, 3, 19, 10, '#ffc4a0', '#ff8a4c', '#d4612f', true);
    G.outline();
    I.name = G.svg(4);
  }
  // 10 ميداليات
  {
    const G = grid(24, 18);
    G.rect(8, 1, 15, 7, '#b893e8').rect(8, 1, 15, 1, '#ddcdfb').rect(9, 8, 14, 1, '#7c62c9');
    G.rect(6, 4, 16, 7, '#5cc7a2').rect(6, 4, 16, 1, '#b6efd9').rect(7, 11, 15, 1, '#33957a');
    G.ring(3.5, 11, 2, 3.5, silverShade(3.5, 11));
    nameplate(G, 4, 6, 19, 10, '#ffc4a0', '#ff8a4c', '#d4612f', true);
    G.outline();
    I.name10 = G.svg(4);
  }
  // كليكر
  {
    const G = grid(18, 16);
    G.ring(15, 11, 1.3, 2.6, silverShade(15, 11));
    G.rect(1, 8, 13, 6, '#5b8ff0').rect(1, 8, 13, 1, '#9cc2ff').rect(1, 13, 13, 1, '#3767c2').rect(2, 14, 12, 1, '#3767c2');
    G.rect(4, 2, 7, 7, '#f3ead8').rect(4, 2, 7, 1, '#fffaf0').rect(4, 2, 1, 6, '#fffaf0').rect(4, 8, 7, 1, '#d6c8b0').rect(10, 3, 1, 6, '#d6c8b0');
    G.rect(6, 4, 3, 2, '#fffaf0');
    G.outline();
    I.clicker = G.svg(4);
  }
  // مجسم صغير (ديناصور)
  {
    const G = grid(18, 18);
    G.ell(9, 15.5, 7.5, 2, '#9aa3b4').rect(2, 15, 15, 1, '#c3c9d4');
    G.rect(2, 9, 3, 2, '#6cc768').px(1, 8, '#6cc768');                         // الذيل
    G.ell(8, 10.5, 5, 3.6, shade(8, 10.5, '#9be59a', '#6cc768', '#3d9a48'));    // الجسم
    G.rect(5, 13, 2, 2, '#3d9a48').rect(9, 13, 2, 2, '#3d9a48');                 // الرجول
    G.rect(11, 5, 3, 4, '#6cc768');                                              // الرقبة
    G.ell(14, 4.5, 3.2, 2.6, shade(14, 4.5, '#9be59a', '#6cc768', '#3d9a48'));  // الراس
    G.px(15, 3, '#ffffff').px(16, 3, OUT).px(16, 5, '#ff9fb4');                  // عين وخد
    G.px(6, 6, '#ff9a5a').px(8, 6, '#ff9a5a').px(10, 6, '#ff9a5a').px(4, 7, '#ff9a5a');  // الأشواك
    G.outline();
    I.figure = G.svg(4);
  }
  // فاضي = بكرة فلامنت
  {
    const G = grid(18, 18);
    G.disc(8.5, 8.5, 7.6, '#4a5060');
    G.disc(8.5, 8.5, 6, shade(8.5, 8.5, '#ffb98f', '#ff8a4c', '#d4612f'));
    G.ring(8.5, 8.5, 3.6, 4.4, '#e0703a');
    G.disc(8.5, 8.5, 2.6, '#c3c9d4').disc(8.5, 8.5, 1.2, '#4a5060');
    G.px(4, 4, '#ffe0cc').px(5, 3, '#ffe0cc');
    G.px(16, 10, '#ff8a4c').px(17, 11, '#ff8a4c').px(17, 12, '#ff8a4c').px(16, 13, '#ff8a4c').px(16, 14, '#ff8a4c').px(17, 15, '#ff8a4c');
    G.outline();
    I.blank = G.svg(4);
  }
  // حلقة ميدالية
  {
    const G = grid(16, 16);
    G.ring(8, 8, 3.8, 6.6, silverShade(8, 8));
    G.rect(10, 2, 2, 2, '#f4f6fa');
    G.outline();
    I.ring = G.svg(2);
  }
  // سلسلة
  {
    const G = grid(19, 12);
    G.eRing(4.5, 6, 4.3, 3.6, 1.3, silverShade(4.5, 6));
    G.eRing(14.5, 6, 4.3, 3.6, 1.3, silverShade(14.5, 6));
    G.rect(8, 5, 4, 2, '#c3c9d4').rect(8, 5, 4, 1, '#f4f6fa');
    G.outline();
    I.chain = G.svg(2);
  }
  // سويتش MX
  {
    const G = grid(16, 16);
    G.rect(2, 10, 12, 4, '#2c313c').rect(2, 10, 12, 1, '#4a5060');
    G.rect(3, 6, 10, 4, '#6b7384').rect(3, 6, 10, 1, '#9aa3b4');
    G.rect(6, 2, 4, 4, '#e2453b').rect(6, 2, 4, 1, '#ff8a7a').rect(9, 3, 1, 3, '#a72a10');
    G.px(7, 3, '#a72a10').px(8, 3, '#a72a10');
    G.outline();
    I.mx = G.svg(2);
  }
  // مغناطيس
  {
    const G = grid(18, 16);
    const coin = (x, y) => {
      G.rect(x + 1, y, 8, 1, '#f4f6fa').rect(x, y + 1, 10, 1, '#e6e9ef').px(x + 2, y + 1, '#ffffff').px(x + 3, y + 1, '#ffffff')
       .rect(x, y + 2, 10, 1, '#c3c9d4').rect(x, y + 3, 10, 1, '#8a93a3').rect(x + 1, y + 4, 8, 1, '#6f788a');
    };
    coin(1, 10); coin(1, 7); coin(7, 3);
    G.outline();
    I.magnet = G.svg(2);
  }
  // كيس تغليف
  {
    const G = grid(14, 18);
    G.rect(1, 1, 12, 16, '#dff1fb').rect(1, 3, 12, 1, '#ff6a5a').rect(1, 4, 12, 1, '#5a8cff');
    G.rect(3, 9, 8, 4, '#ff8a4c').rect(3, 9, 8, 1, '#ffc4a0').px(4, 11, '#d4612f');
    G.px(3, 15, '#ffffff').px(4, 14, '#ffffff').px(5, 13, '#ffffff').px(3, 7, '#ffffff').px(4, 6, '#ffffff');
    G.outline('#6a9cc0');
    I.bag = G.svg(2);
  }
  // ملصق
  {
    const G = grid(16, 16);
    G.disc(8, 8, 7.4, shade(8, 8, '#ffe8a6', '#ffc83d', '#e09a00'));
    G.shape((x, y) => x - y > 8.5, null);
    G.shape((x, y) => x - y > 5.5 && x - y <= 8.5 && x > 8 && y < 7, '#fff8e1');
    G.shape((x, y) => x - y > 4.5 && x - y <= 5.5 && x > 7 && y < 8, '#d99a1f');
    G.bitmap(5, 5, ['..#..', '.###.', '#####', '.###.', '.#.#.'], '#ffffff');
    G.outline();
    I.sticker = G.svg(2);
  }
  // كرت شكر
  {
    const G = grid(18, 14);
    G.rect(1, 2, 16, 10, '#fff6ea').rect(1, 11, 16, 1, '#d8c7ae');
    G.bitmap(1, 2, ['#..............#', '.#............#.', '..#..........#..', '...#........#...', '....##....##....', '......####......'], '#d8c7ae');
    G.bitmap(6, 5, ['##.##', '#####', '#####', '.###.', '..#..'], '#ec5f86');
    G.px(6, 5, '#ffb3c4');
    G.outline();
    I.card = G.svg(2);
  }

  window.ICONS = I;
})();
