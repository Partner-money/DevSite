import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { LessonForm } from "@/components/admin/LessonForm";
import { AttachmentManager } from "@/components/admin/AttachmentManager";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { uuidParamSchema } from "@/lib/validation";
import type { Category, Course, Lesson, LessonAttachment } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function EditLessonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuidParamSchema.safeParse(id).success) notFound();

  const supabase = await createSupabaseServerClient();
  const [lessonRes, categoriesRes, coursesRes, attachmentsRes] = await Promise.all([
    supabase.from("lessons").select("*").eq("id", id).maybeSingle(),
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    supabase.from("courses").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("lesson_attachments")
      .select("*")
      .eq("lesson_id", id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);

  if (!lessonRes.data) notFound();
  const lesson = lessonRes.data as Lesson;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200">
          <ArrowLeft className="h-3.5 w-3.5" />
          К списку уроков
        </Link>
        <Link
          href={`/lessons/${lesson.slug}`}
          className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:underline"
        >
          Открыть предпросмотр <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <AttachmentManager
        lessonId={lesson.id}
        initialAttachments={(attachmentsRes.data as LessonAttachment[]) ?? []}
      />

      <LessonForm
        mode="edit"
        initialLesson={lesson}
        categories={(categoriesRes.data as Category[]) ?? []}
        courses={(coursesRes.data as Course[]) ?? []}
      />
    </div>
  );
}
