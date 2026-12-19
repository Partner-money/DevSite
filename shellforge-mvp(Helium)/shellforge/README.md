# ShellForge — образовательная платформа «Learn by Doing»

Веб-платформа для изучения **Linux, Bash, Git, Docker и DevOps**, построенная на **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS + Supabase (PostgreSQL, Auth, Storage)**.

Концепция проекта: пользователь смотрит видеоурок (YouTube Embed), изучает Markdown-конспект и **скачивает безопасные практические сценарии** (`setup.sh`, `README.md`, `verify.sh`, `cleanup.sh`, `.zip`) для самостоятельного запуска в собственном Linux-окружении.

---

## Возможности MVP

### Публичный доступ (без регистрации)
- Каталог уроков (`/lessons`) с поиском, фильтрацией по категориям, сложности и темам (`#tags`).
- Страницы курсов (`/courses`, `/courses/[slug]`) с последовательной программой.
- Видеоуроки через privacy-enhanced YouTube Embed (`youtube-nocookie.com`).
- Конспекты в формате Markdown (GFM, таблицы, блоки кода с копированием, защита от XSS).
- Скачивание практических файлов через безопасный серверный прокси `/api/attachments/[id]/download` с SHA-256 контрольной суммой.

### Личный кабинет (необязательная регистрация)
- Регистрация и вход через Supabase Auth (Email + Password).
- Общий прогресс обучения, пройденные и незавершённые уроки (`/dashboard`).
- Избранные уроки и приватные личные заметки к каждому уроку (сохраняются между сессиями и устройствами).
- Автоматическое отслеживание последнего просмотренного урока («Продолжить обучение»).

### Административная панель (`/admin`)
- Защищена на **трёх уровнях**: серверная проверка `requirePageAdmin()` / `requireApiAdmin()`, PostgreSQL RLS (`public.is_admin()`) и триггер защиты от эскалации роли.
- CRUD уроков, статусы **черновик / опубликован**, импорт `.md`-конспекта, предпросмотр Markdown и YouTube.
- Загрузка и удаление практических файлов (`.sh`, `.md`, `.zip`, `.tar.gz`, `.yml`, `.conf`, и др.) в приватный бакет Storage.
- Управление категориями и курсами (публикация, порядок).

### Безопасность
1. **Загруженные Bash-скрипты никогда не выполняются на сервере.** В кодовой базе нет `child_process`, `eval`, `exec` или `spawn`.
2. Бакет `lesson-files` в Supabase Storage — **приватный** (`public = false`). Выдача идёт через `/api/attachments/[id]/download` с проверкой публикации/роли и заголовками:
   - `Content-Type: application/octet-stream`
   - `Content-Disposition: attachment`
   - `X-Content-Type-Options: nosniff`
3. На загрузке действуют строгий whitelist расширений (заблокированы `.html`, `.svg`, `.js`, `.php`, `.exe` и др.), лимит **25 МБ**, проверка magic bytes (`.zip`, `.gz`) и отсутствия NUL-байтов в текстовых файлах, UUID-пути в Storage и расчёт SHA-256.
4. Markdown рендерится без `rehype-raw` и с фильтрацией протоколов ссылок (`sanitizeHref`).
5. YouTube-ссылки проверяются по whitelist доменов и строгому формату 11-символьного ID.
6. Смена роли пользователя заблокирована триггером `prevent_role_escalation` — повысить аккаунт до `admin` можно только через SQL Editor или `service_role`.
7. `middleware.ts` используется исключительно для обновления session cookies; вся авторизация выполняется на сервере и в RLS.

---

## Быстрый старт (локальная разработка)

### 1. Требования
- **Node.js 20+** (рекомендуется LTS) и npm
- Аккаунт и проект в **Supabase** (облачный Free Tier или локальный `supabase start`)
- Для выполнения практических лабораторий: **VM (VirtualBox/UTM), Docker или WSL2**

### 2. Установка зависимостей
```bash
npm install
```
> Перед продакшен-деплоем рекомендуется обновить `next` до актуального патча безопасности (`npm install next@latest`).

### 3. Настройка переменных окружения
```bash
cp .env.example .env.local
```
Заполните в `.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL` — URL проекта Supabase (`Project Settings -> API`)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — публичный `anon` ключ
- `SUPABASE_SERVICE_ROLE_KEY` — секретный `service_role` ключ (только для сервера и CLI-скриптов, **никогда** не используйте префикс `NEXT_PUBLIC_`)
- `NEXT_PUBLIC_SITE_URL` — `http://localhost:3000` (или URL вашего домена)

