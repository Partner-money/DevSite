import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getCurrentUserAndProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/utils";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ShellForge — Практическая платформа Linux, Bash, Git, Docker и DevOps",
  description:
    "Учитесь по принципу Learn by Doing: видеоуроки, Markdown-конспекты и реальные практические сценарии в изолированном Linux-окружении.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const configured = isSupabaseConfigured();
  const { user, profile } = configured
    ? await getCurrentUserAndProfile()
    : { user: null, profile: null };

  return (
    <html lang="ru" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="flex min-h-screen flex-col font-sans">
        <SiteHeader
          user={user}
          role={profile?.role ?? null}
          displayName={profile?.full_name ?? null}
          configured={configured}
        />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
