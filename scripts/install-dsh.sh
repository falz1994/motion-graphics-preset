#!/usr/bin/env bash
set -euo pipefail

# Instala una copia del preset sin sobrescribir configuraciones existentes.
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
presets_dir="${DSH_PRESETS_DIR:-${HOME}/.dsh/.agent-presets}"
dest="$presets_dir/motion-graphics"
if [[ -e "$dest" || -L "$dest" ]]; then
  printf 'Ya existe %s; no se modificó.\n' "$dest" >&2
  exit 1
fi
mkdir -p "$presets_dir"
mkdir "$dest"
cp "$root/preset/motion-graphics/preset.yml" "$dest/"
cp "$root/preset/motion-graphics/agent.cordis.yml" "$dest/"
cp "$root/preset/motion-graphics/inherit-composition.js" "$dest/"
cp "$root/preset/motion-graphics/video-prompt.js" "$dest/"
printf 'Instalado: %s\nSelecciona Motion Graphics en tu interfaz de DSH.\n' "$dest"
