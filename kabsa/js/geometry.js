// Builds the printable solids with manifold-3d (robust CSG, watertight output).
// Units: millimetres. Z up. Bottom of every piece at z = 0.
// Products: clicker (cap + cup base), key strip (one keycap per letter), name tag (flat layered keychain).

let WASM = null;
export async function initManifold() {
  if (WASM) return WASM;
  const mod = (await import('https://cdn.jsdelivr.net/npm/manifold-3d@3.5.5/manifold.js')).default;
  // a hosted copy ships its own manifold.wasm (KABSA_WASM_URL); locally it comes from the CDN
  WASM = await mod(window.KABSA_WASM_URL ? { locateFile: () => window.KABSA_WASM_URL } : undefined);
  WASM.setup();
  return WASM;
}

// MX-compatible switch dimensions
export const MX = {
  plateHole: 14.0,
  plateT: 1.5,
  lowerCav: 15.4,      // room under the plate for clips + body
  lowerH: 9.0,         // body + pins below plate (~8.3)
  floorT: 1.6,
  stemTop: 11.6,       // stem top above plate top
  crossL: 4.1,
  crossW: 1.35,
  crossDepth: 3.8,
  bossD: 5.6,
  recess: 16.6,        // clearance for the housing top when pressed
  recessDepth: 3.0,
  minCap: 19.0,
  pitch: 19.05,        // keyboard key spacing
};

const ADV = { clear: 0.5, wall: 2.2, stemTol: 0, inlay: 0.8, protrude: 3 };

// ---------------------------------------------------------------- toolkit
function kit() {
  const { CrossSection: CS } = WASM;
  const trash = [];
  const T = (o) => { trash.push(o); return o; };
  const K = {
    T, CS,
    free() { for (const o of trash) { try { o.delete(); } catch { /* freed */ } } },
    csFrom: (polys) => T(new CS(polys, 'EvenOdd')),
    rrect(w, h, r, cx = 0, cy = 0) {
      r = Math.max(0, Math.min(r, w / 2 - 0.01, h / 2 - 0.01));
      let s = T(CS.square([Math.max(0.02, w - 2 * r), Math.max(0.02, h - 2 * r)], true));
      if (r > 0.01) s = T(s.offset(r, 'Round', 2, 64));
      return cx || cy ? T(s.translate([cx, cy])) : s;
    },
    circle(r, cx = 0, cy = 0) { const c = T(CS.circle(r, 96)); return cx || cy ? T(c.translate([cx, cy])) : c; },
    ext: (cs, z0, z1) => T(T(cs.extrude(z1 - z0)).translate([0, 0, z0])),
    area: (cs) => (cs ? cs.area() : 0),
    off: (cs, d, seg = 48) => T(cs.offset(d, 'Round', 2, seg)),
    // thicken letters but keep their corners sharp (pixel and block fonts stay crisp)
    grow: (cs, d) => T(cs.offset(d, 'Miter', 2.5, 32)),
    // outline that follows the shape: round normally, square for pixel fonts
    ring: (cs, d, square) => T(cs.offset(d, square ? 'Miter' : 'Round', square ? 10 : 2, 48)),
    add: (a, b) => (a ? T(a.add(b)) : b),
    // upright cylinder / cone from z0 to z1 (radius r0 at the bottom, r1 at the top)
    cyl: (z0, z1, r0, r1, cx = 0, cy = 0) => T(T(WASM.Manifold.cylinder(z1 - z0, r0, r1, 64, false)).translate([cx, cy, z0])),
    fillHoles(cs) {
      let acc = null;
      for (const p of cs.toPolygons()) { const one = T(new CS([p], 'EvenOdd')); acc = acc ? T(acc.add(one)) : one; }
      return acc || cs;
    },
    islands: (cs) => cs.toPolygons().length,
    bounds(cs) { const b = cs.bounds(); return { x0: b.min[0], y0: b.min[1], x1: b.max[0], y1: b.max[1], w: b.max[0] - b.min[0], h: b.max[1] - b.min[1], cx: (b.max[0] + b.min[0]) / 2, cy: (b.max[1] + b.min[1]) / 2 }; },
  };
  return K;
}

// Split overlapping colour layers into clean, non-overlapping regions inside `face`.
function partition(K, face, layers) {
  layers = layers.map(l => ({ ...l, cs: K.T(l.cs.intersect(face)) })).filter(l => K.area(l.cs) > 0.02);
  layers.sort((a, b) => (a.kind === 'border') - (b.kind === 'border') || K.area(a.cs) - K.area(b.cs));
  let covered = null;
  const regions = [];
  for (const l of layers) {
    let r = K.T(K.off(l.cs, 0.05, 24).intersect(face));
    if (covered) r = K.T(r.subtract(covered));
    r = K.off(K.off(r, -0.07, 24), 0.07, 24);
    r = K.T(r.intersect(face));
    if (K.area(r) < 0.03) continue;
    regions.push({ slot: l.slot, cs: r });
    covered = K.add(covered, r);
  }
  return { regions, covered };
}

