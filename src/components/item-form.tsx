"use client";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RelationFilter } from "@/components/ui/relation-filter";
import { RelationCreateDialog } from "@/components/relation-create-dialog";
import { BookSearchScreen } from "@/components/book-search-screen";
import { GoogleBooksAttribution } from "@/components/google-books-attribution";
import { Textarea } from "@/components/ui/textarea";
import type { BookSearchResponse } from "@/dto/book-search";
import { itemFormSchema, type ItemFormInput, type ItemFormValues } from "@/dto/item-form";
import { saveItem } from "@/lib/item-mutations";
import type { RelationOption } from "@/dto/common";

type Props = { authors: RelationOption[]; defaults: ItemFormInput; genres: RelationOption[]; hasUnavailableLocation?: boolean; itemUuid?: string; locations: (RelationOption & { libraryId: string })[]; libraries: (RelationOption & { isOwner: boolean; isDefault: boolean })[]; modal: boolean; publishers: RelationOption[] };
export function ItemForm({ itemUuid, modal, ...data }: Props) {
  const router = useRouter(); const form = useForm<ItemFormInput, unknown, ItemFormValues>({ defaultValues: data.defaults, resolver: zodResolver(itemFormSchema) });
  const googleBooksVolumeId = useWatch({ control: form.control, name: "googleBooksVolumeId" });
  const libraryUuid = useWatch({ control: form.control, name: "libraryUuid" });
  const [options, setOptions] = useState({ author: data.authors, genre: data.genres, publisher: data.publishers, location: data.locations });
  const [searching, setSearching] = useState(false);
  const [searchStarted, setSearchStarted] = useState(false);
  const [suggestions, setSuggestions] = useState<{ type: "author" | "genre" | "publisher"; label: string }[]>([]);
  function stageRelation(type: "author" | "genre" | "publisher" | "location", option: RelationOption) {
    setOptions((current) => ({ ...current, [type]: [...current[type], type === "location" ? { ...option, libraryId: libraryUuid } : option] }));
    form.setValue("newRelations", [...form.getValues("newRelations"), { id: option.id, type, label: option.label }]);
  }
  function selectBook(book: BookSearchResponse["items"][number]) {
    const info = book.volumeInfo;
    form.setValue("description", info?.title ?? "");
    form.setValue("subtitle", info?.subtitle ?? "");
    const year = info?.publishedDate?.match(/^(\d{4})(?:-|$)/)?.[1] ?? "";
    form.setValue("year", year);
    const identifiers = info?.industryIdentifiers ?? [];
    const isbn = identifiers.find((entry) => entry.type === "ISBN_13") ?? identifiers.find((entry) => entry.type === "ISBN_10");
    form.setValue("isbn", isbn?.identifier ?? "");
    let cover = info?.imageLinks?.thumbnail ?? info?.imageLinks?.smallThumbnail ?? "";
    try { const url = new URL(cover); if (url.hostname === "books.google.com" || url.hostname.endsWith(".googleusercontent.com")) { url.protocol = "https:"; cover = url.href; } else cover = ""; } catch { cover = ""; }
    form.setValue("coverUrl", cover);
    form.setValue("synopsis", info?.description ? new DOMParser().parseFromString(info.description, "text/html").body.textContent ?? "" : "");
    form.setValue("language", info?.language ?? "");
    form.setValue("pageCount", info?.pageCount ? String(info.pageCount) : "");
    form.setValue("googleBooksVolumeId", book.id);
    const candidates = [ ...(info?.authors ?? []).map((label) => ({ type: "author" as const, label })), ...(info?.categories ?? []).map((label) => ({ type: "genre" as const, label })), ...(info?.publisher ? [{ type: "publisher" as const, label: info.publisher }] : []) ];
    const selected = { author: [] as string[], genre: [] as string[], publisher: [] as string[] };
    const unmatched: typeof candidates = [];
    for (const candidate of candidates) {
      const matches = options[candidate.type].filter((option) => option.label.trim().toLocaleLowerCase("pt-BR") === candidate.label.trim().toLocaleLowerCase("pt-BR"));
      if (matches.length === 1) { if (!selected[candidate.type].includes(matches[0].id)) selected[candidate.type].push(matches[0].id); }
      else unmatched.push(candidate);
    }
    form.setValue("authorIds", selected.author); form.setValue("genreIds", selected.genre); form.setValue("publisherIds", selected.publisher);
    setSuggestions(unmatched); setSearching(false);
  }
  function close() { if (modal) router.back(); else router.push("/itens"); }
  async function submit(values: ItemFormValues) {
    try { await saveItem(values, itemUuid); close(); router.refresh(); }
    catch { form.setError("root", { message: "Não foi possível salvar o item. Verifique se as relações selecionadas ainda estão disponíveis e tente novamente." }); }
  }
  return <><div hidden={!searching}>{searchStarted ? <BookSearchScreen onCancel={() => setSearching(false)} onSelect={selectBook} /> : null}</div><form hidden={searching} className="w-full" onSubmit={form.handleSubmit(submit)}><FieldGroup>
    {!itemUuid ? <div><Button type="button" variant="secondary" onClick={() => { setSearchStarted(true); setSearching(true); }}>Buscar livro para preencher</Button><p className="mt-2 text-sm text-muted-foreground">Ou preencha os dados manualmente abaixo.</p></div> : null}
    <GoogleBooksAttribution volumeId={googleBooksVolumeId || null} />
    <Controller control={form.control} name="libraryUuid" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="libraryUuid">Biblioteca</FieldLabel><NativeSelect {...field} id="libraryUuid" aria-invalid={fieldState.invalid} disabled={Boolean(itemUuid)} onChange={(event) => { field.onChange(event); form.setValue("locationUuid", ""); form.setValue("newRelations", form.getValues("newRelations").filter((entry) => entry.type !== "location")); setOptions((current) => ({ ...current, location: data.locations })); }}><NativeSelectOption value="">Selecione uma biblioteca</NativeSelectOption>{data.libraries.map((entry) => <NativeSelectOption key={entry.id} value={entry.id}>{entry.label}</NativeSelectOption>)}</NativeSelect>{itemUuid && <FieldDescription>A biblioteca do item não pode ser alterada.</FieldDescription>}{fieldState.error && <FieldError errors={[fieldState.error]} />}</Field>} />
    <Controller control={form.control} name="description" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="description">Título ou descrição</FieldLabel><Input {...field} aria-invalid={fieldState.invalid} id="description" />{fieldState.error && <FieldError errors={[fieldState.error]} />}</Field>} />
    <Controller control={form.control} name="year" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="year">Ano</FieldLabel><Input {...field} aria-invalid={fieldState.invalid} id="year" min="0" max="9999" type="number" value={field.value} onChange={(event) => field.onChange(event.target.value)} />{fieldState.error && <FieldError errors={[fieldState.error]} />}</Field>} />
    {([ ["isbn", "ISBN"], ["subtitle", "Subtítulo"], ["coverUrl", "URL da capa"], ["language", "Idioma"], ["pageCount", "Número de páginas"], ["googleBooksVolumeId", "Identificador do Google Books"] ] as const).map(([name, label]) => <Controller key={name} control={form.control} name={name} render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={name}>{label} (opcional)</FieldLabel><Input {...field} id={name} aria-invalid={fieldState.invalid} />{fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}</Field>} />)}
    <Controller control={form.control} name="synopsis" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="synopsis">Sinopse (opcional)</FieldLabel><Textarea {...field} id="synopsis" aria-invalid={fieldState.invalid} />{fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}</Field>} />
    <Controller control={form.control} name="locationUuid" render={({ field }) => <Field><FieldLabel htmlFor="locationUuid">Local</FieldLabel><NativeSelect {...field} id="locationUuid" value={field.value} disabled={!libraryUuid}><NativeSelectOption value="">{data.hasUnavailableLocation ? "Manter local indisponível" : "Sem local"}</NativeSelectOption>{options.location.filter((option) => option.libraryId === libraryUuid).map((option) => <NativeSelectOption key={option.id} value={option.id}>{option.label}</NativeSelectOption>)}</NativeSelect>{data.hasUnavailableLocation && <FieldDescription>O local atual está indisponível. Selecione outro para substituí-lo.</FieldDescription>}{data.libraries.some((entry) => entry.id === libraryUuid && entry.isOwner) && <div><RelationCreateDialog type="location" label="local" onCreated={(option) => { stageRelation("location", option); field.onChange(option.id); }} /></div>}</Field>} />
    {([['authorIds', 'Autores', 'author', 'autor'], ['genreIds', 'Gêneros', 'genre', 'gênero'], ['publisherIds', 'Editoras', 'publisher', 'editora']] as const).map(([name, label, type, singular]) => <Controller key={name} control={form.control} name={name} render={({ field }) => <div className="space-y-2"><RelationFilter id={name} label={label} name={name} onSelectedIdsChange={field.onChange} options={options[type]} selectedIds={field.value} /><RelationCreateDialog type={type} label={singular} onCreated={(option) => { stageRelation(type, option); field.onChange([...field.value, option.id]); }} />{suggestions.filter((suggestion) => suggestion.type === type).map((suggestion, index) => <div key={`${suggestion.label}-${index}`} className="flex flex-wrap items-center gap-2 text-sm"><span>Sugestão: {suggestion.label}</span><Button type="button" size="sm" variant="outline" onClick={() => { const option = { id: crypto.randomUUID(), label: suggestion.label }; stageRelation(type, option); field.onChange([...field.value, option.id]); setSuggestions((current) => current.filter((entry) => entry !== suggestion)); }}>Adicionar {singular}</Button></div>)}</div>} />)}
    {form.formState.errors.root && <FieldError errors={[form.formState.errors.root]} />}
    <div className="flex justify-end gap-2"><Button onClick={close} type="button" variant="outline" disabled={form.formState.isSubmitting}>Cancelar</Button><Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Salvando..." : "Salvar"}</Button></div>
  </FieldGroup></form></>;
}
