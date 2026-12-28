#!/bin/sh
# Rebuild /scene3d.js (three.js bundled and minified). Needs: npm i --no-save three esbuild
# Land dots: scripts/3d/globe-land.json (Natural Earth 110m via world-atlas, public domain).
set -e
cd "$(dirname "$0")/3d"
npx esbuild scene3d.src.js --bundle --minify --format=esm --target=es2020 --loader:.json=json --outfile=../../scene3d.js