// Keycap solid: body with the MX cross socket, a face filler and coloured face regions.
// `top` (optional): { shape, z, round, face } gives the visible top of a key its own outline
// (circle, hexagon...) above height z, with a rounded top edge like a keyboard keycap.
// Below z the cap keeps `cap`, which always clears the switch housing.
function capSolid(K, cap, adv, capSlot, regions, covered, reliefs, addPart, key = 0, top = null) {
  const tol = adv.stemTol;
  const cross = K.T(K.rrect(MX.crossL + tol, MX.crossW + tol, 0).add(K.rrect(MX.crossW + tol, MX.crossL + tol, 0)));
  const bodyTop = MX.crossDepth + 1.4;
  const capTop = bodyTop + adv.inlay;
  const c = K.bounds(cap);
  const recess = K.T(K.rrect(MX.recess, MX.recess, 1, c.cx, c.cy).subtract(K.circle(MX.bossD / 2, c.cx, c.cy)));
  const crossCut = K.ext(K.T(cross.translate([c.cx, c.cy])), -0.01, MX.crossDepth);
  let body;
  if (top) {
    // square skirt (may take another colour so it reads as part of the housing) + shaped top
    let skirt = K.ext(cap, 0, top.z);
    skirt = K.T(K.T(skirt.subtract(K.ext(recess, -0.01, MX.recessDepth))).subtract(crossCut));
    addPart('cap', top.skirtSlot ?? capSlot, skirt, key);
    const R = top.round;
    const taper = top.taper || 0; // keyboard keycaps: sides lean inward toward the top
    // straight (or leaning) sides, then a quarter-round top edge: smooth loft through the outlines
    const shape = taper > 0 ? K.off(top.shape, -taper, 48) : top.shape;
    const layers = [{ cs: top.shape, z: top.z }, { cs: shape, z: bodyTop - R }];
    const steps = 6;
    for (let i = 1; i <= steps; i++) {
      const t = (i / steps) * (Math.PI / 2);
      layers.push({ cs: K.off(shape, -R * (1 - Math.cos(t)), 48), z: bodyTop - R + R * Math.sin(t) });
    }
    body = loft(K, layers);
    body = K.T(K.T(body.subtract(K.ext(recess, -0.01, MX.recessDepth))).subtract(crossCut));
  } else {
    body = K.ext(cap, 0, bodyTop);
    body = K.T(body.subtract(K.ext(recess, -0.01, MX.recessDepth)));
    body = K.T(body.subtract(crossCut));
  }
  addPart('cap', capSlot, body, key);
  const faceArea = top ? top.face : cap;
  const filler = covered ? K.T(faceArea.subtract(covered)) : faceArea;
  if (K.area(filler) > 0.02) addPart('cap', capSlot, K.ext(filler, bodyTop, capTop), key);
  let maxRelief = 0;
  for (const r of regions) {
    const relief = Math.max(0, reliefs?.[r.slot] || 0);
    maxRelief = Math.max(maxRelief, relief);
    addPart('cap', r.slot, K.ext(r.cs, bodyTop, capTop + relief), key);
  }
  return { capTop, maxRelief };
}

// Hanging tab (ring / two holes / strap slot) on one side of `outer`.
function attachTab(K, outer, att, opts = {}) {
  if (!att || !att.type || att.type === 'none' || att.type === 'loop') return null;
  const ang = { top: 0, right: -90, bottom: 180, left: 90 }[att.side || 'top'] || 0;
  const rotOuter = ang ? K.T(outer.rotate(-ang)) : outer;
  const ob = K.bounds(rotOuter);
  const A = ob.y1;
  const cx = opts.alongCenter ?? 0;
  const holeR = (att.hole || 5.6) / 2;
  let tab, holes;
  if (att.type === 'ring') {
    const R = holeR + 2.6;
    const cy = A + holeR + 0.9;
    tab = K.T(K.rrect(Math.min(R * 2, 12), cy - ob.cy, 2, cx, (cy + ob.cy) / 2).add(K.circle(R, cx, cy)));
    holes = K.circle(holeR, cx, cy);
  } else if (att.type === 'two') {
    tab = K.T(K.rrect(27, 10.5, 5, cx, A + 3.6).add(K.rrect(20, A + 3.6 - ob.cy, 2, cx, (A + 3.6 + ob.cy) / 2)));
    holes = K.T(K.circle(1.9, cx - 8.2, A + 4.2).add(K.circle(1.9, cx + 8.2, A + 4.2)));
  } else {
    tab = K.T(K.rrect(25, 12, 4, cx, A + 4.6).add(K.rrect(18, A + 4.6 - ob.cy, 2, cx, (A + 4.6 + ob.cy) / 2)));
    holes = K.rrect(15.5, 3.8, 1.9, cx, A + 5.6);
  }
  if (ang) { tab = K.T(tab.rotate(ang)); holes = K.T(holes.rotate(ang)); }
  return { tab, holes };
}

// ---------------------------------------------------------------- ribs + flexi chain
function unionAll(K, list) {
  if (list.length > 1 && WASM.Manifold.union) { try { return K.T(WASM.Manifold.union(list)); } catch { /* fall back */ } }
  let acc = null;
  for (const m of list) acc = K.add(acc, m);
  return acc;
}

// Stacked round "tube" ribs round a wall: every rib is a half circle (radius R) seen from the side.
// `core` is the outline at the bottom of the grooves; the rib tips stand R further out.
// Smooth solid through outlines at given heights: [{ cs, z }] from bottom to top.
// Convex outlines are joined with straight sloping walls (hull of each neighbouring pair), so the
// sides come out smooth instead of stepped; a concave outline falls back to stacked slabs.
const isConvex = (K, cs) => K.area(K.T(cs.hull())) - K.area(cs) < 0.02 * Math.max(1, K.area(cs) / 100);
function loft(K, layers) {
  const e = 0.004;
  const convex = layers.every(l => isConvex(K, l.cs));
  const pieces = [];
  for (let i = 0; i < layers.length - 1; i++) {
    const a = layers[i], b = layers[i + 1];
    if (b.z - a.z < 1e-4) continue;
    if (convex) pieces.push(K.T(K.T(K.ext(a.cs, a.z, a.z + e).add(K.ext(b.cs, b.z - e, b.z))).hull()));
    else pieces.push(K.ext(K.area(a.cs) < K.area(b.cs) ? a.cs : b.cs, a.z, b.z + 0.001));
  }
  return unionAll(K, pieces);
}

function ribbed(K, core, z0, z1, R, ribs) {
  const n = ribs || Math.max(1, Math.round((z1 - z0) / (2 * R)));
  R = (z1 - z0) / (2 * n);
  const S = 10; // facets per rib: a smooth half circle seen from the side
  const ring = [];
  for (let j = 0; j <= S; j++) { const t = (j / S) * Math.PI; ring.push({ dz: R * (1 - Math.cos(t)), d: R * Math.sin(t) }); }
  const cache = new Map();
  const at = (d) => { const k = d.toFixed(4); if (!cache.has(k)) cache.set(k, d < 1e-3 ? core : K.off(core, d, 48)); return cache.get(k); };
  const layers = [];
  for (let i = 0; i < n; i++) for (let j = i ? 1 : 0; j <= S; j++) layers.push({ cs: at(ring[j].d), z: z0 + i * 2 * R + ring[j].dz });
  return loft(K, layers);
}

