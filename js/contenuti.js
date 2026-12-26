'use strict';
/* Contenuti clinici iniziali. Tutto è modificabile dall'app (Farmaci, Frasi). */
const SEZIONI = [
 ['motivo','Motivo della visita'],['familiare','Anamnesi familiare'],['fisiologica','Anamnesi fisiologica'],['remota','Anamnesi patologica remota'],
 ['farmacologica','Terapia in atto alla visita'],['prossima','Anamnesi patologica prossima'],['esami','Esami in visione'],['eog','Esame obiettivo generale'],
 ['eon','Esame obiettivo neurologico'],['scale','Scale e punteggi'],['diagnosi','Diagnosi'],['conclusioni','Conclusioni'],['terapia','Terapia consigliata'],
 ['accertamenti','Accertamenti richiesti'],['indicazioni','Indicazioni e counselling'],['controllo','Prossimo controllo']];
const GRUPPI = [['Anamnesi',['motivo','familiare','fisiologica','remota','farmacologica','prossima']],['Esami',['esami','eog','eon','scale']],['Conclusioni',['diagnosi','conclusioni','terapia','accertamenti','indicazioni','controllo']]];

const EON = [
 ['Stato mentale','Vigile, orientato/a nei tre domini, collaborante. Eloquio fluente, comprensione e denominazione conservate.'],
 ['Nervi cranici','Campo visivo integro al confronto. Pupille isocoriche, isocicliche, normoreagenti alla luce. Motilità oculare estrinseca conservata, non nistagmo né diplopia. Sensibilità facciale conservata, mimica simmetrica. Lingua protrusa in asse, palato normoelevato.'],
 ['Motilità','Non slivellamento alle prove antigravitarie (Mingazzini I e II). Forza conservata ai quattro arti (MRC 5/5). Tono e trofismo nella norma.'],
 ['Riflessi','ROT normoelicitabili e simmetrici. Riflesso cutaneo-plantare in flessione bilateralmente.'],
 ['Sensibilità','Sensibilità tattile, dolorifica, pallestesica e propriocettiva conservata.'],
 ['Coordinazione','Prove indice-naso e calcagno-ginocchio eseguite correttamente bilateralmente. Non dismetria né adiadococinesia.'],
 ['Stazione e marcia','Romberg negativo. Marcia autonoma, a base normale, possibile in tandem, su punte e talloni.'],
 ['Segni extrapiramidali','Non tremore, rigidità né bradicinesia. Pull test negativo.'],
 ['Segni meningei','Assenti rigor nucalis, segno di Kernig e di Brudzinski.'],
 ['Fundus oculi','Papille ottiche a margini netti bilateralmente.']];
const EOG = [['Condizioni generali','Condizioni generali buone. Cute normoirrorata, non edemi declivi.'],['Cardiovascolare','Toni cardiaci validi e ritmici, pause apparentemente libere. Non soffi carotidei udibili.'],['Parametri','PA ___/___ mmHg, FC ___ bpm ritmica, peso ___ kg, altezza ___ cm.']];

