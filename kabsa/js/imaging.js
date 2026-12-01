// Image processing: background removal, colour quantisation, cleanup, contour tracing.

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('تعذر قراءة الصورة'));
    img.src = src;
  });
}

export async function fileToImage(file) {
  const url = URL.createObjectURL(file);
  const img = await loadImage(url);
  if (!img.naturalWidth) { img.width = 800; img.height = 800; }
  return img;
}

export function imgSize(img) {
  return { w: img.naturalWidth || img.width || 800, h: img.naturalHeight || img.height || 800 };
}

// ---------- colour helpers ----------
export const hexToRgb = (h) => { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
export const rgbToHex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
export const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function srgbToLin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
const LIN = new Float32Array(256).map((_, i) => srgbToLin(i));
function labF(t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }
export function rgbToLab(r, g, b) {
  const R = LIN[r], G = LIN[g], B = LIN[b];
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = (R * 0.2126 + G * 0.7152 + B * 0.0722);
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const fx = labF(x), fy = labF(y), fz = labF(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

// ---------- background removal (flood fill from the border) ----------
export function backgroundMask(data, W, H, tol) {
  const bg = new Uint8Array(W * H);
  const tol2 = tol * tol;
  // dominant border colour among opaque border pixels
  const border = [];
  for (let x = 0; x < W; x++) { border.push(x, (H - 1) * W + x); }
  for (let y = 0; y < H; y++) { border.push(y * W, y * W + W - 1); }
  const buckets = new Map();
  let opaqueBorder = 0;
  for (const p of border) {
    const a = data[p * 4 + 3];
    if (a < 128) continue;
    opaqueBorder++;
    const key = (data[p * 4] >> 4) << 8 | (data[p * 4 + 1] >> 4) << 4 | (data[p * 4 + 2] >> 4);
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  let ref = null;
  if (opaqueBorder > border.length * 0.15) {
    let best = -1, bestKey = 0;
    for (const [k, v] of buckets) if (v > best) { best = v; bestKey = k; }
    // average colour of that bucket
    let sr = 0, sg = 0, sb = 0, n = 0;
    for (const p of border) {
      const i = p * 4;
      if (data[i + 3] < 128) continue;
      const key = (data[i] >> 4) << 8 | (data[i + 1] >> 4) << 4 | (data[i + 2] >> 4);
      if (key === bestKey) { sr += data[i]; sg += data[i + 1]; sb += data[i + 2]; n++; }
    }
    ref = [sr / n, sg / n, sb / n];
  }
  const isBg = (p) => {
    const i = p * 4;
    if (data[i + 3] < 128) return true;
    if (!ref) return false;
    const dr = data[i] - ref[0], dg = data[i + 1] - ref[1], db = data[i + 2] - ref[2];
    return dr * dr + dg * dg + db * db <= tol2;
  };
  const stack = [];
  for (const p of border) if (!bg[p] && isBg(p)) { bg[p] = 1; stack.push(p); }
  while (stack.length) {
    const p = stack.pop();
    const x = p % W, y = (p / W) | 0;
    if (x > 0) { const q = p - 1; if (!bg[q] && isBg(q)) { bg[q] = 1; stack.push(q); } }
    if (x < W - 1) { const q = p + 1; if (!bg[q] && isBg(q)) { bg[q] = 1; stack.push(q); } }
    if (y > 0) { const q = p - W; if (!bg[q] && isBg(q)) { bg[q] = 1; stack.push(q); } }
    if (y < H - 1) { const q = p + W; if (!bg[q] && isBg(q)) { bg[q] = 1; stack.push(q); } }
  }
  // any remaining fully transparent pixel is background too
  for (let p = 0; p < W * H; p++) if (data[p * 4 + 3] < 128) bg[p] = 1;
  return bg;
}

// ---------- shape masks ----------
export function shapeMask(W, H, shape) {
  const m = new Uint8Array(W * H).fill(1);
  if (shape === 'circle' || shape === 'rounded') {
    const cx = W / 2, cy = H / 2, s = Math.min(W, H);
    const r = shape === 'circle' ? s / 2 : s * 0.2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const px = x + 0.5, py = y + 0.5;
      let inside;
      if (shape === 'circle') inside = (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
      else {
        const dx = Math.max(Math.abs(px - cx) - (W / 2 - r), 0), dy = Math.max(Math.abs(py - cy) - (H / 2 - r), 0);
        inside = dx * dx + dy * dy <= r * r;
      }
      m[y * W + x] = inside ? 1 : 0;
    }
  }
  return m;
}

// ---------- k-means in Lab ----------
function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function kmeans(points, n, K, iters = 14) {
  // points: Float32Array n*3 (Lab)
  const rnd = seeded(12345);
  const C = new Float32Array(K * 3);
  // k-means++
  let first = Math.floor(rnd() * n);
  C.set(points.subarray(first * 3, first * 3 + 3), 0);
  const d2 = new Float32Array(n).fill(Infinity);
  for (let k = 1; k < K; k++) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const a = points[i * 3] - C[(k - 1) * 3], b = points[i * 3 + 1] - C[(k - 1) * 3 + 1], c = points[i * 3 + 2] - C[(k - 1) * 3 + 2];
      const d = a * a + b * b + c * c;
      if (d < d2[i]) d2[i] = d;
      sum += d2[i];
    }
    let r = rnd() * sum, pick = 0;
    for (let i = 0; i < n; i++) { r -= d2[i]; if (r <= 0) { pick = i; break; } }
    C.set(points.subarray(pick * 3, pick * 3 + 3), k * 3);
  }
  const assign = new Int32Array(n);
  for (let it = 0; it < iters; it++) {
    const S = new Float64Array(K * 3), N = new Int32Array(K);
    for (let i = 0; i < n; i++) {
      let best = 0, bd = Infinity;
      for (let k = 0; k < K; k++) {
        const a = points[i * 3] - C[k * 3], b = points[i * 3 + 1] - C[k * 3 + 1], c = points[i * 3 + 2] - C[k * 3 + 2];
        const d = a * a + b * b + c * c;
        if (d < bd) { bd = d; best = k; }
      }
      assign[i] = best; N[best]++;
      S[best * 3] += points[i * 3]; S[best * 3 + 1] += points[i * 3 + 1]; S[best * 3 + 2] += points[i * 3 + 2];
    }
    for (let k = 0; k < K; k++) if (N[k]) { C[k * 3] = S[k * 3] / N[k]; C[k * 3 + 1] = S[k * 3 + 1] / N[k]; C[k * 3 + 2] = S[k * 3 + 2] / N[k]; }
  }
  return C;
}

function nearest(C, K, l, a, b) {
  let best = 0, bd = Infinity;
  for (let k = 0; k < K; k++) {
    const x = l - C[k * 3], y = a - C[k * 3 + 1], z = b - C[k * 3 + 2];
    const d = x * x + y * y + z * z;
    if (d < bd) { bd = d; best = k; }
  }
  return [best, bd];
}

function samplePoints(data, fg, W, H, max = 16000) {
  const idx = [];
  for (let p = 0; p < W * H; p++) if (fg[p]) idx.push(p);
  const step = Math.max(1, Math.floor(idx.length / max));
  const n = Math.ceil(idx.length / step);
  const pts = new Float32Array(n * 3);
  let j = 0;
  for (let i = 0; i < idx.length && j < n; i += step, j++) {
    const q = idx[i] * 4;
    const lab = rgbToLab(data[q], data[q + 1], data[q + 2]);
    pts[j * 3] = lab[0]; pts[j * 3 + 1] = lab[1]; pts[j * 3 + 2] = lab[2];
  }
  return { pts, n: j };
}

export function autoK(data, fg, W, H) {
  const { pts, n } = samplePoints(data, fg, W, H, 8000);
  if (n < 10) return 2;
  for (let K = 2; K <= 8; K++) {
    const C = kmeans(pts, n, K, 10);
    let far = 0;
    for (let i = 0; i < n; i++) { const [, d] = nearest(C, K, pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]); if (d > 14 * 14) far++; }
    if (far / n < 0.035) return K;
  }
  return 8;
}

export function quantize(data, fg, W, H, K) {
  const { pts, n } = samplePoints(data, fg, W, H);
  K = Math.max(1, Math.min(K, n));
  const C = kmeans(pts, n, K);
  const labels = new Int16Array(W * H).fill(-1);
  for (let p = 0; p < W * H; p++) {
    if (!fg[p]) continue;
    const q = p * 4;
    const lab = rgbToLab(data[q], data[q + 1], data[q + 2]);
    labels[p] = nearest(C, K, lab[0], lab[1], lab[2])[0];
  }
  cleanupLabels(labels, W, H, K);
  // compact + compute mean rgb
  const sum = new Float64Array(K * 3), cnt = new Int32Array(K);
  for (let p = 0; p < W * H; p++) {
    const l = labels[p]; if (l < 0) continue;
    cnt[l]++; sum[l * 3] += data[p * 4]; sum[l * 3 + 1] += data[p * 4 + 1]; sum[l * 3 + 2] += data[p * 4 + 2];
  }
  const remap = new Int16Array(K).fill(-1);
  const clusters = [];
  const order = [...Array(K).keys()].filter(k => cnt[k] > 0).sort((a, b) => cnt[b] - cnt[a]);
  for (const k of order) { remap[k] = clusters.length; clusters.push({ rgb: [sum[k * 3] / cnt[k], sum[k * 3 + 1] / cnt[k], sum[k * 3 + 2] / cnt[k]], count: cnt[k] }); }
  for (let p = 0; p < W * H; p++) if (labels[p] >= 0) labels[p] = remap[labels[p]];
  return { labels, clusters };
}

// mode filter + remove tiny islands
function cleanupLabels(labels, W, H, K) {
  const tmp = new Int16Array(labels);
  const votes = new Int32Array(K);
  for (let pass = 0; pass < 2; pass++) {
    tmp.set(labels);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const p = y * W + x; const l = tmp[p]; if (l < 0) continue;
      votes.fill(0);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = tmp[p + dy * W + dx]; if (q >= 0) votes[q]++; }
      let best = l, bv = votes[l];
      for (let k = 0; k < K; k++) if (votes[k] > bv) { bv = votes[k]; best = k; }
      if (bv >= 5) labels[p] = best;
    }
  }
  const minPx = Math.max(6, Math.round(W * H * 0.00035));
  for (let pass = 0; pass < 3; pass++) {
    const { comp, sizes, count } = components(labels, W, H);
    const small = new Uint8Array(count);
    let any = false;
    for (let c = 0; c < count; c++) if (sizes[c] < minPx) { small[c] = 1; any = true; }
    if (!any) break;
    // majority neighbour label for each small component
    const nb = new Map();
    for (let p = 0; p < W * H; p++) {
      const c = comp[p]; if (c < 0 || !small[c]) continue;
      const x = p % W, y = (p / W) | 0;
      const ns = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1];
      for (const q of ns) {
        if (q < 0 || comp[q] === c || labels[q] < 0) continue;
        let m = nb.get(c); if (!m) nb.set(c, m = new Map());
        m.set(labels[q], (m.get(labels[q]) || 0) + 1);
      }
    }
    const target = new Int16Array(count).fill(-2);
    for (const [c, m] of nb) { let best = -2, bv = -1; for (const [l, v] of m) if (v > bv) { bv = v; best = l; } target[c] = best; }
    for (let p = 0; p < W * H; p++) { const c = comp[p]; if (c >= 0 && small[c] && target[c] !== -2) labels[p] = target[c]; }
  }
}