// Outside wall of a base: plain, or with the round ribs of the flexi file (tips on `outer`).
const RIB_R = 0.825;
function wallSolid(K, outer, z0, z1, texture) {
  if (texture === 'rings' && z1 - z0 >= 3) return ribbed(K, K.off(outer, -RIB_R, 48), z0, z1, RIB_R);
  return K.ext(outer, z0, z1);
}

// Flexi chain module, measured from the user's "Flexi Name Clicker Base" file:
// 23 x 23 x 16.5 mm, 10 round ribs, 25 mm pitch. One side has a wedge-shaped loop (hook),
// the other a pocket with a curved bar; the next module's hook wraps round that bar, printed in place.
export const FLEX = {
  size: 23, r: 5.55, H: 16.5, pitch: 25, ribs: 10,
  floor: 1.0, hole: 14, notch: 15, notchZ0: 6.6, plateZ0: 8.1, plateTop: 9.5, pocket: 20, pocketR: 4.0,
};
const FLEX_CACHE = {};
// solid from a polygon drawn in the (y, z) plane, stretched along x from x0 to x1
function yzPrism(K, cs, x0, x1) { return K.T(K.T(K.T(cs.extrude(x1 - x0)).rotate([90, 0, 90])).translate([x0, 0, 0])); }
const HOOK_SIDE = [[9.5, 3.15], [12.75, 3.15], [15.35, 4.5], [17.2, 4.5], [17.2, 7.0], [15.35, 7.0], [12.75, 8.45], [9.5, 8.45]];
function hookOuter(K, dy = 0) {
  return K.T(K.T(K.circle(4.0, 0, 12.8 + dy).add(K.rrect(10.4, 1.0, 0, 0, 10.9 + dy))).hull());
}
// The hook as in the file: a rounded tube bent into a V with a round tip (seen from above),
// tall where it leaves the wall and thinner toward the tip (seen from the side). Built as a chain of
// ellipsoids joined by hulls, so every edge is round. It wraps the neighbour's bar, and on the
// last module it is the loop the key ring goes through.
function hookTube(K) {
  const rT = 0.85;                          // half thickness of the tube (seen from above)
  const C = [0, 13.05], RA = 2.9;           // centre line: arc round the tip
  const root = [4.35, 10.6];                // where each arm leaves the wall (inside the ribs)
  // tangent point from the root to the arc
  const dx = root[0] - C[0], dy = root[1] - C[1], dist = Math.hypot(dx, dy);
  const a0 = Math.atan2(dy, dx) + Math.acos(RA / dist);
  const pts = [];
  const tx = C[0] + RA * Math.cos(a0), ty = C[1] + RA * Math.sin(a0);
  const N1 = 6;
  for (let i = 0; i <= N1; i++) pts.push([root[0] + (tx - root[0]) * i / N1, root[1] + (ty - root[1]) * i / N1]);
  const N2 = 16;
  for (let i = 1; i <= N2; i++) { const a = a0 + ((Math.PI - 2 * a0) * i) / N2; pts.push([C[0] + RA * Math.cos(a), C[1] + RA * Math.sin(a)]); }
  for (let i = N1 - 1; i >= 0; i--) pts.push([-pts[i][0], pts[i][1]]);
  // height: 5.3 mm where it leaves the wall, 2.5 mm at the tip (file: z 3.15-8.45 -> 4.5-7.0)
  const half = (y) => { const t = Math.min(1, Math.max(0, (y - 12.0) / (15.2 - 12.0))); return 2.65 + (1.25 - 2.65) * t; };
  const mid = (y) => { const t = Math.min(1, Math.max(0, (y - 12.0) / (15.2 - 12.0))); return 5.8 + (5.75 - 5.8) * t; };
  const blob = ([x, y]) => K.T(K.T(K.T(WASM.Manifold.sphere(1, 24)).scale([rT, rT, half(y)])).translate([x, y, mid(y)]));
  const blobs = pts.map(blob);
  const segs = [];
  for (let i = 0; i < blobs.length - 1; i++) segs.push(K.T(K.T(blobs[i].add(blobs[i + 1])).hull()));
  // solid root pads so both arms grow out of the wall
  for (const sx of [-1, 1]) segs.push(K.T(K.T(K.ext(K.circle(rT + 0.3, sx * root[0], root[1] - 0.5), 3.15, 8.45)).add(blobs[sx < 0 ? blobs.length - 1 : 0])).hull());
  return unionAll(K, segs);
}

