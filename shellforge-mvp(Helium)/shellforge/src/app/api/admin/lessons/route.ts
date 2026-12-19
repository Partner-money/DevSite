import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { lessonSchema } from "@/lib/validation";
import { extractYouTubeVideoId } from "@/lib/youtube";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("lessons")
    .select("*, category:categories(*), course:courses(id, slug, title)")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ lessons: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireApiAdmin();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = lessonSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте заполнение полей" },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const youtubeId = v.youtube_url ? extractYouTubeVideoId(v.youtube_url) : null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("lessons")
    .insert({
      title: v.title,
      slug: v.slug,
      category_id: v.category_id,
      course_id: v.course_id || null,
      summary: v.summary,
      topics: v.topics,
      difficulty: v.difficulty,
      youtube_url: v.youtube_url || null,
      youtube_video_id: youtubeId,
      duration_minutes: v.duration_minutes ?? null,
      content_markdown: v.content_markdown,
      lab_goal: v.lab_goal || null,
      lab_directory: v.lab_directory || null,
      lab_instructions: v.lab_instructions || null,
      status: v.status,
      sort_order: v.sort_order,
      author_id: auth.user.id,
      published_at: v.status === "published" ? new Date().toISOString() : null,
    })
    .select()
    .single();

  if (error) {
    const status = error.code === "23505" ? 409 : 500;
    const msg = error.code === "23505" ? "Урок с таким slug уже существует." : error.message;
    return NextResponse.json({ error: msg }, { status });
  }

  return NextResponse.json({ lesson: data }, { status: 201 });
}
