#!/bin/sh
# Builds index.html (one self-contained offline file) from src/. Run `npm install` first.
set -e
cd "$(dirname "$0")"
M=${MODS:-node_modules}
node src/lang/merge.js
T=src/app.tmp
{ grep '^import' src/ui.js; for f in model tac.punti anatomia corpo.dati ritmi voci miniature.dati etichette.dati polmoni.dati viste lezioni cellule corso rami mesh; do cat src/$f.js; done; grep -v '^import' src/ui.js; } > $T.mjs
NODE_PATH=$M $M/.bin/esbuild $T.mjs --bundle --minify --format=iife --charset=utf8 --legal-comments=inline --outfile=$T.js --log-level=warning
node src/assembla.js $T.js "${1:-index.html}"
rm $T.mjs $T.js