function flexiModule(K, { hook = true, pocket = true, H = FLEX.H, ribs = true } = {}) {
  const F = FLEX;
  // ribs like the file (10 on 16.5 mm; taller/shorter bases keep the same rib size), or a plain wall
  let m = ribs
    ? ribbed(K, K.rrect(F.size - 2 * RIB_R, F.size - 2 * RIB_R, F.r - RIB_R), 0, H, RIB_R, Math.max(4, Math.round(H / (2 * RIB_R))))
    : K.ext(K.rrect(F.size, F.size, F.r), 0, H);
  if (hook) {
    m = K.T(m.add(hookTube(K)));
  }
  if (pocket) {
    // room for the neighbour's hook (it sits 25 mm further along -y), swung a little each way + 0.5 mm
    let sweep = null;
    for (const a of [-12, -6, 0, 6, 12]) {
      // hook of the neighbour, turned by `a` degrees round the bar (which sits at y = -12)
      const h = K.T(hookOuter(K).translate([0, 12 - F.pitch]));
      sweep = K.add(sweep, K.T(K.T(h.rotate(a)).translate([0, -12])));
    }
    const pocket2 = K.off(K.T(sweep.hull()), 0.5, 48);
    const sideCS = K.off(K.csFrom([HOOK_SIDE.map(([y, z]) => [y - F.pitch, z])]), 0.5, 32);
    m = K.T(m.subtract(K.T(K.ext(pocket2, 2.4, 9.2).intersect(yzPrism(K, sideCS, -8, 8)))));
    // curved bar in front of the pocket (D-shaped, round side toward the module)
    const d = K.T(K.T(K.rrect(3.0, 0.85, 0, 0, -12.425).add(K.circle(1.5, 0, -12.05))).hull());
    const bow = [];
    for (let i = 0; i < 72; i++) { const t = (i / 72) * Math.PI * 2; bow.push([-2.5 + 10.6 * Math.cos(t), 6.2 + 10.6 * Math.sin(t)]); }
    m = K.T(m.add(K.T(K.ext(d, 0, H).intersect(yzPrism(K, K.csFrom([bow]), -2, 2)))));
  }
  // switch seat: 14 mm hole, clip notches under a 1.4 mm plate, 20 mm pocket for the keycap
  const notch = K.T(K.rrect(F.notch, 5, 0).add(K.rrect(5, F.notch, 0)));
  m = K.T(m.subtract(K.ext(K.rrect(F.hole, F.hole, 0.3), F.floor, F.plateZ0 + 0.001)));
  m = K.T(m.subtract(K.ext(notch, F.notchZ0, F.plateZ0 + 0.001)));
  m = K.T(m.subtract(K.ext(K.rrect(F.hole, F.hole, 0.3), F.plateZ0 - 0.01, F.plateTop + 0.01)));
  m = K.T(m.subtract(K.ext(K.rrect(F.pocket, F.pocket, F.pocketR), F.plateTop, H + 0.01)));
  return K.T(m.rotate([0, 0, -90])); // chain runs along +x (hook points to +x)
}

// The flexi file's V loop as a key-ring hanger on any base wall (attach type "loop").
// It is built pointing +y with its root on a wall at y = 11.5, then moved/turned onto `outer`.
function attachLoop(K, outer, att, opts = {}) {
  if (!att || att.type !== 'loop') return null;
  const ang = { top: 0, right: -90, bottom: 180, left: 90 }[att.side || 'top'] || 0;
  const ob = K.bounds(ang ? K.T(outer.rotate(-ang)) : outer);
  const cx = opts.alongCenter ?? 0;
  let m = hookTube(K);
  // longer root pads so it holds on curved walls too (the cavities are cut afterwards)
  for (const sx of [-1, 1]) m = K.T(m.add(K.ext(K.circle(1.15, sx * 4.35, 8.8), 3.15, 8.45)));
  // flat name tags: squash the loop (file height 3.15-8.45) to the tag's thickness
  if (opts.h) m = K.T(K.T(m.translate([0, 0, -3.15])).scale([1, 1, opts.h / 5.3]));
  m = K.T(m.translate([cx, ob.y1 - 11.5, opts.z0 ?? 0]));
  // bridge back to the middle so it holds on curved or dented outlines too
  if (opts.bridgeH) m = K.T(m.add(K.ext(K.rrect(10.4, ob.y1 - 0.5 - ob.cy, 2, cx, (ob.y1 - 0.5 + ob.cy) / 2), 0, opts.bridgeH)));
  return ang ? K.T(m.rotate([0, 0, ang])) : m;
}

function engraveBottom(K, outer, polys) {
  if (!polys || !polys.length) return null;
  let t = K.T(K.csFrom(polys).mirror([1, 0]));
  const inner = K.off(outer, -1.2, 32);
  const tb = K.bounds(t), ib = K.bounds(inner);
  const k = Math.min(1, (ib.w * 0.78) / tb.w, (ib.h * 0.45) / tb.h);
  t = K.T(K.T(t.translate([-tb.cx, -tb.cy])).scale([k, k]));
  t = K.T(t.translate([ib.cx, ib.cy]));
  t = K.T(t.intersect(inner));
  return K.area(t) > 0.05 ? K.ext(t, -0.01, 0.6) : null;
}

// Collect manifolds per (piece, key, slot) and turn them into plain meshes.
function collector(K) {
  const parts = new Map();
  const addPart = (piece, slot, mf, key = 0) => {
    const k = `${piece}:${key}:${slot}`;
    parts.set(k, parts.has(k) ? K.T(parts.get(k).add(mf)) : mf);
  };
  const out = () => {
    const res = [];
    let volume = 0;
    for (const [k, mf] of parts) {
      const [piece, key, slot] = k.split(':');
      const mesh = mf.getMesh();
      const np = mesh.numProp;
      let vert = mesh.vertProperties;
      if (np !== 3) { const v = new Float32Array((vert.length / np) * 3); for (let i = 0, j = 0; i < vert.length; i += np, j += 3) { v[j] = vert[i]; v[j + 1] = vert[i + 1]; v[j + 2] = vert[i + 2]; } vert = v; }
      const vol = mf.volume();
      volume += vol;
      res.push({ piece, key: +key, slot: +slot, vert: new Float32Array(vert), tri: new Uint32Array(mesh.triVerts), volume: vol });
    }
    return { parts: res, volume };
  };
  const bbox = (piece) => {
    let b = null;
    for (const [k, mf] of parts) {
      if (!k.startsWith(piece + ':')) continue;
      const bb = mf.boundingBox();
      if (!b) b = { min: [...bb.min], max: [...bb.max] };
      else for (let i = 0; i < 3; i++) { b.min[i] = Math.min(b.min[i], bb.min[i]); b.max[i] = Math.max(b.max[i], bb.max[i]); }
    }
    return b;
  };
  return { addPart, out, bbox };
}

function artLayers(K, spec) {
  const layers = [];
  for (const a of spec.art || []) {
    if (!a.polys || !a.polys.length) continue;
    let cs = K.csFrom(a.polys);
    if (a.grow) cs = K.grow(cs, a.grow);
    if (K.area(cs) > 0.02) layers.push({ slot: a.slot, cs, kind: a.kind || 'art' });
  }
  if (spec.textBorder && spec.textBorder.width > 0 && layers.length) {
    const text = layers[0].cs;
    layers.push({ slot: spec.textBorder.slot, cs: K.T(K.ring(text, spec.textBorder.width, spec.pixel).subtract(text)), kind: 'border' });
  }
  return layers;
}

