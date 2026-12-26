'use strict';
/* Promemoria di sicurezza: insieme volutamente ristretto, non sostituisce RCP e banche dati. */
const RX = {tript:/triptan/i, induttori:/carbamazepina|fenitoina|fenobarbital|primidone/i, doac:/apixaban|rivaroxaban|edoxaban|dabigatran/i, vpa:/valpro/i, tpm:/topiramato/i, ltg:/lamotrigina/i, sodio:/oxcarbazepina|eslicarbazepina|carbamazepina/i, co:/estroprogestin|etinilestradiolo|contraccettiv|pillola/i};
function eta(n, al) { if (!n) return null; const a = new Date(n + 'T12:00'), b = al ? new Date(al + 'T12:00') : new Date(); let e = b.getFullYear() - a.getFullYear(); if (b.getMonth() < a.getMonth() || (b.getMonth() === a.getMonth() && b.getDate() < a.getDate())) e--; return e; }
function avvisi(p, lista) {
  const out = [], att = lista.filter(x => x.azione !== 'sospendi' && x.farmaco), nomi = att.map(x => x.farmaco), ha = r => nomi.some(n => r.test(n)), e = eta(p.nascita), fertile = p.sesso === 'F' && (e === null || (e >= 12 && e <= 55));
  const storia = [p.avvisi, p.allergie, (p.anamnesi || {}).remota, ...(p.problemi || []).filter(x => x.stato !== 'risolto').map(x => x.testo)].join(' ').toLowerCase();
  const add = (liv, t) => out.push([liv, t]);
  const all = (p.allergie || '').toLowerCase();
  for (const n of nomi) if (all && n.toLowerCase().split(/[\s/]+/).some(w => w.length > 4 && w !== 'acido' && all.includes(w))) add(2, `${n}: segnalato nel campo allergie e intolleranze.`);
  const visti = {}; nomi.forEach(n => { const k = n.toLowerCase().trim(); visti[k] = (visti[k] || 0) + 1; });
  Object.keys(visti).filter(k => visti[k] > 1).forEach(k => add(1, `${k[0].toUpperCase() + k.slice(1)} è presente due volte in elenco.`));
  if (ha(RX.vpa) && fertile) add(2, 'Valproato in donna in età fertile: controindicato salvo Programma di Prevenzione delle Gravidanze (test negativo, contraccezione efficace, modulo annuale di accettazione del rischio). Controindicato in gravidanza nell’emicrania.');
  if (ha(RX.vpa) && p.sesso === 'M' && (e === null || e >= 14)) add(1, 'Valproato in paziente di sesso maschile: informare sul possibile rischio di disturbi del neurosviluppo nei figli se assunto nei 3 mesi prima del concepimento.');
  if (ha(RX.tpm) && fertile) add(2, 'Topiramato in donna in età fertile: programma di prevenzione della gravidanza, contraccezione altamente efficace e rivalutazione annuale. Può ridurre l’efficacia dei contraccettivi ormonali.');
  if (ha(RX.ltg) && ha(RX.vpa)) add(2, 'Lamotrigina con valproato: dimezzare la titolazione della lamotrigina (rischio di SJS/TEN).');
  if (ha(RX.induttori) && ha(RX.doac)) add(2, 'Induttore enzimatico con DOAC: possibile riduzione dell’effetto anticoagulante, associazione da evitare.');
  if (ha(/carbamazepina|oxcarbazepina|eslicarbazepina|fenitoina|fenobarbital|perampanel|cenobamato/i) && fertile) add(1, 'Possibile riduzione dell’efficacia dei contraccettivi ormonali: verificare il metodo in uso.');
  if (ha(RX.ltg) && (ha(RX.co) || RX.co.test(storia))) add(1, 'Estroprogestinici: riducono i livelli di lamotrigina. Verificare la dose.');
  if (ha(RX.sodio)) add(1, 'Carbamazepina, oxcarbazepina ed eslicarbazepina: controllo della sodiemia, soprattutto in anziani o con diuretici.');
  if (new Set(nomi.filter(n => RX.tript.test(n)).map(n => n.toLowerCase().split(' ')[0])).size > 1) add(2, 'Due triptani diversi in elenco: non assumere entrambi nelle 24 ore.');
  if (ha(RX.tript) && /ictus|stroke|\btia\b|attacco ischemico|infarto|cardiopatia ischemica|angina|coronaropat|arteriopatia/.test(storia)) add(2, 'Triptano con anamnesi vascolare: controindicato in cardiopatia ischemica, ictus/TIA e arteriopatia periferica.');
  if (ha(/rizatriptan/i) && ha(/propranololo/i)) add(2, 'Rizatriptan con propranololo: usare la dose da 5 mg, a distanza di almeno 2 ore dal propranololo.');
  if (ha(/propranololo|metoprololo/i) && /asma|bpco|blocco av|bradicardia/.test(storia)) add(2, 'Beta-bloccante con asma, BPCO o disturbo di conduzione in anamnesi.');
  if (ha(/flunarizina/i) && /parkinson|depress/.test(storia)) add(2, 'Flunarizina: controindicata in parkinsonismo e depressione.');
  if (ha(/metoclopramide|aloperidolo/i) && /parkinson|corpi di lewy/.test(storia)) add(2, 'Antidopaminergico in parkinsonismo: evitare, preferire domperidone con controllo del QT.');
  if (ha(/levetiracetam|perampanel/i) && /depress|psicosi|psicotic|bipolar|suicid|aggressiv/.test(storia)) add(1, 'Levetiracetam o perampanel con comorbidità psichiatrica: monitorare umore e irritabilità.');
  if (ha(/amitriptilina/i) && (e >= 65 || /glaucoma|qt lungo|ritenzione urinaria|ipertrofia prostatica/.test(storia))) add(1, 'Amitriptilina: carico anticolinergico, valutare età, glaucoma, ritenzione urinaria e QT.');
  if (ha(RX.vpa) && ha(/meropenem|imipenem|ertapenem/i)) add(2, 'Valproato con carbapenemi: caduta dei livelli di valproato, evitare.');
  if (ha(/clopidogrel/i) && ha(/omeprazolo|esomeprazolo/i)) add(1, 'Clopidogrel con omeprazolo/esomeprazolo: preferire pantoprazolo.');
  if (ha(RX.doac) && ha(/acido acetilsalicilico|clopidogrel|ticagrelor/i)) add(1, 'Anticoagulante con antiaggregante: confermare indicazione e durata.');
  return out.sort((a, b) => b[0] - a[0]);
}
function avvisiDiario(p) {
  const u = (p.diario || []).filter(d => d.tipo === 'cefalea').sort((a, b) => b.mese.localeCompare(a.mese)).slice(0, 3), out = [];
  if (u.length === 3) {
    if (u.every(d => +d.giorni >= 15)) out.push([1, 'Almeno 15 giorni di cefalea/mese negli ultimi 3 mesi registrati: valutare i criteri di emicrania cronica (ICHD-3).']);
    if (u.every(d => +d.giorni >= 15 && (+d.triptani >= 10 || +d.fans >= 15))) out.push([2, 'Uso eccessivo di sintomatici negli ultimi 3 mesi registrati: valutare cefalea da uso eccessivo di farmaci (ICHD-3).']);
  }
  return out;
}
/* Codice fiscale */
function leggiCF(cf) {
  cf = (cf || '').toUpperCase().replace(/\s/g, ''); if (!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(cf)) return null;
  const D = [1,0,5,7,9,13,15,17,19,21,2,4,18,20,11,3,6,8,12,14,16,10,22,25,24,23]; let s = 0;
  for (let i = 0; i < 15; i++) { const c = cf[i], v = /\d/.test(c) ? +c : c.charCodeAt(0) - 65; s += i % 2 ? v : D[v]; }
  const n = x => [...x].map(c => /\d/.test(c) ? c : 'LMNPQRSTUV'.indexOf(c)).join('');
  let g = +n(cf.slice(9, 11)); const sesso = g > 40 ? 'F' : 'M'; if (g > 40) g -= 40;
  const yy = +n(cf.slice(6, 8)), ora = new Date().getFullYear(), a = 2000 + yy > ora ? 1900 + yy : 2000 + yy, m = 'ABCDEHLMPRST'.indexOf(cf[8]) + 1;
  return {valido: String.fromCharCode(65 + s % 26) === cf[15], sesso, nascita: `${a}-${String(m).padStart(2, '0')}-${String(g).padStart(2, '0')}`};
}
