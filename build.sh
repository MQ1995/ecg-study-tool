#!/bin/sh
# Builds index.html (one self-contained offline file) from src/. Run `npm install` first.
set -e
cd "$(dirname "$0")"
M=${MODS:-node_modules}
node src/lang/merge.js
T=src/app.tmp
{ grep '^import' src/ui.js; for f in model calcolo.dati tac.dati tac.punti semilunari.dati anatomia corpo.dati forme.dati ritmi voci miniature.dati etichette.dati lang/languages.dati lezioni cellule corso; do cat src/$f.js; done; grep -v '^import' src/ui.js; } > $T.mjs
NODE_PATH=$M $M/.bin/esbuild $T.mjs --bundle --minify --format=iife --charset=utf8 --legal-comments=inline --outfile=$T.js --log-level=warning
node -e "const f=require('fs');f.writeFileSync(process.argv[1],f.readFileSync('src/page.src.html','utf8').replace('/*APP*/',()=>f.readFileSync('$T.js','utf8')))" "${1:-index.html}"
rm $T.mjs $T.js
