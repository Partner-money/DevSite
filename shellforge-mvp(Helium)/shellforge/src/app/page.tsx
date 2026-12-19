import Link from "next/link";
import {
  ArrowRight,
  Terminal,
  Download,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { LessonCard } from "@/components/catalog/LessonCard";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { getCatalogLessons, getCategories, getPublishedCourses } from "@/lib/queries";
import { isSupabaseConfigured } from "@/lib/utils";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const configured = isSupabaseConfigured();

  if (!configured) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 py-10">
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div className="space-y-3">
              <h1 className="text-lg font-semibold text-zinc-100">
                Требуется подключение Supabase
              </h1>
              <p className="text-sm text-zinc-300">
                Приложение работает с реальной базой PostgreSQL, Auth и Storage. Заполните
                переменные окружения, чтобы запустить платформу:
              </p>
              <ol className="list-decimal space-y-1.5 pl-5 font-mono text-xs text-zinc-300">
                <li>Скопируйте .env.example в .env.local и укажите URL + ключи Supabase.</li>
                <li>Выполните supabase/migrations/001_initial_schema.sql в SQL Editor.</li>
                <li>Выполните supabase/seed.sql для стартовых категорий и уроков.</li>
                <li>Запустите npm run seed:labs для загрузки практических скриптов.</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const [{ user, profile }, categories, courses, catalog] = await Promise.all([
    getCurrentUserAndProfile(),
    getCategories(),
    getPublishedCourses(),
    getCatalogLessons({}, null),
  ]);

  let lastLesson: { slug: string; title: string } | null = null;
  if (user && profile?.last_lesson_id) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("lessons")
      .select("slug, title")
      .eq("id", profile.last_lesson_id)
      .eq("status", "published")
      .maybeSingle();
    if (data) lastLesson = data;
  }

  return (
    <div className="space-y-16">
      {/* Hero */}
      <section className="grid gap-10 pt-4 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-xs text-emerald-300">
            <Terminal className="h-3.5 w-3.5" />
            Learn by Doing · Linux / Bash / Git / Docker / DevOps
          </div>

          <h1 className="text-3xl font-bold leading-tight tracking-tight text-zinc-100 sm:text-5xl">
            Практика в настоящем Linux вместо шаблонных тестов
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-zinc-400">
            Смотрите разбор, читайте конспект, скачивайте безопасные сценарии{" "}
            <code className="rounded bg-surface-2 px-1.5 py-0.5 text-sm text-emerald-300">
              setup.sh
            </code>{" "}
            и устраняйте реальные поломки в собственной виртуальной машине или контейнере.
            Весь контент открыт без регистрации.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link href="/lessons">
              <Button variant="primary" size="lg">
                Перейти к урокам
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            {lastLesson ? (
              <Link href={`/lessons/${lastLesson.slug}`}>
                <Button variant="outline" size="lg">
                  <Play className="h-4 w-4 text-emerald-400" />
                  Продолжить: {lastLesson.title.slice(0, 26)}…
                </Button>
              </Link>
            ) : (
              <Link href="/courses">
                <Button variant="outline" size="lg">
                  Маршруты (курсы)
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Terminal Concept Preview */}
        <div className="overflow-hidden rounded-xl border border-line-strong bg-[#0c0c10] shadow-2xl">
          <div className="flex items-center gap-1.5 border-b border-line-subtle bg-surface-2/80 px-4 py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            <span className="ml-2 font-mono text-[11px] text-zinc-500">
              student@vm:~/shellforge-labs
            </span>
          </div>
          <div className="space-y-2 p-5 font-mono text-[12.5px] leading-relaxed">
            <p className="text-zinc-500"># 1. Разворачиваем учебный инцидент</p>
            <p className="text-zinc-200">
              <span className="text-emerald-400">$</span> ./setup.sh
            </p>
            <p className="text-zinc-400">
              Учебное окружение создано в ~/shellforge-labs/find-troubleshooting
            </p>
            <p className="pt-2 text-zinc-500"># 2. Ищем и чиним проблему сами</p>
            <p className="text-zinc-200">
              <span className="text-emerald-400">$</span> find . -xtype l -delete
            </p>
            <p className="text-zinc-200">
              <span className="text-emerald-400">$</span> find ./etc/app -perm -0002 -exec chmod 640 &#123;&#125; +
            </p>
            <p className="pt-2 text-zinc-500"># 3. Проверяем и убираем за собой</p>
            <p className="text-zinc-200">
              <span className="text-emerald-400">$</span> ./verify.sh
            </p>
            <p className="text-emerald-400">Итог: 6/6 проверок пройдено.</p>
          </div>
        </div>
      </section>

      {/* Workflow Steps */}
      <section className="grid gap-4 md:grid-cols-3">
        {[
          {
            icon: Download,
            title: "Изолированные сценарии",
            desc: "Скачивайте setup.sh, README.md, verify.sh и cleanup.sh. Работа без sudo в отдельной учебной папке.",
          },
          {
            icon: CheckCircle2,
            title: "Прогресс и личные заметки",
            desc: "Регистрация необязательна. С аккаунтом сохраняются пройденные уроки, избранное и приватные шпаргалки.",
          },
          {
            icon: ShieldCheck,
            title: "Никакого исполнения на сервере",
            desc: "Скрипты хранятся в приватном Storage как инертные файлы, проверяются по расширению и отдаются с SHA-256.",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-xl border border-line-subtle bg-surface-1 p-5">
              <Icon className="h-5 w-5 text-emerald-400" />
              <h2 className="mt-3 text-sm font-semibold text-zinc-100">{item.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{item.desc}</p>
            </div>
          );
        })}
      </section>

      {/* Categories strip */}
      {categories.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between">
            <h2 className="text-xl font-semibold tracking-tight text-zinc-100">Направления</h2>
            <Link href="/lessons" className="text-xs text-emerald-400 hover:underline">
              Весь каталог →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/lessons?category=${encodeURIComponent(cat.slug)}`}
                className="rounded-xl border border-line-subtle bg-surface-1 p-4 transition-colors hover:border-emerald-500/40 hover:bg-surface-2/60"
              >
                <div className="font-mono text-sm font-semibold text-zinc-100">{cat.name}</div>
                {cat.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-zinc-500">{cat.description}</p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Lessons */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-semibold tracking-tight text-zinc-100">Актуальные уроки</h2>
          <Link href="/lessons" className="text-xs text-emerald-400 hover:underline">
            Смотреть все →
          </Link>
        </div>
        {catalog.lessons.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line-strong bg-surface-1 p-8 text-center text-sm text-zinc-500">
            Опубликованных уроков пока нет. Войдите под аккаунтом администратора и создайте первый урок.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {catalog.lessons.slice(0, 4).map((lesson) => (
              <LessonCard key={lesson.id} lesson={lesson} />
            ))}
          </div>
        )}
      </section>

      {/* Courses */}
      {courses.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight text-zinc-100">Курсы</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {courses.slice(0, 3).map((course) => (
              <Link
                key={course.id}
                href={`/courses/${course.slug}`}
                className="rounded-xl border border-line-subtle bg-surface-1 p-5 transition-colors hover:border-line-strong hover:bg-surface-2/60"
              >
                <div className="font-mono text-xs text-emerald-400">
                  {course.category?.name ?? "Курс"} · {course.lesson_count} урок(ов)
                </div>
                <h3 className="mt-2 text-base font-semibold text-zinc-100">{course.title}</h3>
                {course.subtitle && (
                  <p className="mt-1 text-xs text-zinc-400">{course.subtitle}</p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
