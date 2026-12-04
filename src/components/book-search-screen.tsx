"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { BookOpen, Search } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/ui/loading-state";
import { bookSearchSchema, type BookSearchInput, type BookSearchQuery, type BookSearchResponse } from "@/dto/book-search";
import { searchBooks } from "@/lib/book-search";

type BookResult = BookSearchResponse["items"][number];

type Props = {
  onCancel: () => void;
  onSelect: (book: BookResult) => void;
};

function Cover({ source }: { source?: string }) {
  const [failed, setFailed] = useState(false);
  let url: URL | undefined;
  try {
    if (source) {
      const candidate = new URL(source);
      if (["http:", "https:"].includes(candidate.protocol) && (candidate.hostname === "books.google.com" || candidate.hostname.endsWith(".googleusercontent.com"))) {
        candidate.protocol = "https:";
        url = candidate;
      }
    }
  } catch { /* Dados externos podem conter URLs inválidas. */ }

  if (!url || failed) return <div className="flex aspect-[2/3] w-20 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground" aria-label="Capa indisponível"><BookOpen aria-hidden="true" /></div>;
  // A URL é validada acima e a imagem é carregada diretamente da origem do Google.
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="Capa do livro" className="aspect-[2/3] w-20 shrink-0 rounded-md object-contain" src={url.href} onError={() => setFailed(true)} />;
}

export function BookSearchScreen({ onCancel, onSelect }: Props) {
  const form = useForm<BookSearchInput, unknown, BookSearchQuery>({
    defaultValues: { isbn: "", title: "", author: "", startIndex: 0 },
    resolver: zodResolver(bookSearchSchema),
  });
  const [data, setData] = useState<BookSearchResponse | null>(null);
  const [query, setQuery] = useState<BookSearchQuery | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function search(values: BookSearchQuery) {
    setPending(true);
    setError("");
    try {
      const result = await searchBooks(values);
      if (!result.ok) {
        setError(result.error === "limit" ? "O limite de consultas foi atingido. Tente novamente mais tarde." : "Não foi possível realizar a busca. Tente novamente.");
        return;
      }
      setQuery(values);
      setData(result.data);
    } catch {
      setError("Não foi possível realizar a busca. Tente novamente.");
    } finally {
      setPending(false);
    }
  }

  return <div className="space-y-6">
    <div><h2 className="text-xl font-semibold">Buscar livro</h2><p className="mt-1 text-sm text-muted-foreground">Encontre uma edição por ISBN, título ou autor.</p></div>
    <form className="space-y-4 rounded-xl bg-card p-4" onSubmit={form.handleSubmit((values) => search({ ...values, startIndex: 0 }))}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {([["isbn", "ISBN"], ["title", "Título"], ["author", "Autor"]] as const).map(([name, label]) => <Controller key={name} control={form.control} name={name} render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={`book-search-${name}`}>{label}</FieldLabel><Input {...field} id={`book-search-${name}`} aria-invalid={fieldState.invalid} value={field.value ?? ""} />{fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}</Field>} />)}
      </div>
      {form.formState.errors.root ? <FieldError errors={[form.formState.errors.root]} /> : null}
      <div className="flex flex-wrap items-center justify-between gap-3"><Button disabled={pending} type="submit"><Search aria-hidden="true" data-icon="inline-start" />Buscar livros</Button>
        {/* Logotipo oficial exigido pelas diretrizes de marca do Google Books. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="Powered by Google" src="https://books.google.com/googlebooks/images/poweredby.png" width="62" height="30" className="dark:rounded dark:bg-branding" />
      </div>
    </form>
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    {pending ? <LoadingState label="Buscando livros..." variant="inline" /> : null}
    {!pending && data ? <section aria-label="Resultados da busca" className="space-y-3">
      <p role="status" className="text-sm text-muted-foreground">{data.totalItems === 0 ? "Nenhum livro encontrado. Tente outros termos." : `${data.totalItems.toLocaleString("pt-BR")} resultados encontrados.`}</p>
      {data.items.map((book) => {
        const info = book.volumeInfo;
        const isbn = info?.industryIdentifiers?.filter((entry) => entry.type === "ISBN_10" || entry.type === "ISBN_13").map((entry) => entry.identifier).join(" · ");
        return <Card key={book.id} size="sm"><CardContent className="flex flex-wrap items-start gap-4"><Cover source={info?.imageLinks?.thumbnail ?? info?.imageLinks?.smallThumbnail} /><div className="min-w-0 flex-1 space-y-1"><h3 className="break-words font-semibold">{info?.title || "Título indisponível"}</h3>{info?.subtitle ? <p className="break-words text-sm">{info.subtitle}</p> : null}<p className="text-sm text-muted-foreground">{info?.authors?.join(", ") || "Autoria indisponível"}</p><p className="text-sm text-muted-foreground">{[info?.publisher, info?.publishedDate, info?.language].filter(Boolean).join(" · ") || "Dados da edição indisponíveis"}</p><p className="break-words text-sm text-muted-foreground">{isbn ? `ISBN: ${isbn}` : "ISBN indisponível"}</p>{info?.pageCount ? <p className="text-sm text-muted-foreground">{info.pageCount} páginas</p> : null}<a className="inline-block text-sm text-primary underline underline-offset-4" href={`https://books.google.com/books?id=${encodeURIComponent(book.id)}`} target="_blank" rel="noreferrer">Ver no Google Books</a></div><Button type="button" onClick={() => onSelect(book)}>Escolher</Button></CardContent></Card>;
      })}
      {query && data.totalItems > 10 ? <div className="flex flex-wrap items-center gap-2"><Button type="button" variant="outline" disabled={pending || query.startIndex === 0} onClick={() => search({ ...query, startIndex: Math.max(0, query.startIndex - 10) })}>Anterior</Button><span className="text-sm text-muted-foreground">Página {Math.floor(query.startIndex / 10) + 1}</span><Button type="button" variant="outline" disabled={pending || query.startIndex + data.items.length >= data.totalItems || data.items.length === 0} onClick={() => search({ ...query, startIndex: query.startIndex + 10 })}>Próxima</Button></div> : null}
    </section> : null}
    <Button type="button" variant="outline" onClick={onCancel}>Voltar ao cadastro manual</Button>
  </div>;
}