export function components(labels, W, H) {
  const comp = new Int32Array(W * H).fill(-1);
  const sizes = [], compLabel = [];
  let count = 0;
  const stack = [];
  for (let s = 0; s < W * H; s++) {
    if (labels[s] < 0 || comp[s] >= 0) continue;
    const l = labels[s]; let size = 0;
    comp[s] = count; stack.push(s);
    while (stack.length) {
      const p = stack.pop(); size++;
      const x = p % W, y = (p / W) | 0;
      if (x > 0 && comp[p - 1] < 0 && labels[p - 1] === l) { comp[p - 1] = count; stack.push(p - 1); }
      if (x < W - 1 && comp[p + 1] < 0 && labels[p + 1] === l) { comp[p + 1] = count; stack.push(p + 1); }
      if (y > 0 && comp[p - W] < 0 && labels[p - W] === l) { comp[p - W] = count; stack.push(p - W); }
      if (y < H - 1 && comp[p + W] < 0 && labels[p + W] === l) { comp[p + W] = count; stack.push(p + W); }
    }
    sizes.push(size); compLabel.push(l); count++;
  }
  return { comp, sizes, compLabel, count };
}

// ---------- field utils ----------
export function blurField(f, W, H) {
  const k = [1, 4, 6, 4, 1];
  const t = new Float32Array(W * H), o = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0, ws = 0;
    for (let i = -2; i <= 2; i++) { const xx = x + i; if (xx < 0 || xx >= W) continue; s += f[y * W + xx] * k[i + 2]; ws += k[i + 2]; }
    t[y * W + x] = s / 16 * (16 / 16);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0;
    for (let i = -2; i <= 2; i++) { const yy = y + i; if (yy < 0 || yy >= H) continue; s += t[yy * W + x] * k[i + 2]; }
    o[y * W + x] = s / 16;
  }
  return o;
}

