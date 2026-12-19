import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
      <span className="font-mono text-sm text-emerald-400">404 // NOT_FOUND</span>
      <h1 className="mt-3 text-2xl font-semibold text-zinc-100">Страница не найдена</h1>
      <p className="mt-2 text-sm text-zinc-400">
        Возможно, урок был переименован, переведён в черновик или удалён.
      </p>
      <Link href="/lessons" className="mt-6">
        <Button variant="primary">Перейти в каталог уроков</Button>
      </Link>
    </div>
  );
}
