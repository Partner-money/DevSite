import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { uuidParamSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsedId = uuidParamSchema.safeParse(body?.lesson_id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Некорректный lesson_id" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const lessonId = parsedId.data;
  const now = new Date().toISOString();

  await supabase
    .from("profiles")
    .update({ last_lesson_id: lessonId, last_viewed_at: now })
    .eq("id", auth.user.id);

  // Если записи прогресса ещё нет — отмечаем урок как "in_progress"
  const { data: existing } = await supabase
    .from("user_progress")
    .select("status")
    .eq("user_id", auth.user.id)
    .eq("lesson_id", lessonId)
    .maybeSingle();

  if (!existing) {
    await supabase.from("user_progress").insert({
      user_id: auth.user.id,
      lesson_id: lessonId,
      status: "in_progress",
      last_opened_at: now,
    });
  } else {
    await supabase
      .from("user_progress")
      .update({ last_opened_at: now })
      .eq("user_id", auth.user.id)
      .eq("lesson_id", lessonId);
  }

  return NextResponse.json({ ok: true });
}
