-- ShellForge Seed Data
-- Идемпотентный сид: категории, курсы и 4 стартовых опубликованных урока.
-- Файлы практической лаборатории для урока find-troubleshooting загружаются отдельно
-- командой: npm run seed:labs (требуется SUPABASE_SERVICE_ROLE_KEY в .env.local).

insert into public.categories (slug, name, description, sort_order) values
  ('linux', 'Linux', 'Файловая система, права доступа, процессы, логи и системная диагностика.', 1),
  ('bash', 'Bash', 'Потоки ввода-вывода, конвейеры, сценарии автоматизации и безопасный scripting.', 2),
  ('git', 'Git', 'Ветвление, отладка истории, восстановление коммитов и командная работа.', 3),
  ('docker', 'Docker', 'Контейнеры, Dockerfile, сети, тома и диагностика сбоев.', 4),
  ('devops', 'DevOps', 'CI/CD, systemd, SSH, мониторинг и основы эксплуатации сервисов.', 5)
on conflict (slug) do nothing;

-- Курсы
insert into public.courses (category_id, slug, title, subtitle, description, difficulty, is_published, sort_order)
select id, 'linux-essentials', 'Linux на практике', 'От навигации по ФС до разбора инцидентов',
       'Практический маршрут по ключевым инструментам администрирования Linux: find, права доступа, процессы, логи и работа с текстовыми потоками.',
       'beginner', true, 1
from public.categories where slug = 'linux'
on conflict (slug) do nothing;

insert into public.courses (category_id, slug, title, subtitle, description, difficulty, is_published, sort_order)
select id, 'bash-automation', 'Bash и автоматизация', 'Надёжные скрипты вместо ручной рутины',
       'Изучите экранирование, exit-коды, pipes, перенаправления потоков и создание безопасных сценариев с set -euo pipefail.',
       'intermediate', true, 2
from public.categories where slug = 'bash'
on conflict (slug) do nothing;

insert into public.courses (category_id, slug, title, subtitle, description, difficulty, is_published, sort_order)
select id, 'docker-diagnostics', 'Docker и диагностика', 'Контейнеры, сети и разбор падений',
       'Как читать логи, инспектировать слои образов, искать утечки места и отлаживать сетевое взаимодействие между контейнерами.',
       'intermediate', true, 3
from public.categories where slug = 'docker'
on conflict (slug) do nothing;

-- Урок 1 (флагманский урок с реальной практикой find)
insert into public.lessons (
  course_id, category_id, slug, title, summary, topics, difficulty,
  duration_minutes, content_markdown, lab_goal, lab_directory, lab_instructions,
  status, sort_order, published_at
)
select
  c.id,
  cat.id,
  'find-troubleshooting',
  'Поиск файлов и диагностика сбоев с помощью find',
  'Разберитесь с типовыми проблемами на сервере: пустые временные файлы, битые ссылки, разросшиеся логи и ошибочные права доступа.',
  array['find', 'permissions', 'symlinks', 'logs', 'troubleshooting'],
  'beginner',
  35,
  $md$## Зачем админу глубоко знать `find`

Когда сервис внезапно теряет свободное место, падает из-за прав доступа или оставляет битые ссылки, графические проводники бесполезны. Утилита `find` позволяет точно отбирать объекты по типу, размеру, возрасту, правам и выполнять безопасные пакетные действия.

## Базовые фильтры, которые используются каждый день

```bash
# Найти только обычные файлы с расширением .log
find ./var/log -type f -name "*.log"

# Найти пустые файлы перед удалением (сначала только просмотр!)
find ./srv/webapp -type f -name "*.tmp" -empty

# Найти битые символические ссылки
find . -xtype l

# Найти файлы больше 1 МБ или старше 30 дней
find ./var/log -type f -size +1M
find ./var/log -type f -mtime +30

# Найти файлы, доступные на запись всем (world-writable)
find ./etc -type f -perm -0002
```

## Правило безопасности: dry-run перед действием

> Всегда запускайте команду сначала **без** `-delete` и **без** `-exec rm`, чтобы убедиться, что выборка содержит только нужные файлы.

```bash
# Пакетное изменение прав
find ./etc/app -type f -name "*.conf" -perm -0002 -exec chmod 640 {} +

# Безопасное усечение работающего лога без удаления дескриптора
find ./var/log/app -type f -size +1M -exec truncate -s 0 {} +
```

## Отличия `-exec ... ;` и `-exec ... +`

- `-exec cmd {} \;` вызывает команду отдельно для каждого файла (нужно для `mv {} dest/`).
- `-exec cmd {} +` передаёт пачку файлов в один вызов команды (быстрее, работает как `xargs`).$md$,
  'Устраните 6 реальных проблем в учебном дереве веб-приложения: удалите пустые *.tmp файлы (не задев keep-lock.tmp), уберите битые symlink-и, усеките oversized-лог, архивируйте старый лог, ограничьте права 666 на конфиге и сделайте backup.sh исполняемым.',
  '~/shellforge-labs/find-troubleshooting',
  $lab$1. Скачайте файлы `setup.sh`, `verify.sh`, `cleanup.sh`, `README.md` (или архив `lesson-find-troubleshooting.zip`).
2. При необходимости сверьте SHA-256 контрольные суммы командой `sha256sum`.
3. Запустите `chmod +x setup.sh verify.sh cleanup.sh && ./setup.sh` внутри VM, Docker-контейнера или WSL2.
4. Перейдите в `~/shellforge-labs/find-troubleshooting` и решите все 6 задач из `README.md`.
5. Проверьте результат с помощью `./verify.sh`, затем очистите окружение через `./cleanup.sh`.$lab$,
  'published',
  1,
  now()
