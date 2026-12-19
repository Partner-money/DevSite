import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import type { Profile } from "@/types/database";

export async function getCurrentUserAndProfile(): Promise<{
  user: { id: string; email?: string } | null;
  profile: Profile | null;
}> {
  if (!isSupabaseConfigured()) {
    return { user: null, profile: null };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return {
    user: { id: user.id, email: user.email },
    profile: (profile as Profile | null) ?? null,
  };
}

export async function requirePageUser(nextPath = "/dashboard") {
  const { user, profile } = await getCurrentUserAndProfile();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return { user, profile };
}

export async function requirePageAdmin() {
  const { user, profile } = await getCurrentUserAndProfile();
  if (!user) {
    redirect("/login?next=/admin");
  }
  if (!profile || profile.role !== "admin") {
    redirect("/dashboard?error=forbidden");
  }
  return { user, profile };
}

export async function requireApiUser() {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase не настроен", status: 503 as const, user: null, profile: null };
  }
  const { user, profile } = await getCurrentUserAndProfile();
  if (!user) {
    return { error: "Требуется авторизация", status: 401 as const, user: null, profile: null };
  }
  return { error: null, status: 200 as const, user, profile };
}

export async function requireApiAdmin() {
  const auth = await requireApiUser();
  if (auth.error) return auth;
  if (!auth.profile || auth.profile.role !== "admin") {
    return { error: "Недостаточно прав (требуется роль admin)", status: 403 as const, user: null, profile: null };
  }
  return auth;
}