/* Voci "quali": elementi che le misure di qualità AAN chiedono di documentare per patologia. */
const MODELLI = {
 generica:{nome:'Visita neurologica', s:{}, quali:[]},
 controllo:{nome:'Visita di controllo', s:{prossima:'Dall’ultima visita: ___\nAderenza alla terapia: ___\nTollerabilità ed effetti avversi: ___'}, quali:['Aderenza e tollerabilità verificate','Interazioni farmacologiche riviste']},
 cefalea:{nome:'Cefalea', s:{prossima:'Esordio a ___ anni.\nFrequenza: ___ giorni di cefalea/mese, di cui ___ con caratteristiche emicraniche.\nDurata dell’attacco: ___ ore. Sede ___, qualità ___, intensità ___/10, peggioramento con attività fisica ___.\nSintomi associati: nausea/vomito ___, fotofobia ___, fonofobia ___, osmofobia ___, segni autonomici cranici ___.\nAura: ___\nFattori scatenanti: ___\nTrattamento acuto: ___, risposta a 2 ore ___, ___ giorni/mese di assunzione.\nProfilassi precedenti (farmaco, dose, durata, esito): ___\nRed flags (SNNOOP10): ___'},
  quali:['Red flags SNNOOP10 valutate','Giorni/mese di uso di sintomatici quantificati (MOH)','Disabilità misurata (MIDAS o HIT-6)','Stile di vita e fattori scatenanti discussi','Diario della cefalea consegnato','Contraccezione e desiderio di gravidanza discussi','Rischio vascolare valutato (triptani, estroprogestinici con aura)']},
 epilessia:{nome:'Epilessia', s:{prossima:'Esordio a ___ anni.\nSemeiologia per tipo di crisi (ILAE):\n1) ___, frequenza ___, ultima il ___\n2) ___, frequenza ___, ultima il ___\nCrisi tonico-cloniche bilaterali nell’ultimo anno: ___\nStati epilettici pregressi: ___\nFattori precipitanti (deprivazione di sonno, luce, mancata assunzione, alcol): ___\nEziologia: ___\nASM precedenti (dose massima, esito): ___\nEffetti avversi: ___\nUmore, sonno, funzioni cognitive: ___'},
  quali:['Frequenza documentata per ciascun tipo di crisi','Data dell’ultima crisi','Eziologia o sindrome aggiornata','Effetti avversi degli ASM indagati','Idoneità alla guida discussa','Contraccezione, gravidanza e acido folico discussi','SUDEP e sicurezza domestica discussi','Piano di emergenza e farmaco rescue','Screening di ansia e depressione','Candidabilità a centro di riferimento se farmacoresistenza']},
 stroke:{nome:'Follow-up cerebrovascolare', s:{prossima:'Evento: ___ (ischemico/emorragico/TIA) in data ___.\nSede e territorio: ___. NIHSS all’ingresso ___, alla dimissione ___.\nTrattamento acuto (trombolisi/trombectomia): ___\nEziologia (TOAST): ___\nDecorso successivo, recidive: ___\nRiabilitazione in corso: ___\nAutonomia: mRS pre-evento ___, attuale ___.\nFattori di rischio: ipertensione ___, FA ___, diabete ___, dislipidemia ___, fumo ___, OSAS ___.\nPA domiciliare media ___; LDL ___ mg/dL; HbA1c ___%.'},
  quali:['mRS attuale','Antitrombotico: indicazione e durata definite','Target pressorio verificato','LDL verificato','Ricerca di FA completata','Fumo e stile di vita discussi','Disfagia, umore e cognizione valutati','Educazione su segni di allarme e 112']},
 cognitivo:{nome:'Disturbo cognitivo', s:{prossima:'Informatore: ___\nEsordio e decorso (insidioso/subacuto/a gradini): ___\nMemoria episodica: ___\nLinguaggio: ___\nFunzioni esecutive e visuospaziali: ___\nComportamento, umore, allucinazioni: ___\nSonno (RBD): ___\nAutonomia: ADL ___/6, IADL ___/8.\nFarmaci ad azione anticolinergica o sedativa: ___'},
  quali:['Test di screening cognitivo con punteggio corretto','Autonomie (ADL/IADL)','Cause reversibili (B12, TSH, imaging)','Sintomi neuropsichiatrici','Sicurezza domestica e guida','Supporto al caregiver']},
 parkinson:{nome:'Disordini del movimento', s:{prossima:'Esordio: ___, lato ___, sintomo d’esordio ___.\nBradicinesia ___, tremore ___, rigidità ___, instabilità/cadute ___.\nFluttuazioni motorie: wearing-off ___, tempo off ___ ore/die. Discinesie ___.\nSintomi non motori: iposmia ___, RBD ___, stipsi ___, ipotensione ortostatica ___, umore ___, allucinazioni ___.\nDisturbo del controllo degli impulsi: ___\nRisposta alla levodopa: ___'},
  quali:['Complicanze motorie correlate ai farmaci','Cadute','Sintomi non motori','Disturbo del controllo degli impulsi','Psicosi e umore','Riabilitazione ed esercizio']},
 neuropatia:{nome:'Neuropatia e dolore neuropatico', s:{prossima:'Esordio e decorso: ___\nDistribuzione: ___\nSintomi positivi e negativi: ___\nDolore: ___/10, andamento ___\nIpostenia: ___\nDisautonomia: ___\nFattori di rischio (diabete, alcol, B12, chemioterapia, familiarità): ___'},
  quali:['DN4','Cause trattabili indagate (glicemia/HbA1c, B12, SPEP con immunofissazione)','ENG/EMG','Cura del piede e prevenzione delle cadute']},
 sm:{nome:'Sclerosi multipla', s:{prossima:'Esordio: ___. Decorso: ___.\nRicadute dall’ultima visita: ___\nProgressione indipendente dalle ricadute: ___\nDMT attuale: ___ dal ___; precedenti ___.\nSintomi: fatica ___, spasticità ___, sfinteri ___, cammino ___, umore ___.\nUltima RM: ___, nuove lesioni T2/Gd+ ___.'},
  quali:['EDSS','Ricadute e attività RM','Monitoraggio di sicurezza della DMT','Vaccinazioni','Contraccezione e gravidanza','Sintomi (fatica, sfinteri, spasticità, umore)']},
 vertigine:{nome:'Vertigine', s:{prossima:'Tipologia temporale (TiTrATE): acuta/episodica spontanea/episodica scatenata/cronica: ___\nDurata: ___. Trigger: ___\nSintomi uditivi: ___\nSintomi neurologici associati: ___\nCefalea/emicrania: ___\nFattori di rischio vascolare: ___', eon:'Nistagmo spontaneo ___, in sguardo laterale ___. HINTS (se vertigine continua in atto): head impulse ___, skew ___. Dix-Hallpike ___, supine roll ___.'}, quali:['HINTS se vertigine continua con nistagmo','Manovre posizionali','Deambulazione valutata']}};