from public.categories cat
join public.courses c on c.slug = 'linux-essentials'
where cat.slug = 'linux'
on conflict (slug) do nothing;

-- Урок 2
insert into public.lessons (
  course_id, category_id, slug, title, summary, topics, difficulty,
  duration_minutes, content_markdown, lab_goal, lab_directory,
  status, sort_order, published_at
)
select
  c.id,
  cat.id,
  'bash-strict-mode-and-pipes',
  'Надёжные Bash-скрипты: set -euo pipefail и конвейеры',
  'Почему скрипты «молча» продолжают работу после ошибки, как правильно обрабатывать пробелы в путях и разделять stdout/stderr.',
  array['bash', 'pipes', 'exit-codes', 'scripting', 'stderr'],
  'intermediate',
  25,
  $md$## Строгий режим в начале скрипта

Без строгого режима Bash игнорирует падение промежуточной команды или пустую переменную и может выполнить деструктивное действие с неверным путём.

```bash
#!/usr/bin/env bash
set -euo pipefail
```

- `-e` — немедленный выход при ненулевом коде возврата команды.
- `-u` — ошибка при обращении к необъявленной переменной (защищает от `rm -rf "$UNSET/"`).
- `-o pipefail` — конвейер `cmd1 | cmd2` возвращает ошибку, если упала любая команда в цепочке.

## Всегда берите переменные в двойные кавычки

```bash
# Плохо: сломается на пробелах и подставит glob-шаблон
rm $FILE_PATH

# Правильно
rm -- "$FILE_PATH"
```

## Потоки ввода-вывода

| Дескриптор | Поток | Назначение |
| --- | --- | --- |
| `0` | stdin | Входные данные |
| `1` | stdout | Основной вывод |
| `2` | stderr | Сообщения об ошибках |$md$,
  'Перепишите учебный скрипт резервного копирования так, чтобы он корректно останавливался при сбое и безопасно работал с путями, содержащими пробелы.',
  '~/shellforge-labs/bash-strict-mode',
  'published',
  1,
  now()
from public.categories cat
join public.courses c on c.slug = 'bash-automation'
where cat.slug = 'bash'
on conflict (slug) do nothing;

-- Урок 3
insert into public.lessons (
  course_id, category_id, slug, title, summary, topics, difficulty,
  duration_minutes, content_markdown, lab_goal, lab_directory,
  status, sort_order, published_at
)
select
  null,
  cat.id,
  'git-reflog-recovery',
  'Восстановление потерянных коммитов через git reflog',
  'Случайный git reset --hard или удалённая ветка — как вернуть код за пару минут и понять, как Git хранит историю.',
  array['git', 'reflog', 'reset', 'recovery'],
  'intermediate',
  20,
  $md$## Когда кажется, что всё пропало

Коммиты не удаляются мгновенно после `git reset --hard` или удаления ветки. Ссылки на предыдущие позиции `HEAD` сохраняются в журнале `reflog` (обычно 30–90 дней до сборки мусора `git gc`).

```bash
# Просмотр журнала перемещений HEAD
git reflog

# Создаём спасательную ветку на нужном коммите
git branch rescue/lost-work HEAD@{3}

# Или проверяем содержимое без переключения
git show HEAD@{3}
```

> Если изменения ещё не были закоммичены (`git add` не делался), `reflog` их не вернёт. Делайте временные WIP-коммиты перед рискованным rebase.$md$,
  'Восстановите ветку, случайно сброшенную на три коммита назад, и проверьте целостность файлов тестами.',
  '~/shellforge-labs/git-reflog-lab',
  'published',
  1,
  now()
from public.categories cat
where cat.slug = 'git'
on conflict (slug) do nothing;

-- Урок 4
insert into public.lessons (
  course_id, category_id, slug, title, summary, topics, difficulty,
  duration_minutes, content_markdown, lab_goal, lab_directory,
  status, sort_order, published_at
)
select
  c.id,
  cat.id,
  'docker-container-debugging',
  'Диагностика падающих контейнеров в Docker',
  'Пошаговый чеклист: exit codes, логи предыдущих запусков, inspect, exec и проверка лимитов памяти (OOMKilled).',
  array['docker', 'logs', 'oom', 'debugging', 'containers'],
  'intermediate',
  30,
  $md$## Порядок действий при CrashLoop / Exited

```bash
# 1. Статус и код выхода
docker ps -a --format "table {{.Names}}\t{{.Status}}\t{{.RunningFor}}"

# 2. Логи последних 100 строк с метками времени
docker logs --tail 100 -t app-api

# 3. Проверка OOMKilled и точного ExitCode
docker inspect app-api --format "{{.State.ExitCode}} | OOM={{.State.OOMKilled}} | Error={{.State.Error}}"
```

## Частые коды выхода

- `0` — процесс завершился штатно (частая причина: скрипт сразу отработал и вышел).
- `126` / `127` — нет прав на выполнение или не найден бинарник в `ENTRYPOINT`/`CMD`.
- `137` — процесс убит `SIGKILL` (проверьте `OOMKilled: true`).
- `143` — корректное завершение по `SIGTERM`.$md$,
  'Определите причину падения учебного контейнера по коду выхода, логам и docker inspect.',
  '~/shellforge-labs/docker-debug',
  'published',
  1,
  now()
from public.categories cat
join public.courses c on c.slug = 'docker-diagnostics'
where cat.slug = 'docker'
on conflict (slug) do nothing;
