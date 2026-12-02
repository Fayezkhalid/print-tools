// 3MF (multi-part, multi-colour) and STL export + a tiny STORE zip writer.

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

export function zip(files) {
  // files: [{name, data: Uint8Array|string}]
  const enc = new TextEncoder();
  const chunks = [], central = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    const crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
    lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true); lh.setUint32(14, crc, true);
    lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
    chunks.push(new Uint8Array(lh.buffer), name, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
    ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
    ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
    central.push(new Uint8Array(ch.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const cdSize = central.reduce((s, c) => s + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}

export function stl(parts, offset = [0, 0, 0]) {
  const triCount = parts.reduce((s, p) => s + p.tri.length / 3, 0);
  const buf = new ArrayBuffer(84 + triCount * 50);
  const dv = new DataView(buf);
  const head = 'Kabsa clicker';
  for (let i = 0; i < head.length; i++) dv.setUint8(i, head.charCodeAt(i));
  dv.setUint32(80, triCount, true);
  let o = 84;
  for (const p of parts) {
    const v = p.vert, t = p.tri, off = p.offset || offset;
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
      const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2];
      const wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      dv.setFloat32(o, nx, true); dv.setFloat32(o + 4, ny, true); dv.setFloat32(o + 8, nz, true); o += 12;
      for (const idx of [a, b, c]) {
        dv.setFloat32(o, v[idx] + off[0], true); dv.setFloat32(o + 4, v[idx + 1] + off[1], true); dv.setFloat32(o + 8, v[idx + 2] + off[2], true); o += 12;
      }
      dv.setUint16(o, 0, true); o += 2;
    }
  }
  return new Uint8Array(buf);
}

const f = (n) => { const s = n.toFixed(4); return s.indexOf('.') >= 0 ? s.replace(/0+$/, '').replace(/\.$/, '') : s; };

function meshXml(p) {
  const v = p.vert, t = p.tri;
  const out = ['<mesh><vertices>'];
  for (let i = 0; i < v.length; i += 3) out.push(`<vertex x="${f(v[i])}" y="${f(v[i + 1])}" z="${f(v[i + 2])}"/>`);
  out.push('</vertices><triangles>');
  for (let i = 0; i < t.length; i += 3) out.push(`<triangle v1="${t[i]}" v2="${t[i + 1]}" v3="${t[i + 2]}"/>`);
  out.push('</triangles></mesh>');
  return out.join('');
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------------------------------------------------------------- Bambu Studio 3MF
// Written the way Bambu Studio saves its own projects, so it opens as a project:
// meshes in 3D/Objects/object_1.model, one object per printed piece whose parts point at
// those meshes, each part tied to a filament in Metadata/model_settings.config, and the
// filament colours in Metadata/project_settings.config (built from js/bambu-template.json,
// taken from a project the user saved for their own printer).
let templatePromise = null;
function bambuTemplate() {
  templatePromise ||= fetch(new URL('./bambu-template.json?v=7d5159b8a2', import.meta.url)).then(r => {
    if (!r.ok) throw new Error('template ' + r.status);
    return r.json();
  });
  return templatePromise;
}

const uuid = (() => {
  let n = 0;
  return (tag) => {
    n++;
    const hex = (v, l) => (v >>> 0).toString(16).padStart(l, '0').slice(-l);
    const r = () => Math.floor(Math.random() * 0x10000);
    return `${hex(tag, 8)}-${hex(r(), 4)}-4${hex(r(), 3)}-${hex(0x8000 | (r() & 0x3fff), 4)}-${hex(n, 4)}${hex(r(), 4)}${hex(r(), 4)}`;
  };
})();

function projectSettings(tpl, colors) {
  const N = colors.length;
  const ps = JSON.parse(JSON.stringify(tpl.base));
  for (const [k, { chunk, values }] of Object.entries(tpl.per)) {
    const arr = [];
    for (let i = 0; i < N; i++) arr.push(...values.slice(0, chunk));
    ps[k] = arr;
  }
  for (const [k, { diag, off }] of Object.entries(tpl.square)) {
    const m = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) m.push(i === j ? diag : off);
    ps[k] = m;
  }
  // lists shaped [process, one per filament..., printer]
  for (const [k, { first, fil, last }] of Object.entries(tpl.edge || {})) ps[k] = [first, ...Array(N).fill(fil), last];
  if ('filament_self_index' in ps) ps.filament_self_index = colors.map((_, i) => String(i + 1));
  if (Array.isArray(ps.filament_dev_value_count)) {
    ps.filament_dev_value_count = ps.filament_dev_value_count.map(s => s.replace(/:(.*)$/, (_, c) => ':' + Array(N).fill(c.split(',')[0]).join(',')));
  }
  ps.flush_volumes_vector = Array(2 * N).fill('140');
  const hexA = colors.map(c => c.toUpperCase() + 'FF');
  ps.filament_colour = hexA;
  if ('filament_multi_colour' in ps) ps.filament_multi_colour = hexA.slice();
  if ('filament_colour_type' in ps) ps.filament_colour_type = Array(N).fill('1');
  return ps;
}

function bedCentre(ps) {
  try {
    const pts = (ps.printable_area || []).map(s => s.split('x').map(Number));
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    if (pts.length) return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  } catch { /* fall through */ }
  return [128, 128];
}

const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';
const NS = 'xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" requiredextensions="p"';

export async function threeMF(result, slotColors, { title = 'Kabsa' } = {}) {
  const tpl = await bambuTemplate();
  const version = tpl.base.version || '02.09.02.62';
  // filament numbers by unique colour: base/housing first, then the rest
  const ordered = [...result.parts].sort((a, b) => (a.piece === 'base' ? -1 : 0) - (b.piece === 'base' ? -1 : 0));
  const filament = new Map();
  for (const p of ordered) { const c = (slotColors[p.slot] || '#CCCCCC').toUpperCase(); if (!filament.has(c)) filament.set(c, filament.size + 1); }
  const colors = [...filament.keys()];
  const ps = projectSettings(tpl, colors);
  const [bx, by] = bedCentre(ps);

  const label = { cap: result.kind === 'keys' ? 'Keycaps' : 'Cap', base: result.kind === 'keys' ? 'Housing' : 'Base', tag: 'Name tag' };
  // meshes: ids 1..n inside the objects file
  const meshObjs = [];
  const groups = {};
  ordered.forEach((p, i) => {
    const id = i + 1;
    const ext = filament.get((slotColors[p.slot] || '#CCCCCC').toUpperCase());
    const name = `${label[p.piece] || p.piece}${result.kind === 'keys' && p.piece === 'cap' ? ' ' + (p.key + 1) : ''} - colour ${ext}`;
    meshObjs.push(`  <object id="${id}" p:UUID="${uuid(0x00010000 + id)}" type="model">\n   ${meshXml(p)}\n  </object>`);
    (groups[p.piece] ||= []).push({ id, ext, name, faces: p.tri.length / 3 });
  });
  const objectsModel = `${XML}<model unit="millimeter" xml:lang="en-US" ${NS}>\n <metadata name="BambuStudio:3mfVersion">1</metadata>\n <resources>\n${meshObjs.join('\n')}\n </resources>\n <build/>\n</model>\n`;

  // one printable object per piece (cap / base / tag), placed side by side on the plate
  let nextId = ordered.length + 1;
  const topObjs = [], items = [], cfgObjs = [], instances = [], assemble = [];
  let identify = 100;
  for (const piece of Object.keys(groups)) {
    const g = groups[piece];
    const oid = nextId++;
    const off = result.plate?.[piece] || [0, 0];
    const tx = `1 0 0 0 1 0 0 0 1 ${f(bx + off[0])} ${f(by + off[1])} 0`;
    const comps = g.map(c => `    <component p:path="/3D/Objects/object_1.model" objectid="${c.id}" p:UUID="${uuid(0x00050000 + c.id)}" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>`).join('\n');
    topObjs.push(`  <object id="${oid}" p:UUID="${uuid(oid)}" type="model">\n   <components>\n${comps}\n   </components>\n  </object>`);
    items.push(`  <item objectid="${oid}" p:UUID="${uuid(0x00020000 + oid)}" transform="${tx}" printable="1"/>`);
    const faces = g.reduce((s, c) => s + c.faces, 0);
    cfgObjs.push(`  <object id="${oid}">\n    <metadata key="name" value="${esc(label[piece] || piece)}"/>\n    <metadata key="extruder" value="${g[0].ext}"/>\n    <metadata face_count="${faces}"/>\n` +
      g.map(c => `    <part id="${c.id}" subtype="normal_part">\n      <metadata key="name" value="${esc(c.name)}"/>\n      <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>\n      <metadata key="extruder" value="${c.ext}"/>\n      <mesh_stat face_count="${c.faces}" edges_fixed="0" degenerate_facets="0" facets_removed="0" facets_reversed="0" backwards_edges="0"/>\n    </part>`).join('\n') +
      `\n  </object>`);
    instances.push(`    <model_instance>\n      <metadata key="object_id" value="${oid}"/>\n      <metadata key="instance_id" value="0"/>\n      <metadata key="identify_id" value="${identify++}"/>\n    </model_instance>`);
    assemble.push(`   <assemble_item object_id="${oid}" instance_id="0" transform="${tx}" offset="0 0 0" />`);
  }
  const today = new Date().toISOString().slice(0, 10);
  const mainModel = `${XML}<model unit="millimeter" xml:lang="en-US" ${NS}>
 <metadata name="Application">BambuStudio-${version}</metadata>
 <metadata name="BambuStudio:3mfVersion">1</metadata>
 <metadata name="CreationDate">${today}</metadata>
 <metadata name="ModificationDate">${today}</metadata>
 <metadata name="Title">${esc(title)}</metadata>
 <resources>
${topObjs.join('\n')}
 </resources>
 <build p:UUID="${uuid(0x00030000)}">
${items.join('\n')}
 </build>
</model>
`;
  const N = colors.length;
  const modelSettings = `${XML}<config>
${cfgObjs.join('\n')}
  <plate>
    <metadata key="plater_id" value="1"/>
    <metadata key="plater_name" value=""/>
    <metadata key="locked" value="false"/>
    <metadata key="filament_map_mode" value="Auto For Flush"/>
    <metadata key="filament_maps" value="${Array(N).fill(1).join(' ')}"/>
    <metadata key="filament_volume_maps" value="${Array(N).fill(0).join(' ')}"/>
${instances.join('\n')}
  </plate>
  <assemble>
${assemble.join('\n')}
  </assemble>
</config>
`;
  const files = [
    { name: '[Content_Types].xml', data: `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>\n <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>\n <Default Extension="png" ContentType="image/png"/>\n <Default Extension="gcode" ContentType="text/x.gcode"/>\n</Types>` },
    { name: '_rels/.rels', data: `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n <Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>\n</Relationships>` },
    { name: '3D/3dmodel.model', data: mainModel },
    { name: '3D/_rels/3dmodel.model.rels', data: `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n <Relationship Target="/3D/Objects/object_1.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>\n</Relationships>` },
    { name: '3D/Objects/object_1.model', data: objectsModel },
    { name: 'Metadata/project_settings.config', data: JSON.stringify(ps, null, 4) },
    { name: 'Metadata/model_settings.config', data: modelSettings },
  ];
  return { blob: zip(files), colors };
}

export function stlZip(result, slotColors, title = 'clicker') {
  const files = [];
  const filament = new Map();
  const ordered = [...result.parts].sort((a, b) => (a.piece === 'base' ? -1 : 0) - (b.piece === 'base' ? -1 : 0));
  for (const p of ordered) { const c = (slotColors[p.slot] || '#CCCCCC').toUpperCase(); if (!filament.has(c)) filament.set(c, filament.size + 1); }
  // one STL per piece + colour (all keys of a strip go together)
  const byPC = new Map();
  for (const p of ordered) {
    const c = (slotColors[p.slot] || '#CCCCCC').toUpperCase();
    const k = p.piece + '|' + c;
    if (!byPC.has(k)) byPC.set(k, { piece: p.piece, c, parts: [] });
    byPC.get(k).parts.push(p);
  }
  for (const { piece, c, parts } of byPC.values()) {
    files.push({ name: `${title}_${piece}_colour${filament.get(c)}_${c.slice(1)}.stl`, data: stl(parts) });
  }
  // whole pieces too (single colour printing)
  for (const piece of [...new Set(result.parts.map(p => p.piece))]) {
    const ps = result.parts.filter(p => p.piece === piece);
    files.push({ name: `${title}_${piece}_all.stl`, data: stl(ps) });
  }
  const what = result.kind === 'tag'
    ? 'Name tag: print flat, no supports. Import all *_tag_colour*.stl together as one multi-part object.\nColours change by height, so a single-nozzle printer can also use filament changes at the layer where each colour starts.'
    : 'Print every piece upright, no supports.\nCap parts share the same origin: import all *_cap_colour*.stl together as one multi-part object. Base parts likewise.\nSwitch: any MX-compatible mechanical switch (14 x 14 mm plate cut-out, 1.5 mm plate).';
  const readme = `Kabsa\n\n${what}\n\nColours:\n${[...filament].map(([c, i]) => `  colour ${i}: ${c}`).join('\n')}\n`;
  files.push({ name: 'README.txt', data: readme });
  return zip(files);
}

export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
