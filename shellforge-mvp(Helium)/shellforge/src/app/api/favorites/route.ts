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
  const { error } = await supabase
    .from("user_favorites")
    .upsert(
      { user_id: auth.user.id, lesson_id: parsedId.data },
      { onConflict: "user_id,lesson_id" }
    );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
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
  const { error } = await supabase
    .from("user_favorites")
    .delete()
    .eq("user_id", auth.user.id)
    .eq("lesson_id", parsedId.data);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
