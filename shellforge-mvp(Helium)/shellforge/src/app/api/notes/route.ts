import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { noteSchema, uuidParamSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const auth = await requireApiUser();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const parsedId = uuidParamSchema.safeParse(searchParams.get("lesson_id"));
  if (!parsedId.success) {
    return NextResponse.json({ error: "Некорректный lesson_id" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("user_notes")
    .select("*")
    .eq("user_id", auth.user.id)
    .eq("lesson_id", parsedId.data)
    .maybeSingle();

  return NextResponse.json({ note: data ?? null });
}

export async function PUT(request: Request) {
  const auth = await requireApiUser();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = noteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Некорректные данные" },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("user_notes")
    .upsert(
      {
        user_id: auth.user.id,
        lesson_id: parsed.data.lesson_id,
        content: parsed.data.content,
      },
      { onConflict: "user_id,lesson_id" }
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ note: data });
}