// ---------- marching squares ----------
// Returns closed loops in pixel coordinates (x right, y down, pixel centres at +0.5).
export function traceContours(field, W, H, thr = 0.5) {
  const PW = W + 2, PH = H + 2;
  const f = new Float32Array(PW * PH);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) f[(y + 1) * PW + x + 1] = field[y * W + x];
  const pts = new Map();
  const next = new Map();
  const hKey = (i, j) => (j * PW + i) * 2;
  const vKey = (i, j) => (j * PW + i) * 2 + 1;
  const point = (key, ax, ay, bx, by, va, vb) => {
    if (pts.has(key)) return;
    const t = (thr - va) / (vb - va);
    pts.set(key, [ax + (bx - ax) * t, ay + (by - ay) * t]);
  };
  const cr = [[0, false], [0, false], [0, false], [0, false]];
  for (let j = 0; j < PH - 1; j++) {
    for (let i = 0; i < PW - 1; i++) {
      const v0 = f[j * PW + i], v1 = f[j * PW + i + 1], v2 = f[(j + 1) * PW + i + 1], v3 = f[(j + 1) * PW + i];
      const b0 = v0 > thr, b1 = v1 > thr, b2 = v2 > thr, b3 = v3 > thr;
      if (b0 === b1 && b1 === b2 && b2 === b3) continue;
      let n = 0;
      if (b0 !== b1) { const k = hKey(i, j); point(k, i, j, i + 1, j, v0, v1); cr[n][0] = k; cr[n][1] = b0; n++; }
      if (b1 !== b2) { const k = vKey(i + 1, j); point(k, i + 1, j, i + 1, j + 1, v1, v2); cr[n][0] = k; cr[n][1] = b1; n++; }
      if (b2 !== b3) { const k = hKey(i, j + 1); point(k, i, j + 1, i + 1, j + 1, v3, v2); cr[n][0] = k; cr[n][1] = b2; n++; }
      if (b3 !== b0) { const k = vKey(i, j); point(k, i, j, i, j + 1, v0, v3); cr[n][0] = k; cr[n][1] = b3; n++; }
      if (n === 2) {
        if (cr[0][1]) next.set(cr[0][0], cr[1][0]); else next.set(cr[1][0], cr[0][0]);
      } else if (n === 4) {
        const center = (v0 + v1 + v2 + v3) / 4 > thr;
        for (let a = 0; a < 4; a++) if (cr[a][1]) next.set(cr[a][0], cr[center ? (a + 1) % 4 : (a + 3) % 4][0]);
      }
    }
  }
  const loops = [];
  const seen = new Set();
  for (const k0 of next.keys()) {
    if (seen.has(k0)) continue;
    const loop = [];
    let k = k0;
    while (k !== undefined && !seen.has(k)) {
      seen.add(k);
      const p = pts.get(k);
      loop.push([p[0] - 1 + 0.5, p[1] - 1 + 0.5]);
      k = next.get(k);
    }
    if (loop.length >= 3) loops.push(loop);
  }
  return loops;
}