// plate layout: put cap(s) next to the base so both fit side by side
function plateSideBySide(baseBB, capBB, gap = 8) {
  const bw = baseBB.max[0] - baseBB.min[0], cw = capBB.max[0] - capBB.min[0];
  const total = bw + gap + cw;
  return {
    base: [total / 2 - bw / 2 - (baseBB.max[0] + baseBB.min[0]) / 2, 0],
    cap: [-total / 2 + cw / 2 - (capBB.max[0] + capBB.min[0]) / 2, 0],
  };
}

// ================================================================ clicker
export function buildClicker(spec) {
  const K = kit();
  const adv = { ...ADV, ...spec.adv };
  try {
    const layers = artLayers(K, spec);
    let basis = null;
    for (const l of layers) basis = K.add(basis, l.cs);
    if (spec.basisPolys && spec.basisPolys.length) basis = K.csFrom(spec.basisPolys);

    // cap outline
    const m = spec.cap.margin ?? 1.5;
    let cap;
    const type = spec.cap.type;
    if (type === 'square' || type === 'rounded' || type === 'circle') {
      const s = spec.cap.size + 2 * m;
      cap = type === 'circle' ? K.circle(s / 2) : K.rrect(s, s, type === 'rounded' ? s * 0.2 : 1.6);
    } else {
      if (!basis) basis = K.rrect(20, 20, 3);
      const b = K.bounds(basis);
      if (type === 'pill') cap = K.rrect(b.w + 2 * m + b.h * 0.25, b.h + 2 * m, (b.h + 2 * m) / 2, b.cx, b.cy);
      else if (type === 'rect') cap = K.rrect(b.w + 2 * m, b.h + 2 * m, Math.min(4, (b.h + 2 * m) / 4), b.cx, b.cy);
      else if (type === 'ellipse') cap = K.circle((Math.max(b.w, b.h) * 1.05 + 2 * m) / 2, b.cx, b.cy);
      else {
        let c = K.fillHoles(K.ring(basis, Math.max(0.2, m), spec.pixel));
        if (spec.cap.bridge) c = K.T(c.add(K.rrect(Math.max(4, b.w * 0.92), Math.max(3, b.h * 0.42), 1.5, b.cx, b.cy)));
        if (K.islands(c) > 1) c = K.T(c.hull());
        cap = spec.pixel ? c : K.off(K.off(c, -0.3), 0.3);
      }
    }
    cap = K.T(cap.add(K.rrect(MX.minCap, MX.minCap, 3)));
    if (K.islands(cap) > 1) cap = K.T(cap.hull());
    cap = K.T(cap.simplify(0.005));

    const { regions, covered } = partition(K, cap, layers);
    const C = collector(K);
    const { capTop, maxRelief } = capSolid(K, cap, adv, spec.capSlot, regions, covered, spec.reliefs, C.addPart);

    // base
    const plateZ0 = MX.floorT + MX.lowerH;
    const plateTop = plateZ0 + MX.plateT;
    const capZ = plateTop + MX.stemTop - MX.crossDepth;
    const protrude = Math.max(1.2, Math.min(capTop - 0.6, adv.protrude));
    const wallTop = capZ + capTop - protrude;
    const outer = K.off(cap, adv.clear + adv.wall, 64);
    const cup = K.off(cap, adv.clear, 64);
    let base = wallSolid(K, outer, 0, wallTop, spec.texture);
    const attachH = 3.6;
    const att = attachTab(K, outer, spec.attach);
    if (att) base = K.T(base.add(K.ext(att.tab, 0, attachH)));
    const loop = attachLoop(K, outer, spec.attach);
    if (loop) base = K.T(base.add(loop));
    base = K.T(base.subtract(K.ext(K.rrect(MX.lowerCav, MX.lowerCav, 0.6), MX.floorT, plateZ0 + 0.001)));
    base = K.T(base.subtract(K.ext(K.rrect(MX.plateHole, MX.plateHole, 0.3), plateZ0 - 0.01, plateTop + 0.01)));
    base = K.T(base.subtract(K.ext(cup, plateTop, wallTop + 0.01)));
    if (att) base = K.T(base.subtract(K.ext(att.holes, -0.01, attachH + 0.01)));
    const eng = engraveBottom(K, outer, spec.baseText);
    if (eng) base = K.T(base.subtract(eng));
    C.addPart('base', spec.baseSlot, base);

    const { parts, volume } = C.out();
    const baseBB = C.bbox('base'), capBB = C.bbox('cap');
    return {
      kind: 'clicker', parts, volume, capZ, wallTop, bounds: baseBB,
      size: { w: baseBB.max[0] - baseBB.min[0], d: baseBB.max[1] - baseBB.min[1], h: capZ + capTop + maxRelief },
      capSize: { w: capBB.max[0] - capBB.min[0], d: capBB.max[1] - capBB.min[1] },
      plate: plateSideBySide(baseBB, capBB),
    };
  } finally { K.free(); }
}

