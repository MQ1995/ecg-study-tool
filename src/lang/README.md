# Tradurre l'app

`it.txt` è l'originale, `en.txt` la versione inglese. Ogni lingua è un file `<codice>.txt` di **381 righe**: la riga N traduce la riga N. La cartella `lezioni/` funziona allo stesso modo per le lezioni guidate (**1233 righe**). Nessuna riga vuota, nessun a capo dentro un testo.

- Pubblico: studenti di infermieristica e medicina. Frasi semplici e dirette, terminologia medica davvero usata nei manuali e nei reparti di quella lingua (le sigle locali: per esempio AV-Block, FV, RCP/PCR). Mai tradurre parola per parola un termine medico. Il senso clinico deve restare identico all'italiano e all'inglese; destra e sinistra, sopra e sotto, numeri e unità vanno ricontrollati.
- Nomi delle derivazioni degli arti come si usano in quella lingua (I, II, III oppure DI/D1...). Usare gli stessi nomi in tutte le frasi. V1-V6, aVR, aVL, aVF restano uguali. Il tratto PQ/PR va chiamato come si chiama lì. Sigla breve dell'extrasistole ventricolare (al massimo 4 caratteri).
- I nomi dei comandi citati fra virgolette nei testi della guida devono essere identici a quelli dei pulsanti e dei menu.
- Pulsanti, menu ed etichette vanno tenuti corti: il più breve possibile quelli della barra in alto e delle linguette.
- «Cosa succede.» e simili sono titoletti che terminano con il punto (o il segno di fine frase della lingua) e sono seguiti dal testo.
- Le descrizioni delle derivazioni seguono il nome della derivazione e una virgola ("II, from the right arm..."): iniziale minuscola dove ha senso.
- Le chiavi sono le frasi italiane stesse: se ne cambi una in `lezioni.js` o `corso.js`, cambiala uguale in `lezioni/it.txt` e rivedi la stessa riga nelle altre lingue. `\n` è un a capo dentro un'etichetta.
- Conservare `<b>`, `<i>`, `<br>`, `{x}`, `{0}`, il segno + dei poli, i nomi propri, le licenze e le citazioni. Virgolette e decimali secondo l'uso della lingua. Cifre occidentali (0-9) in tutte le lingue.

Controllo: `ZITTO=1 PROVA=1 node src/lang/merge.js` non deve segnalare errori per la lingua; senza `ZITTO` elenca le righe in cui i numeri non coincidono (normale solo per i nomi delle derivazioni). Le strutture anatomiche vanno scritte con il nome d'uso clinico in quella lingua.
