# Tradurre l'app

`it.txt` è l'originale, `en.txt` la versione inglese. Ogni lingua è un file `<codice>.txt` di **368 righe**: la riga N traduce la riga N. Nessuna riga vuota, nessun a capo dentro un testo.

- Pubblico: studenti di infermieristica e medicina. Frasi semplici e dirette, terminologia medica davvero usata nei manuali e nei reparti di quella lingua (le sigle locali: per esempio AV-Block, FV, RCP/PCR). Mai tradurre parola per parola un termine medico. Il senso clinico deve restare identico all'italiano e all'inglese; destra e sinistra, sopra e sotto, numeri e unità vanno ricontrollati.
- Righe 277-279: nomi delle derivazioni degli arti come si usano in quella lingua (I, II, III oppure DI/D1...). Usare gli stessi nomi in tutte le frasi. V1-V6, aVR, aVL, aVF restano uguali. Riga 280: il tratto PQ/PR come si chiama lì; riga 281: sigla breve dell'extrasistole ventricolare (al massimo 4 caratteri).
- I nomi dei comandi citati fra virgolette nelle righe 8, 14, 27, 31, 32 devono essere identici a quelli delle righe 87, 90, 62, 45, 48.
- Righe 36-101: pulsanti ed etichette, da tenere corti. In particolare 38-43, 45-49, 57, 75, 77-80: il più breve possibile.
- Righe 69-73: titoletti che terminano con il punto (o il segno di fine frase della lingua) e sono seguiti dal testo.
- Righe 136-147: seguono il nome della derivazione e una virgola ("II, from the right arm..."): iniziale minuscola dove ha senso.
- Conservare `<b>` e `</b>`, `{x}`, il segno + dei poli, i nomi propri, le licenze e le citazioni. Virgolette e decimali secondo l'uso della lingua (riga 290-291). Cifre occidentali (0-9) in tutte le lingue.
- Righe 299-303: istruzioni e messaggi. Righe 304-307: nomi degli elettrodi degli arti. Righe 308-309: sigle del primo e secondo tono.

Controllo: `ZITTO=1 PROVA=1 node src/lang/merge.js` non deve segnalare errori per la lingua; senza `ZITTO` elenca le righe in cui i numeri non coincidono (normale solo per i nomi delle derivazioni). Righe 310-315: menu delle etichette. Righe 316-359: strutture anatomiche, con il nome d'uso clinico in quella lingua.
