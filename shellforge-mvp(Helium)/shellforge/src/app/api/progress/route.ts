import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { progressSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Некорректные данные" },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const { lesson_id, status } = parsed.data;

  // Проверяем, что урок существует и доступен пользователю (RLS)
  const { data: lesson } = await supabase
    .from("lessons")
    .select("id")
    .eq("id", lesson_id)
    .maybeSingle();
  if (!lesson) {
    return NextResponse.json({ error: "Урок не найден" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("user_progress")
    .upsert(
      {
        user_id: auth.user.id,
        lesson_id,
        status,
        completed_at: status === "completed" ? now : null,
        last_opened_at: now,
      },
      { onConflict: "user_id,lesson_id" }
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase
    .from("profiles")
    .update({ last_lesson_id: lesson_id, last_viewed_at: now })
    .eq("id", auth.user.id);

  return NextResponse.json({ progress: data });
}
