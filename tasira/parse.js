/* قراءة ملفات الطابعة: 3MF (من Bambu Studio / Orca) و G-code
   يرجّع: { source, plates:[{index, name, seconds, grams, filaments:[{type,color,grams}]}], note } */
(function () {
  'use strict';

  // ---------- قارئ ZIP بسيط (بدون مكتبات) ----------
  async function unzipEntries(buf) {
    const dv = new DataView(buf);
    const u8 = new Uint8Array(buf);
    // ابحث عن End Of Central Directory من الآخر
    let eocd = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('الملف مو ZIP/3MF صالح');
    let count = dv.getUint16(eocd + 10, true);
    let cdOff = dv.getUint32(eocd + 16, true);
    // Zip64
    if (cdOff === 0xffffffff || count === 0xffff) {
      const loc = eocd - 20;
      if (loc >= 0 && dv.getUint32(loc, true) === 0x07064b50) {
        const z64 = Number(dv.getBigUint64(loc + 8, true));
        count = Number(dv.getBigUint64(z64 + 32, true));
        cdOff = Number(dv.getBigUint64(z64 + 48, true));
      }
    }
    const dec = new TextDecoder();
    const entries = {};
    let p = cdOff;
    for (let n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true);
      let csize = dv.getUint32(p + 20, true);
      let usize = dv.getUint32(p + 24, true);
      const nlen = dv.getUint16(p + 28, true);
      const elen = dv.getUint16(p + 30, true);
      const clen = dv.getUint16(p + 32, true);
      let lho = dv.getUint32(p + 42, true);
      const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
      // حقل Zip64 الإضافي
      let e = p + 46 + nlen; const eEnd = e + elen;
      while (e + 4 <= eEnd) {
        const id = dv.getUint16(e, true), sz = dv.getUint16(e + 2, true);
        if (id === 0x0001) {
          let q = e + 4;
          if (usize === 0xffffffff) { usize = Number(dv.getBigUint64(q, true)); q += 8; }
          if (csize === 0xffffffff) { csize = Number(dv.getBigUint64(q, true)); q += 8; }
          if (lho === 0xffffffff) { lho = Number(dv.getBigUint64(q, true)); q += 8; }
        }
        e += 4 + sz;
      }
      entries[name] = { method, csize, usize, lho };
      p += 46 + nlen + elen + clen;
    }
    return {
      names: Object.keys(entries),
      async text(name) {
        const en = entries[name];
        if (!en) return null;
        const ln = dv.getUint16(en.lho + 26, true), le = dv.getUint16(en.lho + 28, true);
        const start = en.lho + 30 + ln + le;
        const data = u8.subarray(start, start + en.csize);
        if (en.method === 0) return dec.decode(data);
        if (en.method !== 8) throw new Error('ضغط غير مدعوم');
        if (typeof DecompressionStream === 'undefined') throw new Error('المتصفح قديم — استخدم Chrome أو Edge');
        const ds = new DecompressionStream('deflate-raw');
        const out = new Blob([data]).stream().pipeThrough(ds);
        return await new Response(out).text();
      }
    };
  }

  // ---------- وقت مثل "1d 2h 3m 4s" ----------
  function parseDuration(s) {
    if (!s) return 0;
    let t = 0, m;
    const re = /(\d+(?:\.\d+)?)\s*([dhms])/gi;
    while ((m = re.exec(s))) {
      const v = parseFloat(m[1]);
      t += v * { d: 86400, h: 3600, m: 60, s: 1 }[m[2].toLowerCase()];
    }
    return t;
  }

  // ---------- G-code ----------
  function parseGcodeText(txt) {
    // نقرأ أول وآخر جزء بس (الملخص يكون هناك)
    const head = txt.slice(0, 400000), tail = txt.slice(-400000);
    const all = head + '\n' + tail;
    let grams = 0, seconds = 0, m;
    const fils = [];

    // Bambu Studio: "; total filament weight [g] : 12.34"
    if ((m = all.match(/;\s*total filament weight \[g\]\s*:\s*([\d.]+)/i))) grams = parseFloat(m[1]);
    // Orca / Prusa: "; filament used [g] = 1.2, 3.4"  أو "; total filament used [g] = 4.6"
    if (!grams && (m = all.match(/;\s*total filament used \[g\]\s*=\s*([\d.]+)/i))) grams = parseFloat(m[1]);
    if ((m = all.match(/;\s*filament used \[g\]\s*[=:]\s*([\d.,\s]+)/i))) {
      const parts = m[1].split(',').map(x => parseFloat(x)).filter(x => !isNaN(x));
      parts.forEach(g => fils.push({ type: '', grams: g }));
      if (!grams) grams = parts.reduce((a, b) => a + b, 0);
    }
    // Cura: ";Filament used: 1.234m" — نحولها جرامات (1.75مم، كثافة PLA 1.24)
    if (!grams && (m = all.match(/;\s*Filament used:\s*([\d.]+)\s*m/i))) {
      const meters = parseFloat(m[1]);
      grams = meters * 100 * Math.PI * Math.pow(0.0875, 2) * 1.24;
    }

    // الوقت
    if ((m = all.match(/total estimated time:\s*([^;\n]+)/i))) seconds = parseDuration(m[1]);
    if (!seconds && (m = all.match(/estimated printing time[^=\n]*=\s*([^\n]+)/i))) seconds = parseDuration(m[1]);
    if (!seconds && (m = all.match(/;\s*TIME:\s*(\d+)/))) seconds = parseInt(m[1], 10);

    // أنواع الفلامنت
    if ((m = all.match(/;\s*filament_type\s*=\s*([^\n]+)/i))) {
      const types = m[1].split(';').map(s => s.trim());
      if (fils.length) fils.forEach((f, i) => f.type = types[i] || types[0] || '');
      else if (types.length === 1) fils.push({ type: types[0], grams });
    }
    // تبديلات الألوان (M620 في Bambu، أو T0/T1 في غيرها)
    const changes = (txt.match(/^M620 S\d+/gm) || []).length;
    return { seconds, grams, filaments: fils, colorChanges: changes > 1 ? changes - 1 : 0 };
  }

  // ---------- slice_info.config من Bambu ----------
  function parseSliceInfo(xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const plates = [];
    doc.querySelectorAll('plate').forEach(pl => {
      const meta = {};
      pl.querySelectorAll(':scope > metadata').forEach(md => meta[md.getAttribute('key')] = md.getAttribute('value'));
      const filaments = [];
      pl.querySelectorAll(':scope > filament').forEach(f => filaments.push({
        type: f.getAttribute('type') || '',
        color: f.getAttribute('color') || '',
        grams: parseFloat(f.getAttribute('used_g')) || 0
      }));
      const objs = pl.querySelectorAll(':scope > object');
      let grams = parseFloat(meta.weight) || filaments.reduce((a, f) => a + f.grams, 0);
      plates.push({
        index: parseInt(meta.index, 10) || plates.length + 1,
        seconds: parseFloat(meta.prediction) || 0,
        grams, filaments, objects: objs.length
      });
    });
    return plates;
  }

  async function parseFile(file) {
    const name = file.name.toLowerCase();
    if (name.endsWith('.3mf')) {
      const zip = await unzipEntries(await file.arrayBuffer());
      const si = zip.names.find(n => /slice_info\.config$/i.test(n));
      let plates = [];
      if (si) plates = parseSliceInfo(await zip.text(si)).filter(p => p.seconds || p.grams);
      // لو ما فيه ملخص، جرّب G-code داخل الملف
      if (!plates.length) {
        const gnames = zip.names.filter(n => /\.gcode$/i.test(n)).sort();
        for (const g of gnames) {
          const r = parseGcodeText(await zip.text(g));
          if (r.seconds || r.grams) {
            const idx = (g.match(/plate_(\d+)/) || [])[1];
            plates.push({ index: idx ? +idx : plates.length + 1, ...r });
          }
        }
      }
      if (!plates.length) {
        return { error: 'الملف ما فيه نتيجة تقطيع (Slice). افتحه في Bambu Studio، اضغط Slice plate، وبعدين File ← Export ← Export plate sliced file. أو اكتب الجرامات والوقت يدوي من الشاشة.' };
      }
      // تبديلات الألوان من G-code الطبعة لو موجود
      for (const p of plates) {
        if (p.colorChanges === undefined) {
          const g = zip.names.find(n => new RegExp('plate_' + p.index + '\\.gcode$', 'i').test(n));
          if (g) { try { p.colorChanges = parseGcodeText(await zip.text(g)).colorChanges; } catch (e) { } }
        }
      }
      return { source: '3mf', plates };
    }
    // G-code
    const r = parseGcodeText(await file.text());
    if (!r.seconds && !r.grams) return { error: 'ما لقيت الجرامات أو الوقت داخل ملف الـ G-code.' };
    return { source: 'gcode', plates: [{ index: 1, ...r }] };
  }

  window.PrintFile = { parseFile, parseDuration, parseGcodeText };
})();
