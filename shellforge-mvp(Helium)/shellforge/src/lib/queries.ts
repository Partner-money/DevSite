import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import type {
  Category,
  Course,
  Difficulty,
  Lesson,
  LessonAttachment,
  LessonWithMeta,
  ProgressStatus,
  UserNote,
} from "@/types/database";

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  return (data as Category[]) ?? [];
}

export async function getPublishedCourses(): Promise<(Course & { lesson_count: number })[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createSupabaseServerClient();

  const { data: courses } = await supabase
    .from("courses")
    .select("*, category:categories(*)")
    .eq("is_published", true)
    .order("sort_order", { ascending: true });

  const { data: lessonRows } = await supabase
    .from("lessons")
    .select("course_id")
    .eq("status", "published")
    .not("course_id", "is", null);

  const countMap = new Map<string, number>();
  for (const row of lessonRows ?? []) {
    if (row.course_id) {
      countMap.set(row.course_id, (countMap.get(row.course_id) ?? 0) + 1);
    }
  }

  return ((courses as Course[]) ?? []).map((c) => ({
    ...c,
    lesson_count: countMap.get(c.id) ?? 0,
  }));
}

export interface CatalogFilterParams {
  q?: string;
  category?: string;
  difficulty?: string;
  topic?: string;
}

export async function getCatalogLessons(
  filters: CatalogFilterParams,
  userId?: string | null
): Promise<{ lessons: LessonWithMeta[]; availableTopics: string[] }> {
  if (!isSupabaseConfigured()) return { lessons: [], availableTopics: [] };
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("lessons")
    .select("*, category:categories(*), course:courses(id, slug, title)")
    .eq("status", "published")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (filters.difficulty && ["beginner", "intermediate", "advanced"].includes(filters.difficulty)) {
    query = query.eq("difficulty", filters.difficulty as Difficulty);
  }

  if (filters.topic && filters.topic.trim()) {
    query = query.contains("topics", [filters.topic.trim().toLowerCase()]);
  }

  if (filters.category && filters.category.trim()) {
    const { data: cat } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", filters.category.trim())
      .maybeSingle();
    if (!cat) {
      return { lessons: [], availableTopics: [] };
    }
    query = query.eq("category_id", cat.id);
  }

  const { data: rawLessons } = await query;
  let lessons = (rawLessons as Lesson[]) ?? [];

  // Безопасная серверная фильтрация по поисковой строке (избегаем PostgREST filter injection)
  if (filters.q && filters.q.trim()) {
    const needle = filters.q.trim().toLowerCase();
    lessons = lessons.filter((l) => {
      const hay = [
        l.title,
        l.summary,
        l.content_markdown,
        l.category?.name ?? "",
        ...(l.topics ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(needle);
    });
  }

  // Собираем список всех тем из опубликованных уроков для фильтра
  const { data: topicRows } = await supabase
    .from("lessons")
    .select("topics")
    .eq("status", "published");
  const topicSet = new Set<string>();
  for (const row of topicRows ?? []) {
    for (const t of (row.topics as string[]) ?? []) {
      topicSet.add(t);
    }
  }

  // Счётчики вложений
  const lessonIds = lessons.map((l) => l.id);
  const attachCount = new Map<string, number>();
  if (lessonIds.length > 0) {
    const { data: attRows } = await supabase
      .from("lesson_attachments")
      .select("lesson_id")
      .in("lesson_id", lessonIds);
    for (const row of attRows ?? []) {
      attachCount.set(row.lesson_id, (attachCount.get(row.lesson_id) ?? 0) + 1);
    }
  }

  // Прогресс и избранное авторизованного пользователя
  const progressMap = new Map<string, ProgressStatus>();
  const favoriteSet = new Set<string>();
  if (userId && lessonIds.length > 0) {
    const [{ data: prog }, { data: favs }] = await Promise.all([
      supabase
        .from("user_progress")
        .select("lesson_id, status")
        .eq("user_id", userId)
        .in("lesson_id", lessonIds),
      supabase
        .from("user_favorites")
        .select("lesson_id")
        .eq("user_id", userId)
        .in("lesson_id", lessonIds),
    ]);
    for (const p of prog ?? []) {
      progressMap.set(p.lesson_id, p.status as ProgressStatus);
    }
    for (const f of favs ?? []) {
      favoriteSet.add(f.lesson_id);
    }
  }

  const enriched: LessonWithMeta[] = lessons.map((l) => ({
    ...l,
    attachment_count: attachCount.get(l.id) ?? 0,
    progress_status: progressMap.get(l.id) ?? null,
    is_favorite: favoriteSet.has(l.id),
  }));

  return {
    lessons: enriched,
    availableTopics: Array.from(topicSet).sort(),
  };
}

export async function getLessonDetailBySlug(
  slug: string,
  userId?: string | null,
  isAdmin = false
): Promise<{
  lesson: Lesson;
  attachments: LessonAttachment[];
  progressStatus: ProgressStatus | null;
  isFavorite: boolean;
  noteContent: string;
  courseLessons: Pick<Lesson, "id" | "slug" | "title" | "sort_order">[];
} | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("lessons")
    .select("*, category:categories(*), course:courses(id, slug, title)")
    .eq("slug", slug);

  if (!isAdmin) {
    query = query.eq("status", "published");
  }

  const { data: lesson } = await query.maybeSingle();
  if (!lesson) return null;

  const [{ data: attachments }, courseLessonsRes] = await Promise.all([
    supabase
      .from("lesson_attachments")
      .select("*")
      .eq("lesson_id", lesson.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    lesson.course_id
      ? supabase
          .from("lessons")
          .select("id, slug, title, sort_order")
          .eq("course_id", lesson.course_id)
          .eq("status", "published")
          .order("sort_order", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  let progressStatus: ProgressStatus | null = null;
  let isFavorite = false;
  let noteContent = "";

  if (userId) {
    const [progRes, favRes, noteRes] = await Promise.all([
      supabase
        .from("user_progress")
        .select("status")
        .eq("user_id", userId)
        .eq("lesson_id", lesson.id)
        .maybeSingle(),
      supabase
        .from("user_favorites")
        .select("lesson_id")
        .eq("user_id", userId)
        .eq("lesson_id", lesson.id)
        .maybeSingle(),
      supabase
        .from("user_notes")
        .select("content")
        .eq("user_id", userId)
        .eq("lesson_id", lesson.id)
        .maybeSingle(),
    ]);
    progressStatus = (progRes.data?.status as ProgressStatus | undefined) ?? null;
    isFavorite = Boolean(favRes.data);
    noteContent = (noteRes.data as Pick<UserNote, "content"> | null)?.content ?? "";
  }

  return {
    lesson: lesson as Lesson,
    attachments: (attachments as LessonAttachment[]) ?? [],
    progressStatus,
    isFavorite,
    noteContent,
    courseLessons: (courseLessonsRes.data as Pick<Lesson, "id" | "slug" | "title" | "sort_order">[]) ?? [],
  };
}
