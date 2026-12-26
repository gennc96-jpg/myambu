'use strict';
/* Archivio locale cifrato.
   Una chiave casuale (DEK, AES-256-GCM) cifra ogni record e ogni allegato.
   La DEK è salvata due volte, avvolta da una chiave derivata dalla password
   e da una derivata dal codice di recupero (PBKDF2-SHA256, 600.000 iterazioni). */
const Store = (() => {
  const ITER = 600000, enc = new TextEncoder(), dec = new TextDecoder();
  let db = null, dek = null;
  const b64 = u => { let s = ''; u = new Uint8Array(u); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const rnd = n => crypto.getRandomValues(new Uint8Array(n));
  const uid = () => b64(rnd(12)).replace(/[+/=]/g, 'x');
  const prom = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const fine = tx => new Promise((ok, ko) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => ko(tx.error || new Error('Scrittura interrotta')); });

  async function apri() {
    if (db) return;
    const r = indexedDB.open('myambu', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('meta'); r.result.createObjectStore('rec', {keyPath:'id'}); r.result.createObjectStore('file', {keyPath:'id'}); };
    db = await prom(r);
  }
  const meta = k => prom(db.transaction('meta').objectStore('meta').get(k));
  async function setMeta(k, v) { const t = db.transaction('meta', 'readwrite'); t.objectStore('meta').put(v, k); await fine(t); }

  const normCodice = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  async function kek(segreto, salt, iter) {
    const k = await crypto.subtle.importKey('raw', enc.encode(segreto.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2', hash:'SHA-256', salt, iterations:iter}, k, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
  }
  async function avvolgi(raw, segreto) {
    const salt = rnd(16), iv = rnd(12), k = await kek(segreto, salt, ITER);
    return {salt:b64(salt), iv:b64(iv), iter:ITER, ct:b64(await crypto.subtle.encrypt({name:'AES-GCM', iv}, k, raw))};
  }
  async function svolgi(w, segreto) {
    const k = await kek(segreto, un64(w.salt), w.iter);
    return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM', iv:un64(w.iv)}, k, un64(w.ct)));
  }
  // prova la password, poi il codice di recupero; null se nessuno dei due è corretto
  async function rawDa(chiavi, segreto) {
    try { return await svolgi(chiavi.pw, segreto); } catch {}
    const c = normCodice(segreto);
    if (c.length === 24) try { return await svolgi(chiavi.rec, c); } catch {}
    return null;
  }
  const importa = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt','decrypt']);
  function nuovoCodice() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 simboli, 24 caratteri = 120 bit
    return [...rnd(24)].map(x => A[x & 31]).join('').match(/.{4}/g).join('-');
  }
  async function crea(password) {
    const raw = rnd(32), codice = nuovoCodice();
    const chiavi = {pw: await avvolgi(raw, password), rec: await avvolgi(raw, normCodice(codice))};
    await setMeta('chiavi', chiavi); dek = await importa(raw); return codice;
  }
  async function sblocca(segreto) { const raw = await rawDa(await meta('chiavi'), segreto); if (!raw) return false; dek = await importa(raw); return true; }
  async function cambiaPassword(vecchia, nuova) {
    const ch = await meta('chiavi'), raw = await rawDa(ch, vecchia); if (!raw) return null;
    const codice = nuovoCodice();
    await setMeta('chiavi', {pw: await avvolgi(raw, nuova), rec: await avvolgi(raw, normCodice(codice))}); return codice;
  }
  // l'id è legato al contenuto (AAD): un record non può essere scambiato con un altro
  async function cifra(id, bytes, k = dek) { const iv = rnd(12); return {iv, ct: await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:enc.encode(id)}, k, bytes)}; }
  const decifra = (id, r, k = dek) => crypto.subtle.decrypt({name:'AES-GCM', iv:r.iv, additionalData:enc.encode(id)}, k, r.ct);

  async function salva(o) {
    if (!dek) throw new Error('Archivio bloccato');
    const c = await cifra(o.id, enc.encode(JSON.stringify(o)));
    const t = db.transaction('rec', 'readwrite'); t.objectStore('rec').put({id:o.id, ...c}); await fine(t);
  }
  async function elimina(ids, fileIds = []) { const t = db.transaction(['rec','file'], 'readwrite'); ids.forEach(i => t.objectStore('rec').delete(i)); fileIds.forEach(i => t.objectStore('file').delete(i)); await fine(t); }
  async function tutti() {
    const rows = await prom(db.transaction('rec').objectStore('rec').getAll());
    return Promise.all(rows.map(async r => JSON.parse(dec.decode(await decifra(r.id, r)))));
  }
  async function salvaFile(id, buf) { const c = await cifra(id, buf); const t = db.transaction('file', 'readwrite'); t.objectStore('file').put({id, ...c}); await fine(t); }
  async function leggiFile(id) { const r = await prom(db.transaction('file').objectStore('file').get(id)); return r ? decifra(id, r) : null; }

  /* Backup: "MYAMBU1\n" + lunghezza indice (4 byte) + indice JSON + blocchi già cifrati.
     Leggibile solo con la password o il codice di recupero in uso al momento del backup. */
  const MAGIC = 'MYAMBU1\n';
  async function backup() {
    const t = db.transaction(['meta','rec','file']);
    const [chiavi, rec, file] = await Promise.all([prom(t.objectStore('meta').get('chiavi')), prom(t.objectStore('rec').getAll()), prom(t.objectStore('file').getAll())]);
    const voci = [], pezzi = [];
    for (const [s, righe] of [['rec', rec], ['file', file]]) for (const r of righe) { voci.push([s, r.id, b64(r.iv), r.ct.byteLength]); pezzi.push(r.ct); }
    const idx = enc.encode(JSON.stringify({versione:1, creato:new Date().toISOString(), chiavi, voci})), len = new Uint8Array(4);
    new DataView(len.buffer).setUint32(0, idx.length);
    return new Blob([MAGIC, len, idx, ...pezzi], {type:'application/octet-stream'});
  }
  // Verifica e decifra tutto PRIMA di toccare l'archivio esistente.
  async function ripristina(blob, segreto) {
    const buf = await blob.arrayBuffer();
    if (buf.byteLength < 12 || dec.decode(buf.slice(0, 8)) !== MAGIC) throw new Error('Il file scelto non è un backup di MyAmbu.');
    const n = new DataView(buf).getUint32(8); let idx;
    try { idx = JSON.parse(dec.decode(buf.slice(12, 12 + n))); } catch { throw new Error('Il backup è danneggiato o incompleto.'); }
    const raw = await rawDa(idx.chiavi, segreto);
    if (!raw) throw new Error('Password o codice di recupero non corretti per questo backup.');
    const k = await importa(raw), righe = []; let p = 12 + n;
    try { for (const [s, id, iv, l] of idx.voci) { const r = {id, iv:un64(iv), ct:buf.slice(p, p + l)}; p += l; await decifra(id, r, k); righe.push([s, r]); } }
    catch { throw new Error('Il backup è danneggiato o incompleto. I dati presenti non sono stati modificati.'); }
    const t = db.transaction(['meta','rec','file'], 'readwrite');
    t.objectStore('rec').clear(); t.objectStore('file').clear(); t.objectStore('meta').put(idx.chiavi, 'chiavi');
    righe.forEach(([s, r]) => t.objectStore(s).put(r)); await fine(t); dek = k;
    return idx;
  }
  return {apri, uid, crea, sblocca, blocca: () => { dek = null; }, cambiaPassword, salva, elimina, tutti, salvaFile, leggiFile, backup, ripristina,
          esiste: async () => !!(await meta('chiavi')), aperto: () => !!dek};
})();