const DIAGNOSI = ['Emicrania senza aura','Emicrania con aura','Emicrania cronica','Cefalea da uso eccessivo di farmaci','Cefalea di tipo tensivo episodica frequente','Cefalea di tipo tensivo cronica','Cefalea a grappolo episodica','Cefalea a grappolo cronica','Nevralgia del trigemino','Ipertensione intracranica idiopatica','Arterite a cellule giganti','Epilessia focale','Epilessia focale farmacoresistente','Epilessia generalizzata idiopatica','Epilessia mioclonica giovanile','Epilessia con assenze giovanili','Epilessia con mioclonie palpebrali','Epilessia del lobo temporale','Prima crisi epilettica non provocata','Crisi epilettica sintomatica acuta','Crisi funzionali (psicogene non epilettiche)','Sincope','Esiti di ictus ischemico','Attacco ischemico transitorio','Esiti di emorragia cerebrale intraparenchimale','Stenosi carotidea asintomatica','Vasculopatia cerebrale cronica','Forame ovale pervio','Malattia di Parkinson','Parkinsonismo atipico','Tremore essenziale','Sindrome delle gambe senza riposo','Distonia focale','Mild cognitive impairment','Malattia di Alzheimer','Demenza vascolare','Demenza a corpi di Lewy','Demenza frontotemporale','Sclerosi multipla recidivante-remittente','Sclerosi multipla progressiva','Polineuropatia sensitivo-motoria','Polineuropatia diabetica','Neuropatia delle piccole fibre','Sindrome del tunnel carpale','Radicolopatia cervicale','Radicolopatia lombosacrale','Paralisi del nervo facciale','Miastenia gravis','Vertigine posizionale parossistica benigna','Emicrania vestibolare','Neuronite vestibolare','Insonnia cronica','Amnesia globale transitoria'];
const ACCERTAMENTI = ['RM encefalo senza mdc','RM encefalo con e senza mdc','RM encefalo con protocollo epilessia (HARNESS-MRI)','Angio-RM intracranica','Angio-RM venosa','TC encefalo senza mdc','Angio-TC tronchi sovra-aortici e circolo intracranico','RM rachide cervicale','RM rachide lombosacrale','EEG standard','EEG dopo deprivazione di sonno','Video-EEG prolungato','EEG dinamico 24 ore','ENG/EMG arti superiori','ENG/EMG arti inferiori','Ecocolordoppler TSA','Doppler transcranico con test alle microbolle','ECG','ECG Holter 24 ore','Ecocardiogramma transtoracico','Potenziali evocati visivi','Potenziali evocati somatosensoriali','Test neuropsicologici','PET cerebrale con FDG','SPECT cerebrale con DaTSCAN','Polisonnografia','Visita oculistica con fundus oculi e campo visivo','Emocromo, funzione renale ed epatica, elettroliti','VES e PCR','Glicemia, HbA1c, profilo lipidico','Vitamina B12, folati, omocisteina','TSH, FT4','Elettroforesi proteica con immunofissazione','Dosaggio plasmatico ASM a valle','25-OH vitamina D','CPK'];
const CONTROLLI = [['1 mese',1],['3 mesi',3],['6 mesi',6],['12 mesi',12]];

