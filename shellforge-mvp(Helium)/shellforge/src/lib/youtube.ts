const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
]);

const VIDEO_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

/**
 * Извлекает и строго проверяет 11-символьный YouTube video ID.
 * Отклоняет любые посторонние домены и невалидные ссылки.
 */
export function extractYouTubeVideoId(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }
  if (!ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
    return null;
  }

  let candidate: string | null = null;
  const host = parsed.hostname.toLowerCase();

  if (host === "youtu.be") {
    candidate = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (parsed.pathname === "/watch") {
    candidate = parsed.searchParams.get("v");
  } else if (parsed.pathname.startsWith("/embed/")) {
    candidate = parsed.pathname.split("/")[2] ?? null;
  } else if (parsed.pathname.startsWith("/shorts/")) {
    candidate = parsed.pathname.split("/")[2] ?? null;
  } else if (parsed.pathname.startsWith("/live/")) {
    candidate = parsed.pathname.split("/")[2] ?? null;
  }

  if (!candidate || !VIDEO_ID_REGEX.test(candidate)) {
    return null;
  }
  return candidate;
}

export function buildYouTubeEmbedUrl(videoId: string): string {
  if (!VIDEO_ID_REGEX.test(videoId)) {
    throw new Error("Invalid YouTube video ID");
  }
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`;
}
