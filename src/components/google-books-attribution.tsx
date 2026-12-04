export function GoogleBooksAttribution({ volumeId }: { volumeId: string | null }) {
  if (!volumeId) return null;
  return <a href={`https://books.google.com/books?id=${encodeURIComponent(volumeId)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-sm text-xs text-muted-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
    {/* Logotipo oficial fornecido pelo Google. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="https://books.google.com/googlebooks/images/poweredby.png" alt="Powered by Google" width="62" height="30" className="dark:rounded dark:bg-branding" />
    Ver no Google Books
  </a>;
}
