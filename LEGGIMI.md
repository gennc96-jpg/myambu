# MyAmbu

App web installabile su iPad (PWA). HTML, CSS e JavaScript senza fase di build: si pubblica la cartella così com'è su un hosting statico HTTPS.

- `js/store.js`: archivio cifrato, backup e ripristino
- `js/contenuti.js`: modelli di visita, farmaci e frasi iniziali
- `js/scale.js`, `js/regole.js`: scale cliniche, avvisi, codice fiscale
- `js/pdf.js`: impaginazione sulla carta intestata
- `js/app.js`: schermate e azioni
- La carta intestata **non è nel codice**: la carica l'utente dall'app e resta cifrata nel suo archivio. Non aggiungerla mai a questo repository.
- `sw.js`: uso senza rete. **A ogni modifica aumentare `VERSIONE`**, altrimenti l'iPad continua a usare la copia precedente.

L'indirizzo di pubblicazione non va mai cambiato senza un backup: i dati sono legati all'indirizzo.