/* nome | formulazione | posologia abituale | categoria. Punti di partenza da verificare su RCP. */
const FARMACI0 = `
Levetiracetam|cpr 500 mg|1 cpr ogni 12 ore|Anticrisi
Lacosamide|cpr 50 mg|1 cpr ogni 12 ore per 7 giorni, poi 100 mg ogni 12 ore|Anticrisi
Lamotrigina|cpr 25 mg|25 mg/die per 14 giorni, poi 50 mg/die per 14 giorni, poi incrementi di 50 mg ogni 1-2 settimane fino a 100 mg ogni 12 ore. Sospendere e contattare il medico in caso di rash|Anticrisi
Brivaracetam|cpr 50 mg|1 cpr ogni 12 ore|Anticrisi
Cenobamato|cpr 12,5 mg|12,5 mg/die per 14 giorni, poi 25 mg/die per 14 giorni, poi 50 mg/die per 14 giorni, poi incrementi di 50 mg ogni 14 giorni fino a 200 mg/die|Anticrisi
Carbamazepina|cpr RP 200 mg|1 cpr ogni 12 ore|Anticrisi
Oxcarbazepina|cpr 300 mg|1 cpr ogni 12 ore|Anticrisi
Eslicarbazepina|cpr 400 mg|1 cpr/die per 7-14 giorni, poi 800 mg/die|Anticrisi
Acido valproico|cpr RP 500 mg|1 cpr ogni 12 ore|Anticrisi
Etosuccimide|cps 250 mg|1 cps ogni 12 ore|Anticrisi
Zonisamide|cps 25 mg|25 mg ogni 12 ore per 7 giorni, poi 50 mg ogni 12 ore|Anticrisi
Perampanel|cpr 2 mg|1 cpr la sera, incrementi di 2 mg ogni 2 settimane fino a 4-8 mg|Anticrisi
Clobazam|cpr 10 mg|1 cpr la sera|Anticrisi
Midazolam oromucosale|sol. 10 mg|1 siringa preriempita in caso di crisi convulsiva di durata superiore a 5 minuti; allertare il 112|Anticrisi
Acido folico|cpr 5 mg|1 cpr/die|Anticrisi
Topiramato|cpr 25 mg|25 mg la sera per 7 giorni, poi incrementi di 25 mg/settimana fino a 50 mg ogni 12 ore|Cefalee
Amitriptilina|gtt 40 mg/ml|5 gtt (10 mg) la sera, incrementi graduali fino a 12 gtt (circa 25 mg)|Cefalee
Propranololo|cpr 40 mg|1/2 cpr ogni 12 ore per 7 giorni, poi 1 cpr ogni 12 ore|Cefalee
Metoprololo|cpr 100 mg|1/2 cpr al mattino per 7 giorni, poi 1 cpr/die|Cefalee
Candesartan|cpr 8 mg|1 cpr/die per 14 giorni, poi 16 mg/die|Cefalee
Flunarizina|cps 5 mg|1 cps la sera, cicli di massimo 6 mesi|Cefalee
Erenumab|penna 70 mg|1 iniezione s.c. ogni 28 giorni|Cefalee
Galcanezumab|penna 120 mg|240 mg s.c. alla prima somministrazione, poi 120 mg ogni mese|Cefalee
Fremanezumab|penna 225 mg|1 iniezione s.c. ogni mese|Cefalee
Eptinezumab|fl. 100 mg|100 mg e.v. ogni 12 settimane|Cefalee
Atogepant|cpr 60 mg|1 cpr/die|Cefalee
Rimegepant|liof. orale 75 mg|1 liofilizzato all’occorrenza, massimo 1 al giorno|Cefalee
Sumatriptan|cpr 50 mg|1 cpr all’esordio del dolore, ripetibile dopo almeno 2 ore; massimo 9 giorni/mese|Cefalee
Sumatriptan s.c.|penna 6 mg|1 iniezione all’esordio dell’attacco, massimo 2 nelle 24 ore|Cefalee
Rizatriptan|cpr orodisp. 10 mg|1 cpr all’esordio del dolore, ripetibile dopo almeno 2 ore; massimo 9 giorni/mese|Cefalee
Eletriptan|cpr 40 mg|1 cpr all’esordio del dolore, ripetibile dopo almeno 2 ore; massimo 9 giorni/mese|Cefalee
Almotriptan|cpr 12,5 mg|1 cpr all’esordio del dolore, ripetibile dopo almeno 2 ore; massimo 9 giorni/mese|Cefalee
Frovatriptan|cpr 2,5 mg|1 cpr all’esordio del dolore, ripetibile dopo almeno 2 ore; massimo 9 giorni/mese|Cefalee
Ketoprofene|bust. 80 mg|1 bustina a stomaco pieno all’occorrenza; massimo 14 giorni/mese|Cefalee
Ibuprofene|cpr 600 mg|1 cpr a stomaco pieno all’occorrenza; massimo 14 giorni/mese|Cefalee
Metoclopramide|cpr 10 mg|1 cpr all’occorrenza per nausea, massimo 3 al giorno per non oltre 5 giorni|Cefalee
Indometacina|cps 25 mg|1 cps ogni 8 ore a stomaco pieno, con gastroprotezione|Cefalee
Verapamil|cpr 80 mg|1 cpr ogni 8 ore, con ECG prima degli incrementi|Cefalee
Ossigeno 100%|maschera con reservoir|12-15 L/min per 15-20 minuti all’esordio dell’attacco|Cefalee
Acido acetilsalicilico|cpr gastroprotetta 100 mg|1 cpr/die dopo pranzo|Vascolare
Clopidogrel|cpr 75 mg|1 cpr/die|Vascolare
Ticagrelor|cpr 90 mg|1 cpr ogni 12 ore|Vascolare
Apixaban|cpr 5 mg|1 cpr ogni 12 ore|Vascolare
Dabigatran|cps 150 mg|1 cps ogni 12 ore|Vascolare
Rivaroxaban|cpr 20 mg|1 cpr/die durante il pasto|Vascolare
Edoxaban|cpr 60 mg|1 cpr/die|Vascolare
Atorvastatina|cpr 40 mg|1 cpr la sera|Vascolare
Rosuvastatina|cpr 20 mg|1 cpr la sera|Vascolare
Ezetimibe|cpr 10 mg|1 cpr/die|Vascolare
Pantoprazolo|cpr 20 mg|1 cpr al mattino a digiuno|Vascolare
Levodopa/benserazide|cpr 100+25 mg|1/2 cpr tre volte al giorno, lontano dai pasti proteici, poi 1 cpr tre volte al giorno|Movimento
Levodopa/carbidopa|cpr 100+25 mg|1/2 cpr tre volte al giorno, lontano dai pasti proteici, poi 1 cpr tre volte al giorno|Movimento
Pramipexolo RP|cpr 0,26 mg|1 cpr/die, incrementi settimanali|Movimento
Ropinirolo RP|cpr 2 mg|1 cpr/die, incrementi settimanali|Movimento
Rasagilina|cpr 1 mg|1 cpr/die|Movimento
Safinamide|cpr 50 mg|1 cpr/die|Movimento
Opicapone|cps 50 mg|1 cps/die prima di dormire, ad almeno 1 ora dalla levodopa|Movimento
Donepezil|cpr 5 mg|1 cpr la sera per almeno 4 settimane, poi 10 mg|Cognitivo e umore
Rivastigmina|cerotto 4,6 mg/24 h|1 cerotto/die per almeno 4 settimane, poi 9,5 mg/24 h|Cognitivo e umore
Memantina|cpr 10 mg|5 mg/die, incrementi settimanali di 5 mg fino a 20 mg/die|Cognitivo e umore
Quetiapina|cpr 25 mg|1/2 cpr la sera|Cognitivo e umore
Sertralina|cpr 50 mg|1/2 cpr/die per 7 giorni, poi 1 cpr/die|Cognitivo e umore
Escitalopram|gtt 20 mg/ml|5 gtt/die per 7 giorni, poi 10 gtt/die (10 mg)|Cognitivo e umore
Duloxetina|cps 30 mg|1 cps/die per 14 giorni, poi 60 mg/die|Dolore neuropatico
Pregabalin|cps 75 mg|1 cps la sera per 7 giorni, poi 1 cps ogni 12 ore|Dolore neuropatico
Gabapentin|cps 300 mg|300 mg/die, incrementi di 300 mg fino a 300 mg ogni 8 ore|Dolore neuropatico
Baclofene|cpr 10 mg|1/2 cpr ogni 8 ore, incrementi graduali|Altro
Prednisone|cpr 25 mg|secondo schema a scalare|Altro
Piridostigmina|cpr 60 mg|1/2 cpr ogni 6-8 ore, incrementi secondo risposta|Altro
Betaistina|cpr 24 mg|1 cpr ogni 12 ore|Altro
Melatonina RP|cpr 2 mg|1 cpr 1-2 ore prima di coricarsi|Altro
Colecalciferolo|gtt 10.000 UI/ml|4 gtt/die (1000 UI)|Altro`.trim().split('\n').map(r => { const [nome, forma, posologia, cat] = r.split('|'); return {nome, forma, posologia, cat}; });
const CATEGORIE = ['Anticrisi','Cefalee','Vascolare','Movimento','Cognitivo e umore','Dolore neuropatico','Altro'];

