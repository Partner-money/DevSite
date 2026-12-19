#!/usr/bin/env bash
set -euo pipefail

# ShellForge — Практическая лаборатория: Поиск и устранение проблем с помощью find
# БЕЗОПАСНОСТЬ: скрипт не требует sudo, не трогает системные директории
# и работает исключительно внутри отдельной учебной папки.

DEFAULT_LAB_DIR="${HOME:-/tmp}/shellforge-labs/find-troubleshooting"
LAB_DIR="${1:-$DEFAULT_LAB_DIR}"

# Запрещаем запуск в критических системных путях
case "$LAB_DIR" in
  "/"|"/bin"|"/boot"|"/dev"|"/etc"|"/home"|"/lib"|"/lib64"|"/opt"|"/proc"|"/root"|"/run"|"/sbin"|"/srv"|"/sys"|"/tmp"|"/usr"|"/var")
    echo "Ошибка: указан небезопасный системный путь: $LAB_DIR" >&2
    exit 1
    ;;
esac

if [[ -z "$LAB_DIR" || "$LAB_DIR" == "." || "$LAB_DIR" == ".." ]]; then
  echo "Ошибка: укажите отдельный новый каталог для лаборатории." >&2
  exit 1
fi

if [[ "${EUID:-$(id -u)}" -eq 0 && "${SHELLFORGE_ALLOW_ROOT:-0}" != "1" ]]; then
  echo "Предупреждение: запуск от root не требуется." >&2
  echo "Запустите скрипт от обычного пользователя внутри VM/контейнера." >&2
  echo "Если вы сознательно используете минимальный root-контейнер Docker:" >&2
  echo "  SHELLFORGE_ALLOW_ROOT=1 bash setup.sh" >&2
  exit 1
fi

if [[ -e "$LAB_DIR" ]]; then
  if [[ -f "$LAB_DIR/.shellforge-lab-marker" ]]; then
    echo "Обнаружена предыдущая копия лаборатории в $LAB_DIR — пересоздаём..."
    rm -rf "$LAB_DIR"
  else
    echo "Ошибка: путь $LAB_DIR уже существует и не является лабораторией ShellForge." >&2
    echo "Удалите/переименуйте каталог вручную или передайте другой путь аргументом." >&2
    exit 1
  fi
fi

mkdir -p "$LAB_DIR"/{var/log/app,var/log/archive,etc/app,srv/webapp/static,srv/webapp/tmp,opt/scripts}

# Маркер безопасности: проверяется скриптами verify.sh и cleanup.sh
cat > "$LAB_DIR/.shellforge-lab-marker" <<EOF
lab=find-troubleshooting
version=1.0
created_at=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
EOF

# --- 1. Пустые временные файлы (*.tmp) ---
: > "$LAB_DIR/srv/webapp/tmp/upload-01.tmp"
: > "$LAB_DIR/srv/webapp/tmp/cache-old.tmp"
: > "$LAB_DIR/srv/webapp/static/orphan.tmp"
# Ненулевой важный файл с расширением .tmp — его НЕ нужно удалять!
echo "active_session_lock=1" > "$LAB_DIR/srv/webapp/tmp/keep-lock.tmp"

# --- 2. Рабочие и битые символические ссылки ---
echo "<h1>ShellForge Demo</h1>" > "$LAB_DIR/srv/webapp/static/index.html"
ln -s "index.html" "$LAB_DIR/srv/webapp/static/current.html"
ln -s "/nonexistent/shellforge/missing-asset.css" "$LAB_DIR/srv/webapp/static/broken-style.css"
ln -s "/nonexistent/shellforge/missing-config.conf" "$LAB_DIR/etc/app/dangling.conf"

# --- 3. Обычный и слишком большой лог-файл (> 1 МБ) ---
printf '[INFO] server started on 127.0.0.1:8080\n' > "$LAB_DIR/var/log/app/access.log"
# Создаём ~1.5 МБ повторяющихся строк (без dd от /dev/urandom для скорости и предсказуемости)
python3 - "$LAB_DIR/var/log/app/debug-spam.log" <<'PYEOF' 2>/dev/null || \
  yes '[DEBUG] heartbeat payload verbose_dump=0123456789abcdef0123456789abcdef' | head -n 22000 > "$LAB_DIR/var/log/app/debug-spam.log"
import sys
line = "[DEBUG] heartbeat payload verbose_dump=0123456789abcdef0123456789abcdef\n"
with open(sys.argv[1], "w", encoding="utf-8") as f:
    f.writelines([line] * 22000)
PYEOF

# --- 4. Старый лог-файл (> 30 дней) ---
printf '[INFO] legacy request completed\n' > "$LAB_DIR/var/log/app/legacy-2025.log"
if touch -d "45 days ago" "$LAB_DIR/var/log/app/legacy-2025.log" 2>/dev/null; then
  :
else
  # Совместимость с macOS/BSD touch
  touch -t "$(date -v-45d +%Y%m%d%H%M.%S 2>/dev/null || date +%Y%m%d%H%M.%S)" "$LAB_DIR/var/log/app/legacy-2025.log"
fi

# --- 5. Конфигурационный файл с небезопасными правами 666 ---
cat > "$LAB_DIR/etc/app/database.conf" <<'EOF'
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=shellforge_demo
DB_USER=demo_reader
# Учебное значение (не реальный секрет)
DB_PASSWORD=change-me-in-lab
EOF
chmod 666 "$LAB_DIR/etc/app/database.conf"

cat > "$LAB_DIR/etc/app/app.conf" <<'EOF'
APP_ENV=training
LOG_LEVEL=info
EOF
chmod 644 "$LAB_DIR/etc/app/app.conf"

# --- 6. Скрипт резервного копирования без права на выполнение ---
cat > "$LAB_DIR/opt/scripts/backup.sh" <<'EOF'
#!/usr/bin/env bash
echo "Dry-run: backup simulation completed (no real changes)."
EOF
chmod 644 "$LAB_DIR/opt/scripts/backup.sh"

# --- Безопасный неисполняемый статический файл для проверки контекста ---
chmod 644 "$LAB_DIR/srv/webapp/static/index.html"

echo "================================================================"
echo "Учебное окружение создано в: $LAB_DIR"
echo "================================================================"
echo "Перейдите в каталог и приступайте к задачам из README.md:"
echo "  cd \"$LAB_DIR\""
echo "Проверка решения:"
echo "  bash /путь/к/verify.sh \"$LAB_DIR\""
echo "Очистка после завершения:"
echo "  bash /путь/к/cleanup.sh \"$LAB_DIR\""