// ================================================================ key strip
// Visible top shape of each key (fits in the s x s key) + how much the letter shrinks / moves to fit.
const polyCS = (K, pts) => K.csFrom([pts]);
const roundCorners = (K, cs, rad) => K.off(K.off(cs, -rad, 48), rad, 48);
export const KEY_SHAPES = {
  classic: { k: 1, dy: 0, make: (K, s, x) => K.rrect(s, s, 2.6, x, 0) },
  soft: { k: 0.95, dy: 0, make: (K, s, x) => K.rrect(s, s, s * 0.32, x, 0) },
  circle: { k: 0.86, dy: 0, make: (K, s, x) => K.circle(s / 2, x, 0) },
  hexagon: {
    k: 0.84, dy: 0,
    make: (K, s, x) => {
      const R = s / 2, pts = [];
      for (let a = 0; a < 6; a++) { const t = (a * Math.PI) / 3; pts.push([x + R * Math.cos(t), R * Math.sin(t)]); }
      return roundCorners(K, polyCS(K, pts), 1.4);
    },
  },
  triangle: {
    k: 0.6, dy: -0.1,
    make: (K, s, x) => roundCorners(K, polyCS(K, [[x, s * 0.5], [x - s * 0.5, -s * 0.42], [x + s * 0.5, -s * 0.42]]), 2.4),
  },
  // like a real keyboard keycap (A-Z set): square, sides leaning in, flat top
  // the keycap of the user's "A-Z" file (built by azCap below)
  keyboard: { k: 1, dy: 0, az: true, make: (K, s, x) => K.rrect(s, s, 2.6, x, 0) },
  octagon: {
    k: 0.88, dy: 0,
    make: (K, s, x) => {
      const R = s / 2 / Math.cos(Math.PI / 8), pts = [];
      for (let a = 0; a < 8; a++) { const t = Math.PI / 8 + (a * Math.PI) / 4; pts.push([x + R * Math.cos(t), R * Math.sin(t)]); }
      return roundCorners(K, polyCS(K, pts), 1.2);
    },
  },
  heart: {
    k: 0.62, dy: 0.02,
    make: (K, s, x) => {
      const pts = [];
      for (let i = 0; i < 96; i++) {
        const t = (i / 96) * Math.PI * 2;
        pts.push([16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]);
      }
      const k = s / 33; // the curve is ~33 units wide
      return roundCorners(K, polyCS(K, pts.map(([px, py]) => [x + px * k, py * k + s * 0.04])), 0.8);
    },
  },
  flower: {
    k: 0.7, dy: 0,
    make: (K, s, x) => {
      let f = K.circle(s * 0.3, x, 0);
      for (let i = 0; i < 8; i++) {
        const t = (i * Math.PI) / 4;
        f = K.T(f.add(K.circle(s * 0.2, x + Math.cos(t) * s * 0.29, Math.sin(t) * s * 0.29)));
      }
      return f;
    },
  },
};
// Keycap measured from the user's "A-Z Inter" file: 19.2 mm square, 5.5 mm tall,
// 1 mm straight skirt, sides leaning in 1.25 mm, 45° chamfer round the flat top,
// 14.8 mm hollow (4 mm) with a 5.7 mm boss and the MX cross, letters inlaid in the top.
export const AZ = { W: 19.2, H: 5.5, skirt: 1.05, taperTop: 5.05, taper: 1.25, chamfer: 0.75, cornerR: 3.6, cav: 14.8, cavH: 4.0, boss: 5.7, crossDepth: 4.0 };
function azOutline(K, W, cx, d) {
  const f = W / AZ.W;
  return K.rrect(W - 2 * d * f, W - 2 * d * f, Math.max(0.6, (AZ.cornerR - d * 0.5) * f), cx, 0);
}
function azCap(K, W, cx, adv, capSlot, regions, covered, reliefs, addPart, key) {
  const A = AZ;
  // smooth sides: straight skirt, one even slope, then the chamfer round the top (one convex hull)
  const base = azOutline(K, W, cx, 0);
  let body = K.T(K.T(unionAll(K, [
    K.ext(base, 0, A.skirt),
    K.ext(azOutline(K, W, cx, A.taper), A.taperTop - 0.004, A.taperTop),
    K.ext(azOutline(K, W, cx, A.taper + A.chamfer), A.H - 0.004, A.H),
  ])).hull());
  const face = azOutline(K, W, cx, A.taper + A.chamfer);
  const inlay = Math.min(1.2, Math.max(0.4, adv.inlay));
  const bodyTop = A.H - inlay;
  body = K.T(body.subtract(K.ext(face, bodyTop, A.H + 0.01)));
  // hollow underneath + boss with the cross
  body = K.T(body.subtract(K.ext(K.rrect(A.cav, A.cav, 0.3, cx, 0), -0.01, A.cavH - 0.5)));
  body = K.T(body.subtract(K.ext(K.rrect(A.cav - 1, A.cav - 1, 0.3, cx, 0), A.cavH - 0.51, A.cavH)));
  body = K.T(body.add(K.cyl(0, A.cavH + 0.01, A.boss / 2, A.boss / 2, cx, 0)));
  const tol = adv.stemTol;
  const cross = K.T(K.rrect(MX.crossL + tol, MX.crossW + tol, 0, cx, 0).add(K.rrect(MX.crossW + tol, MX.crossL + tol, 0, cx, 0)));
  body = K.T(body.subtract(K.ext(cross, -0.01, A.crossDepth)));
  addPart('cap', capSlot, body, key);
  const filler = covered ? K.T(face.subtract(covered)) : face;
  if (K.area(filler) > 0.02) addPart('cap', capSlot, K.ext(filler, bodyTop, A.H), key);
  let maxRelief = 0;
  for (const r of regions) {
    const relief = Math.max(0, reliefs?.[r.slot] || 0);
    maxRelief = Math.max(maxRelief, relief);
    addPart('cap', r.slot, K.ext(r.cs, bodyTop, A.H + relief), key);
  }
  return { capTop: A.H, maxRelief };
}

