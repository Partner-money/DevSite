import { NextResponse } from "next/server";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { buildContentDisposition } from "@/lib/files";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import { uuidParamSchema } from "@/lib/validation";

/**
 * Безопасное скачивание вложений из ПРИВАТНОГО Storage-бакета `lesson-files`.
 * Скрипты отдаются исключительно как статический бинарный поток (attachment + nosniff)
 * и НИКОГДА не исполняются на сервере.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase не настроен" }, { status: 503 });
  }

  const { id } = await context.params;
  const parsedId = uuidParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Некорректный идентификатор файла" }, { status: 400 });
  }

  const { profile } = await getCurrentUserAndProfile();
  const isAdmin = profile?.role === "admin";

  const supabase = await createSupabaseServerClient();
  const { data: attachment, error: attErr } = await supabase
    .from("lesson_attachments")
    .select("id, filename, storage_path, file_size, lesson_id, lessons!inner(status)")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (attErr || !attachment) {
    return NextResponse.json({ error: "Файл не найден" }, { status: 404 });
  }

  const lessonRelation = attachment.lessons as unknown as { status: string } | { status: string }[];
  const lessonStatus = Array.isArray(lessonRelation) ? lessonRelation[0]?.status : lessonRelation?.status;

  if (lessonStatus !== "published" && !isAdmin) {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }

  // Используем service_role только после проверки прав доступа, т.к. бакет приватный
  const adminClient = createSupabaseAdminClient();
  const { data: blob, error: dlError } = await adminClient.storage
    .from("lesson-files")
    .download(attachment.storage_path);

  if (dlError || !blob) {
    return NextResponse.json({ error: "Файл недоступен в хранилище" }, { status: 404 });
  }

  const arrayBuffer = await blob.arrayBuffer();

  return new NextResponse(arrayBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": buildContentDisposition(attachment.filename),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
      "Content-Length": String(arrayBuffer.byteLength),
    },
  });
}
