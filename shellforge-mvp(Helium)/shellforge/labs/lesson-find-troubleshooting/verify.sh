#!/usr/bin/env bash
set -euo pipefail

DEFAULT_LAB_DIR="${HOME:-/tmp}/shellforge-labs/find-troubleshooting"
LAB_DIR="${1:-$DEFAULT_LAB_DIR}"

if [[ ! -f "$LAB_DIR/.shellforge-lab-marker" ]]; then
  echo "Ошибка: в $LAB_DIR не найден маркер .shellforge-lab-marker." >&2
  echo "Сначала выполните setup.sh или передайте правильный путь к каталогу лаборатории." >&2
  exit 1
fi

PASS=0
FAIL=0

check_pass() {
  echo "[PASS] $1"
  PASS=$((PASS + 1))
}

check_fail() {
  echo "[FAIL] $1"
  echo "       Подсказка: $2"
  FAIL=$((FAIL + 1))
}

# 1. Пустые *.tmp файлы удалены, непустой keep-lock.tmp сохранён
EMPTY_TMP_COUNT="$(find "$LAB_DIR/srv/webapp" -type f -name '*.tmp' -empty | wc -l | tr -d ' ')"
if [[ "$EMPTY_TMP_COUNT" -eq 0 && -f "$LAB_DIR/srv/webapp/tmp/keep-lock.tmp" ]]; then
  check_pass "1/6: Все пустые *.tmp файлы удалены, а непустой keep-lock.tmp сохранён."
elif [[ ! -f "$LAB_DIR/srv/webapp/tmp/keep-lock.tmp" ]]; then
  check_fail "1/6: Удалён непустой файл keep-lock.tmp!" "Используйте флаг -empty, чтобы не задевать непустые файлы (придётся перезапустить setup.sh)."
else
  check_fail "1/6: Найдено оставшихся пустых *.tmp файлов: $EMPTY_TMP_COUNT." "Попробуйте find с -type f, -name '*.tmp' и -empty."
fi

# 2. Битые символические ссылки удалены, рабочая ссылка current.html сохранена
BROKEN_LINKS="$(find "$LAB_DIR" -xtype l | wc -l | tr -d ' ')"
if [[ "$BROKEN_LINKS" -eq 0 && -L "$LAB_DIR/srv/webapp/static/current.html" ]]; then
  check_pass "2/6: Битые символические ссылки удалены, рабочая ссылка current.html сохранена."
elif [[ ! -L "$LAB_DIR/srv/webapp/static/current.html" ]]; then
  check_fail "2/6: Удалена рабочая ссылка current.html!" "Ищите только битые ссылки через -xtype l."
else
  check_fail "2/6: Осталось битых символических ссылок: $BROKEN_LINKS." "Проверьте каталог с помощью find \"$LAB_DIR\" -xtype l."
fi

# 3. Лог debug-spam.log существует, но уменьшен (< 10 КБ)
SPAM_LOG="$LAB_DIR/var/log/app/debug-spam.log"
if [[ -f "$SPAM_LOG" ]]; then
  SIZE_BYTES="$(wc -c < "$SPAM_LOG" | tr -d ' ')"
  if [[ "$SIZE_BYTES" -lt 10240 ]]; then
    check_pass "3/6: Oversized-лог debug-spam.log найден и безопасно усечён ($SIZE_BYTES байт)."
  else
    check_fail "3/6: debug-spam.log всё ещё слишком большой ($SIZE_BYTES байт)." "Найдите лог с помощью -size +1M и усеките его (например, truncate -s 0 или : > файл)."
  fi
else
  check_fail "3/6: Файл debug-spam.log удалён вместо усечения." "Лучше очистить содержимое работающего лога, сохранив сам файл."
fi

# 4. Старый лог (>30 дней) перенесён в var/log/archive/
OLD_IN_APP="$(find "$LAB_DIR/var/log/app" -type f -name '*.log' -mtime +30 | wc -l | tr -d ' ')"
if [[ "$OLD_IN_APP" -eq 0 && -f "$LAB_DIR/var/log/archive/legacy-2025.log" ]]; then
  check_pass "4/6: Старый лог legacy-2025.log перенесён в var/log/archive/."
else
  check_fail "4/6: legacy-2025.log не найден в var/log/archive/ или остался в var/log/app/." "Используйте -mtime +30 и действие -exec mv {} ... \\;."
fi

# 5. Права на database.conf исправлены с 666 на 640 или 600
DB_CONF="$LAB_DIR/etc/app/database.conf"
if [[ -f "$DB_CONF" ]]; then
  PERMS="$(stat -c '%a' "$DB_CONF" 2>/dev/null || stat -f '%Lp' "$DB_CONF")"
  if [[ "$PERMS" == "640" || "$PERMS" == "600" ]]; then
    check_pass "5/6: Права на database.conf исправлены ($PERMS)."
  else
    check_fail "5/6: Текущие права на database.conf: $PERMS (ожидается 640 или 600)." "Найдите файлы с правами -perm -0002 (world-writable) и ограничьте доступ."
  fi
else
  check_fail "5/6: Файл database.conf отсутствует." "Перезапустите setup.sh."
fi

# 6. backup.sh получил право на выполнение (+x)
BACKUP_SCRIPT="$LAB_DIR/opt/scripts/backup.sh"
if [[ -f "$BACKUP_SCRIPT" && -x "$BACKUP_SCRIPT" ]]; then
  check_pass "6/6: Скрипт opt/scripts/backup.sh теперь исполняемый."
else
  check_fail "6/6: Скрипт opt/scripts/backup.sh не имеет права на выполнение." "Найдите *.sh без права +x с помощью ! -perm /111 (или -not -executable) и добавьте chmod u+x."
fi

echo "----------------------------------------------------------------"
echo "Итог: $PASS/6 проверок пройдено."
if [[ "$FAIL" -gt 0 ]]; then
  exit 1
fi
echo "Отличная работа! Теперь можно очистить окружение через cleanup.sh."
