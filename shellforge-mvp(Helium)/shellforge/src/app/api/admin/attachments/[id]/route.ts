import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { uuidParamSchema } from "@/lib/validation";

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
    return NextResponse.json({ error: "Некорректный ID файла" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: existing } = await supabase
    .from("lesson_attachments")
    .select("storage_path")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Файл не найден" }, { status: 404 });
  }

  const { error } = await supabase
    .from("lesson_attachments")
    .delete()
    .eq("id", parsedId.data);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const adminClient = createSupabaseAdminClient();
  await adminClient.storage.from("lesson-files").remove([existing.storage_path]);

  return NextResponse.json({ ok: true });
}