### 4. Миграция базы данных и стартовые данные
В **Supabase Dashboard → SQL Editor** выполните последовательно:
1. `supabase/migrations/001_initial_schema.sql` — таблицы, триггеры, индексы, RLS-политики и приватный бакет `lesson-files`.
2. `supabase/seed.sql` — 5 категорий, 3 курса и 4 опубликованных стартовых урока (включая урок `find-troubleshooting`).

### 5. Загрузка файлов практической лаборатории по `find`
```bash
npm run seed:labs
```
Скрипт `scripts/seed-lab-files.mjs` загрузит файлы из `labs/lesson-find-troubleshooting/` (`README.md`, `setup.sh`, `verify.sh`, `cleanup.sh`, `lesson-find-troubleshooting.zip`) в приватный бакет `lesson-files` и создаст записи в `lesson_attachments` с реальными SHA-256 хешами.

### 6. Запуск
```bash
npm run dev
```
Откройте `http://localhost:3000`.

### 7. Назначение первого администратора
1. Зарегистрируйте обычный аккаунт на странице `/login`.
2. Выполните в **Supabase SQL Editor**:
   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'author@example.com';
   ```
3. Обновите страницу — в шапке появится ссылка **Админ** (`/admin`).

---

## Практическая лаборатория: `labs/lesson-find-troubleshooting/`

Полностью рабочий пример лаборатории, который **протестирован** в Bash (создание среды → проверка `0/6` → решение → проверка `6/6` → очистка по маркеру):
- `setup.sh` — создаёт дерево директорий в `~/shellforge-labs/find-troubleshooting` (без `sudo`, с защитой от системных путей).
- `verify.sh` — 6 автоматических проверок с подсказками.
- `cleanup.sh` — удаляет каталог только при наличии корректного маркера `.shellforge-lab-marker`.
- `README.md` — сценарий и инструкции.
- `lesson-find-troubleshooting.zip` — всё в одном архиве.

Пример запуска в изолированном Docker-контейнере:
```bash
docker run --rm -it -v "$PWD/labs/lesson-find-troubleshooting":/lab ubuntu:24.04 bash
cd /lab && SHELLFORGE_ALLOW_ROOT=1 ./setup.sh
```
*(В обычной VM или WSL2 флаг `SHELLFORGE_ALLOW_ROOT=1` не нужен.)*

---

## Проверки кода и деплой

```bash
npm run typecheck
npm run lint
npm run build
```

Для развёртывания на **Vercel**:
1. Подключите репозиторий.
2. Задайте все переменные окружения из `.env.example` (`NEXT_PUBLIC_SITE_URL` → боевой домен).
3. В Supabase **Authentication → URL Configuration** добавьте боевой URL в `Site URL` и `Redirect URLs`: `https://ваш-домен/auth/callback`.

---

## Внешние зависимости, ограничения и следующие шаги (честный статус)
- **Требуется внешний проект Supabase** (БД, Auth, Storage) — локально без `.env.local` отображается экран-памятка по подключению.
- **Email/Password auth** реализован полностью; OAuth-провайдеры (GitHub/Google) и форма сброса пароля не включены в MVP и могут быть добавлены поверх Supabase Auth.
- **Поиск в каталоге** реализован безопасной серверной фильтрацией по опубликованным урокам в Node.js. При росте каталога свыше ~500 уроков стоит перенести его на PostgreSQL `tsvector` + GIN-индекс или `pg_trgm`.
- **Rate limiting** на API-маршруты (скачивание, логин, заметки) не встроен — перед высокой нагрузкой рекомендуется добавить лимитер на уровне CDN/Reverse Proxy (Cloudflare, Vercel Firewall или Upstash Redis).
- **Скриншоты/сборка Next.js** (`npm install && npm run build`) не выполнялись в изолированной среде генерации (без доступа к npm-реестру); были выполнены проверка Bash-сценариев вживую, проверка JSON/импортов/SQL и статический аудит безопасности.
- В интерфейсе `/admin/lessons/[id]` загрузка файлов работает для уже сохранённого урока; порядок (`sort_order`) редактируется на уровне уроков, курсов и категорий (drag-and-drop сортировка вложений — хороший следующий шаг).
