#!/usr/bin/env node
/**
 * Загружает практические файлы из labs/lesson-find-troubleshooting/
 * в приватный Storage-бакет `lesson-files` и регистрирует их в `lesson_attachments`.
 *
 * Запуск:
 *   npm run seed:labs
 *
 * Требуются переменные в .env.local (или в окружении):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("Ошибка: задайте NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY в .env.local");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const LESSON_SLUG = "find-troubleshooting";
const LAB_DIR = path.resolve(process.cwd(), "labs/lesson-find-troubleshooting");

const FILES = [
  { filename: "README.md", role: "readme", mime: "text/markdown", description: "Инструкция, сценарий инцидента и рекомендации по безопасности", order: 1 },
  { filename: "setup.sh", role: "setup", mime: "text/x-shellscript", description: "Безопасное создание изолированного учебного окружения (без sudo)", order: 2 },
  { filename: "verify.sh", role: "verify", mime: "text/x-shellscript", description: "Самопроверка решения: 6 автоматических тестов с подсказками", order: 3 },
  { filename: "cleanup.sh", role: "cleanup", mime: "text/x-shellscript", description: "Безопасное удаление каталога лаборатории по маркеру", order: 4 },
  { filename: "lesson-find-troubleshooting.zip", role: "archive", mime: "application/zip", description: "Полный комплект лаборатории одним архивом", order: 5 },
];

async function main() {
  const { data: lesson, error: lessonError } = await supabase
    .from("lessons")
    .select("id, slug, title")
    .eq("slug", LESSON_SLUG)
    .single();

  if (lessonError || !lesson) {
    console.error(`Урок "${LESSON_SLUG}" не найден. Сначала выполните supabase/seed.sql.`);
    process.exit(1);
  }

  console.log(`Загрузка файлов для урока: ${lesson.title} (${lesson.id})`);

  for (const item of FILES) {
    const filePath = path.join(LAB_DIR, item.filename);
    if (!fs.existsSync(filePath)) {
      console.warn(`Пропуск: файл не найден ${filePath}`);
      continue;
    }

    const buffer = fs.readFileSync(filePath);
    const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");

    // Проверяем, не загружен ли уже этот файл с тем же именем
    const { data: existing } = await supabase
      .from("lesson_attachments")
      .select("id, sha256_hash, storage_path")
      .eq("lesson_id", lesson.id)
      .eq("filename", item.filename)
      .maybeSingle();

    if (existing && existing.sha256_hash === sha256) {
      console.log(`  [SKIP] ${item.filename} (уже загружен, SHA-256 совпадает)`);
      continue;
    }

    const ext = path.extname(item.filename).replace(".", "").toLowerCase() || "bin";
    const storagePath = `lessons/${lesson.id}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("lesson-files")
      .upload(storagePath, buffer, {
        contentType: "application/octet-stream",
        upsert: false,
      });

    if (uploadError) {
      console.error(`  [ERR] Storage upload ${item.filename}:`, uploadError.message);
      process.exit(1);
    }

    if (existing) {
      await supabase
        .from("lesson_attachments")
        .update({
          storage_path: storagePath,
          mime_type: item.mime,
          file_size: buffer.length,
          sha256_hash: sha256,
          file_role: item.role,
          description: item.description,
          sort_order: item.order,
        })
        .eq("id", existing.id);

      await supabase.storage.from("lesson-files").remove([existing.storage_path]);
      console.log(`  [UPD]  ${item.filename} (${buffer.length} B, sha256:${sha256.slice(0, 12)}...)`);
    } else {
      const { error: insertError } = await supabase.from("lesson_attachments").insert({
        lesson_id: lesson.id,
        filename: item.filename,
        storage_path: storagePath,
        mime_type: item.mime,
        file_size: buffer.length,
        file_role: item.role,
        sha256_hash: sha256,
        description: item.description,
        sort_order: item.order,
      });

      if (insertError) {
        await supabase.storage.from("lesson-files").remove([storagePath]);
        console.error(`  [ERR] DB insert ${item.filename}:`, insertError.message);
        process.exit(1);
      }
      console.log(`  [OK]   ${item.filename} (${buffer.length} B, sha256:${sha256.slice(0, 12)}...)`);
    }
  }

  console.log("Готово! Файлы лаборатории загружены в приватный бакет lesson-files.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
