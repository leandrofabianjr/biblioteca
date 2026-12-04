"use client";

import { BookOpen } from "lucide-react";
import { useState } from "react";

export function BookCover({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground" aria-label="Capa indisponível"><BookOpen aria-hidden="true" className="size-5" /></span>;
  // A URL é validada no servidor ao salvar o item.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="Capa do livro" onError={() => setFailed(true)} className="h-20 w-14 shrink-0 rounded-md object-contain" />;
}
