#!/usr/bin/env bash
set -euo pipefail

DEFAULT_LAB_DIR="${HOME:-/tmp}/shellforge-labs/find-troubleshooting"
LAB_DIR="${1:-$DEFAULT_LAB_DIR}"

if [[ ! -d "$LAB_DIR" ]]; then
  echo "Каталог $LAB_DIR не найден — очистка не требуется."
  exit 0
fi

# Двойная проверка маркера перед удалением
if [[ ! -f "$LAB_DIR/.shellforge-lab-marker" ]]; then
  echo "Отказ в удалении: в $LAB_DIR отсутствует .shellforge-lab-marker." >&2
  echo "Скрипт удаляет только каталоги, созданные setup.sh." >&2
  exit 1
fi

if ! grep -q '^lab=find-troubleshooting$' "$LAB_DIR/.shellforge-lab-marker"; then
  echo "Отказ в удалении: маркер не соответствует лаборатории find-troubleshooting." >&2
  exit 1
fi

rm -rf "$LAB_DIR"
echo "Учебное окружение удалено: $LAB_DIR"
