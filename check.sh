#!/bin/bash
set -eu
cd "$(dirname "$0")"
set --
while IFS= read -r url; do set -- "$@" "$url"; done < cases.txt
bash probe.sh "$@"