// spec.keys: [{ polys (letter outline, mm, centred), capSlot, letterSlot }]
export function buildKeyStrip(spec) {
  const K = kit();
  const adv = { ...ADV, ...spec.adv };
  try {
    const N = spec.keys.length;
    const s = spec.capSize || 18.2;
    const r = spec.capRadius ?? 2.6;
    const flexi = !!spec.flexi && N > 1;
    const pitch = flexi ? FLEX.pitch : MX.pitch;
    const C = collector(K);
    const xs = spec.keys.map((_, i) => (spec.rtl ? (N - 1) / 2 - i : i - (N - 1) / 2) * pitch);
    let maxRelief = 0, capTop = 0;
    const kind = KEY_SHAPES[spec.keyShape] ? spec.keyShape : 'classic';
    const ks = KEY_SHAPES[kind];
    const ROUND = 0.9; // rounded top edge, like a keyboard keycap
    const splitZ = MX.recessDepth + 0.6;
    spec.keys.forEach((k, i) => {
      const cap = K.rrect(s, s, r, xs[i], 0);
      const topShape = ks.make(K, s, xs[i]);
      const layers = [];
      if (k.polys && k.polys.length) {
        let cs = K.csFrom(k.polys);
        if (spec.grow) cs = K.grow(cs, spec.grow);
        if (ks.k !== 1) cs = K.T(cs.scale([ks.k, ks.k]));
        cs = K.T(cs.translate([xs[i], ks.dy * s]));
        layers.push({ slot: k.letterSlot, cs, kind: 'art' });
      }
      if (ks.az) {
        const W = flexi ? AZ.W : s;
        const { regions, covered } = partition(K, K.off(azOutline(K, W, xs[i], AZ.taper + AZ.chamfer), -0.45, 32), layers);
        const res = azCap(K, W, xs[i], adv, k.capSlot, regions, covered, spec.reliefs, C.addPart, i);
        capTop = res.capTop; maxRelief = Math.max(maxRelief, res.maxRelief);
        return;
      }
      const faceTop = K.off(topShape, -(ROUND + (ks.taper || 0)), 48);
      const face = K.off(faceTop, -Math.max(0, (spec.faceInset ?? 0.9) - 0.5), 32); // keep the letter off the edge
      const { regions, covered } = partition(K, face, layers);
      const res = capSolid(K, cap, adv, k.capSlot, regions, covered, spec.reliefs, C.addPart, i,
        kind === 'classic'
          ? { shape: topShape, z: 0.6, round: ROUND, face: faceTop }
          : ks.sameSkirt
            ? { shape: topShape, z: MX.recessDepth + 0.05, round: 0.5, face: faceTop, taper: ks.taper }
            : { shape: topShape, z: splitZ, round: ROUND, face: faceTop, skirtSlot: spec.baseSlot });
      capTop = res.capTop; maxRelief = Math.max(maxRelief, res.maxRelief);
    });
    // shaped tops start above the square skirt: show only the shaped part above the housing
    if (kind !== 'classic' && !ks.sameSkirt && !ks.az) adv.protrude = Math.min(adv.protrude, capTop - splitZ);

    const span = (N - 1) * pitch;
    const plateZ0 = MX.floorT + MX.lowerH;
    const plateTop = flexi ? FLEX.plateTop : plateZ0 + MX.plateT;
    const capZ = plateTop + MX.stemTop - (ks.az ? AZ.crossDepth : MX.crossDepth);
    const protrude = flexi ? Math.max(1, Math.min(capTop + 1.5, adv.protrude)) : Math.max(1.2, Math.min(capTop - 0.6, adv.protrude));
    // flexi: the module grows or shrinks so the keys stand `protrude` mm above it (file: ~6 mm)
    const wallTop = flexi ? Math.round(Math.min(22, Math.max(FLEX.plateTop + 3, capZ + capTop - protrude)) * 100) / 100 : capZ + capTop - protrude;
    const attachH = Math.min(6, wallTop);
    let base, outer, engraveOuter;
    if (flexi) {
      // flexi chain: the same module as the user's file for every key, hooked into each other
      const sorted = [...xs].sort((a, b) => a - b);
      // like the file: the last module keeps its hook free as the loop for the key ring
      const ringLoop = !!spec.attach?.type && spec.attach.type !== 'none';
      const kinds = sorted.map((_, i) => `${i < sorted.length - 1 || ringLoop ? 'h' : ''}${i > 0 ? 'p' : ''}`);
      const made = {};
      for (const k of new Set(kinds)) {
        // the module never changes: build each kind once and keep it (its own kit, never freed)
        const ribs = spec.texture !== 'none', key = `${k}|${wallTop}|${ribs}`;
        if (!FLEX_CACHE[key]) { const K2 = kit(); FLEX_CACHE[key] = flexiModule(K2, { hook: k.includes('h'), pocket: k.includes('p'), H: wallTop, ribs }); }
        made[k] = FLEX_CACHE[key];
      }
      // the free loop sits on the side asked for: hooks point +x (loop on the right end) or,
      // turned round, -x (loop on the left end); the module is symmetric so turning it is enough
      const flip = spec.attach?.side === 'left';
      const list = sorted.map((x, i) => {
        const j = flip ? sorted.length - 1 - i : i;
        const m = made[kinds[j]];
        return K.T((flip ? K.T(m.rotate([0, 0, 180])) : m).translate([x, 0, 0]));
      });
      base = unionAll(K, list);
      engraveOuter = K.rrect(FLEX.size - 2, FLEX.size - 2, FLEX.r - 1, sorted[Math.floor((sorted.length - 1) / 2)], 0);
    } else {
      const cup = K.rrect(span + s + 2 * adv.clear, s + 2 * adv.clear, r + adv.clear);
      outer = K.off(cup, adv.wall, 64);
      engraveOuter = outer;
      base = wallSolid(K, outer, 0, wallTop, spec.texture);
      const att = attachTab(K, outer, spec.attach);
      if (att) base = K.T(base.add(K.ext(att.tab, 0, attachH)));
      const loop = attachLoop(K, outer, spec.attach);
      if (loop) base = K.T(base.add(loop));
      base = K.T(base.subtract(K.ext(K.rrect(span + MX.lowerCav, MX.lowerCav, 0.6), MX.floorT, plateZ0 + 0.001)));
      let holes = null;
      for (const x of xs) holes = K.add(holes, K.rrect(MX.plateHole, MX.plateHole, 0.3, x, 0));
      base = K.T(base.subtract(K.ext(holes, plateZ0 - 0.01, plateTop + 0.01)));
      // thin dividers between the keys keep each cap guided
      let pocket = cup;
      if (spec.dividers && N > 1) {
        let walls = null;
        for (let i = 0; i < N - 1; i++) walls = K.add(walls, K.rrect(Math.max(0.4, pitch - s - 2 * adv.clear), s, 0, (xs[i] + xs[i + 1]) / 2, 0));
        pocket = K.T(cup.subtract(walls));
      }
      base = K.T(base.subtract(K.ext(pocket, plateTop, wallTop + 0.01)));
      if (att) base = K.T(base.subtract(K.ext(att.holes, -0.01, attachH + 0.01)));
    }
    const eng = engraveBottom(K, engraveOuter, spec.baseText);
    if (eng) base = K.T(base.subtract(eng));
    C.addPart('base', spec.baseSlot, base);

    const { parts, volume } = C.out();
    const baseBB = C.bbox('base');
    const bd = baseBB.max[1] - baseBB.min[1];
    return {
      kind: 'keys', parts, volume, capZ, wallTop, keyX: xs, bounds: baseBB,
      size: { w: baseBB.max[0] - baseBB.min[0], d: bd, h: capZ + capTop + maxRelief },
      capSize: { w: span + s, d: s },
      plate: { base: [0, bd / 2 + 4 - (baseBB.max[1] + baseBB.min[1]) / 2], cap: [0, -(s / 2 + 4)] },
    };
  } finally { K.free(); }
}