const FRASI0 = [
 ['fisiologica','Abitudini','Scolarità ___ anni. Professione ___. Lateralità ___. Fumo ___. Alcol ___. Alvo e diuresi regolari. Sonno ___.'],
 ['fisiologica','Donna in età fertile','Menarca a ___ anni, cicli ___. Gravidanze ___. Contraccezione ___.'],
 ['familiare','Non significativa','Anamnesi familiare non significativa per patologie neurologiche.'],
 ['familiare','Familiarità per emicrania','Familiarità per emicrania (___).'],
 ['familiare','Familiarità per epilessia','Familiarità per epilessia (___).'],
 ['remota','Nulla di rilevante','Nega patologie internistiche di rilievo, interventi chirurgici e traumi cranici.'],
 ['remota','Rischio epilettologico','Nato/a a termine da parto eutocico, sviluppo psicomotorio nella norma. Nega convulsioni febbrili, infezioni del SNC, traumi cranici con perdita di coscienza.'],
 ['esami','RM encefalo nella norma','RM encefalo del ___: nella norma.'],
 ['esami','EEG nella norma','EEG del ___: attività di fondo regolare, simmetrica e reagente. Non anomalie epilettiformi né asimmetrie focali.'],
 ['conclusioni','Quadro stabile','Quadro clinico stabile rispetto al controllo precedente. Si conferma la terapia in atto.'],
 ['conclusioni','EON nei limiti','Esame neurologico nei limiti di norma. In assenza di red flags non si ravvisa indicazione a neuroimaging urgente.'],
 ['indicazioni','Epilessia: sicurezza','Assumere la terapia con regolarità, senza sospensioni autonome. Dormire a sufficienza ed evitare gli eccessi alcolici. Evitare nuoto non sorvegliato, bagno in vasca da solo/a, lavori in quota e fonti di calore non protette.'],
 ['indicazioni','Epilessia: guida','Informato/a della normativa vigente su epilessia e idoneità alla guida.'],
 ['indicazioni','Epilessia: cosa fare in caso di crisi','In caso di crisi: posizione laterale di sicurezza, non inserire nulla in bocca, annotare la durata. Chiamare il 112 se la crisi dura più di 5 minuti, se si ripete senza recupero o in caso di trauma.'],
 ['indicazioni','Cefalea: diario e sintomatici','Compilare il diario della cefalea. Limitare i triptani a meno di 10 giorni al mese e i FANS semplici a meno di 15 giorni al mese per prevenire la cefalea da uso eccessivo di farmaci.'],
 ['indicazioni','Cefalea: stile di vita','Regolarità di sonno e pasti, idratazione adeguata, attività aerobica 3 volte/settimana, limitazione di caffeina e alcol.'],
 ['indicazioni','Cefalea: segni di allarme','Recarsi in Pronto Soccorso in caso di cefalea a esordio improvviso e massima intensità, febbre con rigidità nucale, deficit neurologici o alterazione della coscienza.'],
 ['indicazioni','Ictus: segni di allarme','Chiamare immediatamente il 112 in caso di asimmetria del volto, debolezza di un arto, disturbo del linguaggio o della vista a insorgenza improvvisa, anche se regrediti.'],
 ['indicazioni','Prevenzione vascolare','Controllo pressorio domiciliare, astensione dal fumo, dieta mediterranea, attività fisica regolare. Non sospendere la terapia antitrombotica senza consulto medico.'],
 ['indicazioni','Esercizio in Parkinson','Si consiglia attività fisica regolare e ciclo di fisioterapia neurologica.']
].map(([sez, nome, testo]) => ({sez, nome, testo}));

