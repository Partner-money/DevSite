export type UserRole = "student" | "admin";
export type Difficulty = "beginner" | "intermediate" | "advanced";
export type LessonStatus = "draft" | "published";
export type ProgressStatus = "in_progress" | "completed";
export type AttachmentRole = "setup" | "readme" | "cleanup" | "verify" | "archive" | "resource";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  last_lesson_id: string | null;
  last_viewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  sort_order: number;
  created_at: string;
}

export interface Course {
  id: string;
  category_id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string;
  difficulty: Difficulty;
  is_published: boolean;
  sort_order: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  category?: Category;
}

export interface Lesson {
  id: string;
  course_id: string | null;
  category_id: string;
  slug: string;
  title: string;
  summary: string;
  topics: string[];
  difficulty: Difficulty;
  youtube_url: string | null;
  youtube_video_id: string | null;
  duration_minutes: number | null;
  content_markdown: string;
  lab_goal: string | null;
  lab_directory: string | null;
  lab_instructions: string | null;
  status: LessonStatus;
  sort_order: number;
  author_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  category?: Category;
  course?: Pick<Course, "id" | "slug" | "title"> | null;
}

export interface LessonAttachment {
  id: string;
  lesson_id: string;
  filename: string;
  storage_path: string;
  mime_type: string;
  file_size: number;
  file_role: AttachmentRole;
  sha256_hash: string | null;
  description: string | null;
  sort_order: number;
  uploaded_by: string | null;
  created_at: string;
}

export interface UserProgress {
  user_id: string;
  lesson_id: string;
  status: ProgressStatus;
  completed_at: string | null;
  last_opened_at: string;
  updated_at: string;
}

export interface UserFavorite {
  user_id: string;
  lesson_id: string;
  created_at: string;
}

export interface UserNote {
  id: string;
  user_id: string;
  lesson_id: string;
  content: string;
  updated_at: string;
}

export interface LessonWithMeta extends Lesson {
  progress_status?: ProgressStatus | null;
  is_favorite?: boolean;
  attachment_count?: number;
}