// ================================================================ name tag
// Flat keychain: back plate + outline layer + raised name (+ optional big letter behind).
export function buildNameTag(spec) {
  const K = kit();
  try {
    const t = spec.tag;
    if (!spec.text || !spec.text.length) throw new Error('empty');
    let text = K.csFrom(spec.text);
    if (spec.grow) text = K.grow(text, spec.grow);
    const mid = K.fillHoles(K.ring(text, t.outline, spec.pixel));
    let back = K.fillHoles(K.ring(mid, t.border, spec.pixel));
    const tb = K.bounds(text);
    if (K.islands(back) > 1) back = K.T(back.add(K.rrect(tb.w * 0.92, Math.max(3, tb.h * 0.4), spec.pixel ? 0 : 1.5, tb.cx, tb.cy)));
    if (K.islands(back) > 1) back = K.T(back.hull());
    if (!spec.pixel) back = K.off(K.off(back, -0.4), 0.4);

    const C = collector(K);
    const z1 = t.baseT, z2 = z1 + t.midH, z3 = z2 + t.topH;
    let initial = null;
    if (spec.initial && spec.initial.length) {
      initial = K.csFrom(spec.initial);
      initial = K.off(K.off(initial, -0.3), 0.3);
    }
    // outline that the hanging tab measures against
    const silhouette = initial ? K.T(back.add(initial)) : back;
    const att = attachTab(K, silhouette, spec.attach, { alongCenter: 0 });
    const tabH = initial ? Math.max(2, t.baseT - 0.6) : t.baseT;
    // the flexi loop, squashed to the plate + outline thickness
    const loop = attachLoop(K, silhouette, spec.attach, { alongCenter: 0, h: Math.min(5.3, z2), bridgeH: tabH });

    if (t.style === 'flat') {
      // flush: one slab, colours only in the top layers
      const inl = Math.min(0.8, t.baseT * 0.4);
      let body = K.ext(back, 0, z1 + t.midH - inl);
      if (att) body = K.T(body.add(K.ext(att.tab, 0, tabH)));
      if (att) body = K.T(body.subtract(K.ext(att.holes, -0.01, z3 + 1)));
      if (loop) body = K.T(body.add(loop));
      C.addPart('tag', spec.backSlot, body);
      const top = z1 + t.midH;
      C.addPart('tag', spec.backSlot, K.ext(K.T(back.subtract(mid)), top - inl, top));
      C.addPart('tag', spec.outlineSlot, K.ext(K.T(mid.subtract(text)), top - inl, top));
      C.addPart('tag', spec.textSlot, K.ext(text, top - inl, top + (t.puffy ? 0 : 0)));
    } else {
      let body = K.ext(back, 0, z1);
      if (att) body = K.T(body.add(K.ext(att.tab, 0, tabH)));
      if (att) body = K.T(body.subtract(K.ext(att.holes, -0.01, z3 + 1)));
      if (loop) body = K.T(body.add(loop));
      C.addPart('tag', spec.backSlot, body);
      C.addPart('tag', spec.outlineSlot, K.ext(mid, z1, z2));
      if (t.puffy) {
        // rounded, "inflated" letters built from stacked insets
        const steps = 6;
        const R = Math.min(t.topH, 1.6);
        for (let i = 0; i < steps; i++) {
          const f0 = i / steps, f1 = (i + 1) / steps;
          const inset = R * (1 - Math.sqrt(Math.max(0, 1 - f1 * f1)));
          const layer = inset > 0.01 ? K.off(text, -inset, 32) : text;
          if (K.area(layer) < 0.05) break;
          C.addPart('tag', spec.textSlot, K.ext(layer, z2 + f0 * t.topH, z2 + f1 * t.topH + 0.001));
        }
      } else {
        C.addPart('tag', spec.textSlot, K.ext(text, z2, z3));
      }
    }
    if (initial) {
      const ib = K.T(initial.subtract(back));
      if (K.area(ib) > 0.1) {
        let body = K.ext(ib, 0, Math.max(1.6, t.baseT - 0.6));
        // inner groove that follows the letter, like an engraved outline
        if (t.groove) {
          const inner = K.off(initial, -1.6, 32);
          const ring = K.T(K.T(inner.subtract(K.off(inner, -0.8, 32))).subtract(back));
          if (K.area(ring) > 0.1) body = K.T(body.subtract(K.ext(ring, Math.max(1.6, t.baseT - 0.6) - 0.6, t.baseT + 1)));
        }
        C.addPart('tag', spec.initialSlot, body);
      }
    }
    const { parts, volume } = C.out();
    const bb = C.bbox('tag');
    return {
      kind: 'tag', parts, volume, capZ: 0, bounds: bb,
      size: { w: bb.max[0] - bb.min[0], d: bb.max[1] - bb.min[1], h: bb.max[2] },
      capSize: { w: 0, d: 0 },
      plate: { tag: [-(bb.max[0] + bb.min[0]) / 2, -(bb.max[1] + bb.min[1]) / 2] },
    };
  } finally { K.free(); }
}
