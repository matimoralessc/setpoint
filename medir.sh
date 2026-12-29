#!/bin/sh
# Mide partidos automaticos. Uso: ./medir.sh [partidos por caso]
export SAL=$(mktemp); 
for c in ${CASOS:-facil,dura medio,arcilla medio,dura medio,pasto dificil,dura}; do MEDIR=$c N=${1:-3} timeout 100 npx vitest run tests/medir >/dev/null 2>&1 & done; wait
sort "$SAL"
