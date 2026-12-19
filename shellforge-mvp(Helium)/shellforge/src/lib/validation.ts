import { z } from "zod";
import { extractYouTubeVideoId } from "@/lib/youtube";

const slugSchema = z
  .string()
  .trim()
  .min(2, "Минимум 2 символа")
  .max(90, "Максимум 90 символов")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug: только строчные латинские буквы, цифры и дефисы");

export const categorySchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(1, "Укажите название").max(80),
  description: z.string().trim().max(500).optional().nullable(),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
});

export const courseSchema = z.object({
  category_id: z.string().uuid("Выберите категорию"),
  slug: slugSchema,
  title: z.string().trim().min(2, "Минимум 2 символа").max(160),
  subtitle: z.string().trim().max(240).optional().nullable(),
  description: z.string().trim().max(4000).default(""),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  is_published: z.boolean().default(false),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
});

export const lessonSchema = z
  .object({
    course_id: z.string().uuid().optional().nullable().or(z.literal("")),
    category_id: z.string().uuid("Выберите категорию"),
    slug: slugSchema,
    title: z.string().trim().min(2, "Минимум 2 символа").max(200),
    summary: z.string().trim().max(600).default(""),
    topics: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
    youtube_url: z.string().trim().max(400).optional().nullable().or(z.literal("")),
    duration_minutes: z.coerce.number().int().min(0).max(600).optional().nullable(),
    content_markdown: z.string().max(100000).default(""),
    lab_goal: z.string().trim().max(2000).optional().nullable().or(z.literal("")),
    lab_directory: z.string().trim().max(200).optional().nullable().or(z.literal("")),
    lab_instructions: z.string().trim().max(10000).optional().nullable().or(z.literal("")),
    status: z.enum(["draft", "published"]).default("draft"),
    sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  })
  .superRefine((data, ctx) => {
    if (data.youtube_url && data.youtube_url.length > 0) {
      if (!extractYouTubeVideoId(data.youtube_url)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["youtube_url"],
          message: "Укажите корректную ссылку на YouTube (youtube.com/watch?v=... или youtu.be/...)",
        });
      }
    }
  });

export const noteSchema = z.object({
  lesson_id: z.string().uuid(),
  content: z.string().max(20000, "Заметка не может превышать 20 000 символов"),
});

export const progressSchema = z.object({
  lesson_id: z.string().uuid(),
  status: z.enum(["in_progress", "completed"]),
});

export const uuidParamSchema = z.string().uuid();
