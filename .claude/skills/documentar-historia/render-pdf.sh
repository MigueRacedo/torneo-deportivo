#!/usr/bin/env bash
# Renderiza un HTML a PDF con Chrome o Edge en modo headless (Windows + Git Bash).
# Uso: bash .claude/skills/documentar-historia/render-pdf.sh <entrada.html> <salida.pdf>
set -euo pipefail

if [ $# -ne 2 ]; then
  echo "Uso: render-pdf.sh <entrada.html> <salida.pdf>" >&2
  exit 2
fi

entrada="$1"
salida="$2"

if [ ! -f "$entrada" ]; then
  echo "No existe el HTML de entrada: $entrada" >&2
  exit 1
fi

navegador=""
for candidato in \
  "/c/Program Files/Google/Chrome/Application/chrome.exe" \
  "/c/Program Files (x86)/Google/Chrome/Application/chrome.exe" \
  "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
  "/c/Program Files/Microsoft/Edge/Application/msedge.exe"; do
  if [ -x "$candidato" ]; then
    navegador="$candidato"
    break
  fi
done

if [ -z "$navegador" ]; then
  echo "No se encontró Chrome ni Edge en las rutas habituales." >&2
  exit 1
fi

mkdir -p "$(dirname "$salida")"
entrada_abs="$(cygpath -m "$(realpath "$entrada")")"
salida_abs="$(cygpath -m "$(realpath -m "$salida")")"
url="file:///${entrada_abs// /%20}"

rm -f "$salida"
timeout 90 "$navegador" --headless --disable-gpu --no-pdf-header-footer \
  "--print-to-pdf=$salida_abs" "$url" >/dev/null 2>&1 || true

if [ ! -s "$salida" ]; then
  echo "Falló la generación del PDF (el navegador no produjo $salida)." >&2
  exit 1
fi

echo "PDF generado en: $salida ($(stat -c%s "$salida") bytes)"