function polyArea(p) { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return a / 2; }

function rdp(points, eps) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a], [bx, by] = points[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1e-9;
    let md = -1, mi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * points[i][0] - dx * points[i][1] + bx * ay - by * ax) / len;
      if (d > md) { md = d; mi = i; }
    }
    if (md > eps) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return points.filter((_, i) => keep[i]);
}

export function simplifyLoop(loop, eps) {
  if (loop.length < 8) return loop;
  // split at the point farthest from the first one to keep closed loops stable
  let far = 0, fd = -1;
  for (let i = 1; i < loop.length; i++) { const d = (loop[i][0] - loop[0][0]) ** 2 + (loop[i][1] - loop[0][1]) ** 2; if (d > fd) { fd = d; far = i; } }
  const a = rdp(loop.slice(0, far + 1), eps);
  const b = rdp(loop.slice(far).concat([loop[0]]), eps);
  return a.slice(0, -1).concat(b.slice(0, -1));
}

// field -> polygons in "unit" coords centred on the field, y up. scale = units per pixel
export function fieldToPolys(field, W, H, { scale = 1, eps = 0.35, minArea = 2, cx = W / 2, cy = H / 2 } = {}) {
  const loops = traceContours(field, W, H, 0.5);
  const out = [];
  for (const l of loops) {
    if (Math.abs(polyArea(l)) < minArea) continue;
    const s = simplifyLoop(l, eps);
    if (s.length < 3) continue;
    out.push(s.map(([x, y]) => [(x - cx) * scale, (cy - y) * scale]));
  }
  return out;
}

