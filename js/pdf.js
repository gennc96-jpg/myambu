'use strict';
/* Impaginatore: gli stessi comandi disegnano il PDF (sopra la carta intestata originale) e l'anteprima. */
const Pdf = (() => {
  const L = 56.7, R = 538.6, TOP = 152, FONDO = 842 - 62, W = R - L, NAVY = [.016,.125,.184], GRIGIO = [.36,.42,.47];
  let bytes = null, carta = null, sfondo = '';
  /* La carta intestata non fa parte dell'app: la carica il medico e resta cifrata nell'archivio. */
  function imposta(pdf, png) { if (sfondo) URL.revokeObjectURL(sfondo); carta = pdf || null; sfondo = png ? URL.createObjectURL(new Blob([png], {type:'image/png'})) : ''; }
  async function converti(buf) { // prima pagina del PDF → immagine per l'anteprima
    const js = await import('../vendor/pdfjs.min.js'); js.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs.worker.min.js', document.baseURI).href;
    const comp = js.getDocument({data:new Uint8Array(buf.slice(0)), isEvalSupported:false}); let doc; try { doc = await comp.promise; } catch { throw new Error('Il file scelto non è un PDF leggibile.'); }
    try { const pg = await doc.getPage(1), v = pg.getViewport({scale:1}); if (Math.abs(v.width - 595.3) > 6 || Math.abs(v.height - 841.9) > 6) throw new Error('La carta intestata deve essere un PDF in formato A4 verticale.');
      const w = pg.getViewport({scale:2.4}), c = document.createElement('canvas'); c.width = w.width; c.height = w.height; await pg.render({canvasContext:c.getContext('2d'), viewport:w, background:'#fff'}).promise;
      await PDFLib.PDFDocument.load(buf); // verifica che si possa usare anche come sfondo del PDF
      return await (await new Promise(ok => c.toBlob(ok, 'image/png'))).arrayBuffer(); } finally { comp.destroy(); }
  }
  const carica = async () => bytes ||= await Promise.all(['gelasio-400.ttf','gelasio-700.ttf','gelasio-i.ttf'].map(async f => { const r = await fetch('assets/' + f); if (!r.ok) throw new Error('File mancante: ' + f); return r.arrayBuffer(); }));
  async function impagina(blocchi, pie) {
    if (!carta) throw new Error('Carica prima la carta intestata nelle Impostazioni.');
    const [n, b, i] = await carica(), doc = await PDFLib.PDFDocument.create(); doc.registerFontkit(fontkit);
    const F = {n: await doc.embedFont(n, {subset:true}), b: await doc.embedFont(b, {subset:true}), i: await doc.embedFont(i, {subset:true})};
    const ok = new Set(F.n.getCharacterSet()), GR = {'α':'alfa','β':'beta','γ':'gamma','δ':'delta','\t':'  ','\u00a0':' ','✓':'x','☐':'-'};
    const pul = s => [...String(s ?? '').normalize('NFC')].map(c => GR[c] ?? (c === '\n' || ok.has(c.codePointAt(0)) ? c : '')).join('');
    const pagine = [[]]; let y = TOP;
    const nuova = () => { pagine.push([]); y = TOP; }, op = o => pagine.at(-1).push(o), spazio = h => { if (y + h > FONDO) nuova(); };
    const lar = (s, f, z) => F[f].widthOfTextAtSize(s, z);
    const T = (s, x, yy, f, z, c = NAVY) => s && op({k:'t', s, x, y:yy, f, z, c});
    function righe(s, f, z, w) {
      const out = [];
      for (const par of pul(s).split('\n')) {
        let r = '';
        for (let p of par.split(/ +/)) {
          while (lar(p, f, z) > w) { let k = p.length - 1; while (k > 1 && lar(p.slice(0, k), f, z) > w) k--; if (r) { out.push(r); r = ''; } out.push(p.slice(0, k)); p = p.slice(k); }
          const t = r ? r + ' ' + p : p; if (lar(t, f, z) > w) { out.push(r); r = p; } else r = t;
        }
        out.push(r);
      }
      return out;
    }
    const par = (s, {f = 'n', z = 10.5, x = L, w = W, lh = 14.6, c = NAVY} = {}) => { for (const r of righe(s, f, z, w)) { spazio(lh); T(r, x, y + z, f, z, c); y += r ? lh : lh * .55; } };
    for (const k of blocchi) {
      if (k.t === 'titolo') { const d = pul(k.destra || ''), rr = righe(k.s, 'b', 15, W - lar(d, 'n', 10) - 16); T(d, R - lar(d, 'n', 10), y + 14, 'n', 10, GRIGIO); rr.forEach(r => { T(r, L, y + 14, 'b', 15); y += 19; }); y += 6; }
      else if (k.t === 'paziente') { T(pul(k.nome), L, y + 12, 'b', 12); y += 17; if (k.dati) par(k.dati, {z:9.5, lh:13, c:GRIGIO}); y += 5; op({k:'l', x1:L, x2:R, y, w:.5}); y += 12; }
      else if (k.t === 'h') { spazio(17 + 30); T(pul(k.s), L, y + 11, 'b', 11); y += 17; }
      else if (k.t === 'p') { par(k.s); y += 8; }
      else if (k.t === 'farmaco') { spazio(30); const h = righe(k.nome, 'b', 10.5, W - 12); T('•', L, y + 10.5, 'b', 10.5); h.forEach(r => { spazio(14.6); T(r, L + 12, y + 10.5, 'b', 10.5); y += 14.6; }); if (k.testo) par(k.testo, {x:L + 12, w:W - 12}); y += 4; }
      else if (k.t === 'sp') y += k.h;
      else if (k.t === 'firma') { spazio(72); y += 16; T(pul(k.luogo), L, y + 10, 'n', 10); const s = pul(k.nome), x = R - 180; T(s, x + (180 - lar(s, 'n', 10)) / 2, y + 10, 'n', 10); op({k:'l', x1:x, x2:R, y:y + 46, w:.5}); y += 54; }
      else if (k.t === 'griglia') {
        const cw = k.w.map(v => v / k.w.reduce((a, c) => a + c) * W), testa = () => { let x = L; op({k:'l', x1:L, x2:R, y, w:.8}); const rr = k.col.map((c, j) => righe(c, 'b', 7.8, cw[j] - 6)), h = Math.max(...rr.map(r => r.length)) * 10 + 7; rr.forEach((r, j) => { r.forEach((s, q) => T(s, x + 3, y + 11 + q * 10, 'b', 7.8)); x += cw[j]; }); vert(h); y += h; op({k:'l', x1:L, x2:R, y, w:.8}); };
        const vert = h => { let x = L; for (let j = 0; j <= cw.length; j++) { op({k:'v', x, y1:y, y2:y + h, w:.4}); x += cw[j] || 0; } };
        testa(); for (const r of k.righe) { if (y + k.h > FONDO) { nuova(); testa(); } let x = L; r.forEach((c, j) => { T(pul(c), x + 3, y + k.h / 2 + 3, 'n', 8.5); x += cw[j]; }); vert(k.h); y += k.h; op({k:'l', x1:L, x2:R, y, w:.4}); }
        y += 10;
      }
    }
    pagine.forEach((p, j) => { const a = pul(pie || ''), z = `Pagina ${j + 1} di ${pagine.length}`; p.push({k:'t', s:a, x:L, y:842 - 34, f:'n', z:8, c:GRIGIO}, {k:'t', s:z, x:R - lar(z, 'n', 8), y:842 - 34, f:'n', z:8, c:GRIGIO}); });
    return {doc, F, pagine};
  }
  const col = c => PDFLib.rgb(...c);
  async function crea(blocchi, pie, titolo, autore) {
    const {doc, F, pagine} = await impagina(blocchi, pie), [fondo] = await doc.embedPdf(carta), H = fondo.height;
    for (const p of pagine) {
      const g = doc.addPage([fondo.width, H]); g.drawPage(fondo, {x:0, y:0});
      for (const o of p) if (o.k === 't') { if (o.s) g.drawText(o.s, {x:o.x, y:H - o.y, size:o.z, font:F[o.f], color:col(o.c)}); }
        else if (o.k === 'l') g.drawLine({start:{x:o.x1, y:H - o.y}, end:{x:o.x2, y:H - o.y}, thickness:o.w, color:col(NAVY)});
        else g.drawLine({start:{x:o.x, y:H - o.y1}, end:{x:o.x, y:H - o.y2}, thickness:o.w, color:col(NAVY)});
    }
    doc.setTitle(titolo || 'Referto'); if (autore) doc.setAuthor(autore); doc.setCreator('MyAmbu'); doc.setLanguage('it-IT');
    return new Blob([await doc.save()], {type:'application/pdf'});
  }
  const e = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])), css = c => `rgb(${c.map(v => Math.round(v * 255))})`;
  async function anteprima(blocchi, pie) {
    const {pagine} = await impagina(blocchi, pie);
    return pagine.map((p, j) => `<svg class="foglio" viewBox="0 0 595.3 841.9" role="img" aria-label="Anteprima pagina ${j + 1}"><image href="${sfondo}" width="595.3" height="841.9"/>${p.map(o => o.k === 't' ? `<text x="${o.x.toFixed(1)}" y="${o.y.toFixed(1)}" class="f${o.f}" font-size="${o.z}" fill="${css(o.c)}" xml:space="preserve">${e(o.s)}</text>` : o.k === 'l' ? `<path d="M${o.x1} ${o.y}H${o.x2}" stroke="${css(NAVY)}" stroke-width="${o.w}"/>` : `<path d="M${o.x} ${o.y1}V${o.y2}" stroke="${css(NAVY)}" stroke-width="${o.w}"/>`).join('')}</svg>`).join('');
  }
  return {crea, anteprima, imposta, converti, pronta: () => !!carta};
})();
