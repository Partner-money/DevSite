import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import {
  buildStoragePath,
  inferAttachmentRole,
  validateUploadedFile,
} from "@/lib/files";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { uuidParamSchema } from "@/lib/validation";
import type { AttachmentRole } from "@/types/database";

const VALID_ROLES = new Set<AttachmentRole>([
  "setup",
  "readme",
  "cleanup",
  "verify",
  "archive",
  "resource",
]);

/**
 * Загрузка практических файлов администратором.
 * КРИТИЧНО: файлы НЕ исполняются на сервере — только валидируются, хешируются
 * и сохраняются как инертные объекты в приватном бакете Supabase Storage.
 */
export async function POST(request: Request) {
  const auth = await requireApiAdmin();
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Ожидался запрос multipart/form-data" }, { status: 400 });
  }

  const rawLessonId = formData.get("lesson_id");
  const parsedLessonId = uuidParamSchema.safeParse(rawLessonId);
  if (!parsedLessonId.success) {
    return NextResponse.json({ error: "Некорректный lesson_id" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Файл не прикреплён" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const validation = validateUploadedFile(file.name, buffer);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: lesson } = await supabase
    .from("lessons")
    .select("id")
    .eq("id", parsedLessonId.data)
    .maybeSingle();

  if (!lesson) {
    return NextResponse.json({ error: "Урок не найден" }, { status: 404 });
  }

  const requestedRole = String(formData.get("file_role") ?? "").trim() as AttachmentRole;
  const fileRole: AttachmentRole = VALID_ROLES.has(requestedRole)
    ? requestedRole
    : inferAttachmentRole(validation.filename);
  const description = String(formData.get("description") ?? "").trim().slice(0, 400) || null;

  const storagePath = buildStoragePath(parsedLessonId.data, validation.ext);

  const adminClient = createSupabaseAdminClient();
  const { error: uploadError } = await adminClient.storage
    .from("lesson-files")
    .upload(storagePath, buffer, {
      contentType: "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: `Ошибка загрузки в Storage: ${uploadError.message}` },
      { status: 500 }
    );
  }

  const { data: attachment, error: dbError } = await supabase
    .from("lesson_attachments")
    .insert({
      lesson_id: parsedLessonId.data,
      filename: validation.filename,
      storage_path: storagePath,
      mime_type: validation.mimeType,
      file_size: buffer.length,
      file_role: fileRole,
      sha256_hash: validation.sha256,
      description,
      uploaded_by: auth.user.id,
    })
    .select()
    .single();

  if (dbError) {
    await adminClient.storage.from("lesson-files").remove([storagePath]);
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ attachment }, { status: 201 });
}
