import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { lessonSchema, uuidParamSchema } from "@/lib/validation";
import { extractYouTubeVideoId } from "@/lib/youtube";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAdmin();
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const parsedId = uuidParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Некорректный ID урока" }, { status: 400 });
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
  const { data: existing } = await supabase
    .from("lessons")
    .select("published_at")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Урок не найден" }, { status: 404 });
  }

  const { data, error } = await supabase
    .from("lessons")
    .update({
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
      published_at:
        v.status === "published"
          ? existing.published_at ?? new Date().toISOString()
          : existing.published_at,
    })
    .eq("id", parsedId.data)
    .select()
    .single();

  if (error) {
    const status = error.code === "23505" ? 409 : 500;
    const msg = error.code === "23505" ? "Урок с таким slug уже существует." : error.message;
    return NextResponse.json({ error: msg }, { status });
  }

  return NextResponse.json({ lesson: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAdmin();
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const parsedId = uuidParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Некорректный ID урока" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: attachments } = await supabase
    .from("lesson_attachments")
    .select("storage_path")
    .eq("lesson_id", parsedId.data);

  const { error } = await supabase.from("lessons").delete().eq("id", parsedId.data);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Удаляем осиротевшие файлы из Storage
  const paths = (attachments ?? []).map((a) => a.storage_path).filter(Boolean);
  if (paths.length > 0) {
    const adminClient = createSupabaseAdminClient();
    await adminClient.storage.from("lesson-files").remove(paths);
  }

  return NextResponse.json({ ok: true });
}