const DOCUMENTI = {
 relazione:['Relazione clinica','Il/La paziente è seguito/a presso il mio ambulatorio per {diagnosi}.\n\n___\n\nTerapia in atto:\n{terapia}'],
 curante:['Lettera al medico curante','Gentile Collega {curante},\nho valutato in data {oggi} il/la Sig./Sig.ra {paziente} per {diagnosi}.\n\n___\n\nTerapia consigliata:\n{terapia}\n\nResto a disposizione per ogni chiarimento.\nCordiali saluti'],
 presenza:['Certificato di presenza','Si certifica che il/la Sig./Sig.ra {paziente}, nato/a il {nascita}, è stato/a presente in data odierna presso il mio ambulatorio dalle ore ___ alle ore ___.\n\nSi rilascia su richiesta dell’interessato/a per gli usi consentiti dalla legge.'],
 certificato:['Certificato medico','Si certifica che il/la Sig./Sig.ra {paziente}, nato/a il {nascita}, è affetto/a da {diagnosi}.\n\n___\n\nSi rilascia su richiesta dell’interessato/a per gli usi consentiti dalla legge.'],
 accertamenti:['Richiesta di accertamenti','Si richiede:\n{accertamenti}\n\nQuesito diagnostico: {diagnosi}'],
 schema:['Schema terapeutico','{terapia}\n\nNon sospendere né modificare la terapia senza aver consultato il medico.'],
 libero:['Documento','']};
