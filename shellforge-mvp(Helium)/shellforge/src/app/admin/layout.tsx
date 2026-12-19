import { ShieldCheck } from "lucide-react";
import { AdminNav } from "@/components/admin/AdminNav";
import { requirePageAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Строгая серверная проверка роли admin на каждом входе в /admin/*
  const { profile } = await requirePageAdmin();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-xs text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Панель автора · role={profile.role}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100">
            Управление платформой
          </h1>
        </div>
      </div>

      <AdminNav />
      {children}
    </div>
  );
}