export function maskToPolys(mask, W, H, opts) {
  const f = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) f[i] = mask[i] ? 1 : 0;
  return fieldToPolys(blurField(f, W, H), W, H, opts);
}

export function polysBounds(polys) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of polys) for (const [x, y] of p) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

// ---------- text ----------
const ARABIC = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;
export async function textField(text, family, weight, sizeMM, pxPerMM = 10, opts = {}) {
  const { lineH = 1.22, align = 'center', spacing = 0 } = opts;
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 3);
  if (!lines.length) return null;
  const sizePx = Math.max(20, Math.round(sizeMM * pxPerMM));
  const font = `${weight} ${sizePx}px "${family}"`;
  try { await document.fonts.load(font, text); } catch { /* ignore */ }
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const setFont = () => {
    ctx.font = font;
    // letter spacing breaks Arabic joining, so only apply it to lines without Arabic
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  };
  const setLine = (l) => {
    if ('letterSpacing' in ctx) ctx.letterSpacing = spacing && !ARABIC.test(l) ? `${spacing * sizePx}px` : '0px';
  };
  setFont();
  const lh = sizePx * lineH;
  let maxW = 0, asc = 0, desc = 0;
  const widths = [];
  for (const l of lines) {
    ctx.direction = ARABIC.test(l) ? 'rtl' : 'ltr';
    setLine(l);
    const m = ctx.measureText(l);
    widths.push(m.width);
    maxW = Math.max(maxW, (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width), m.width);
    asc = Math.max(asc, m.actualBoundingBoxAscent || sizePx * 0.8);
    desc = Math.max(desc, m.actualBoundingBoxDescent || sizePx * 0.25);
  }
  const pad = Math.ceil(sizePx * 0.3) + 6;
  const W = Math.ceil(maxW + pad * 2);
  const H = Math.ceil(asc + desc + lh * (lines.length - 1) + pad * 2);
  c.width = W; c.height = H;
  setFont();
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const maxLine = Math.max(...widths);
  lines.forEach((l, i) => {
    ctx.direction = ARABIC.test(l) ? 'rtl' : 'ltr';
    setLine(l);
    const off = (maxLine - widths[i]) / 2;
    const x = W / 2 + (align === 'right' ? off : align === 'left' ? -off : 0);
    ctx.fillText(l, x, pad + asc + i * lh);
  });
  const d = ctx.getImageData(0, 0, W, H).data;
  const f = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) f[i] = d[i * 4 + 3] / 255;
  return { field: f, W, H, pxPerMM, baseline: pad + asc };
}
