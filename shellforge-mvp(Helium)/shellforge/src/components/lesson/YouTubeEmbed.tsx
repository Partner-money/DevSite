import { PlayCircle } from "lucide-react";
import { buildYouTubeEmbedUrl } from "@/lib/youtube";

export function YouTubeEmbed({
  videoId,
  title,
}: {
  videoId: string | null;
  title: string;
}) {
  if (!videoId) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface-1 px-6 text-center">
        <PlayCircle className="h-8 w-8 text-zinc-600" />
        <p className="mt-2 text-sm text-zinc-400">
          К этому уроку пока не прикреплено видео — используйте конспект и практические материалы ниже.
        </p>
      </div>
    );
  }

  let embedSrc = "";
  try {
    embedSrc = buildYouTubeEmbedUrl(videoId);
  } catch {
    return null;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line-subtle bg-black shadow-lg">
      <div className="relative aspect-video w-full">
        <iframe
          src={embedSrc}
          title={`Видеоурок: ${title}`}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      </div>
    </div>
  );
}
