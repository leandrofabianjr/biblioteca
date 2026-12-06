"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { placeFormSchema, type PlaceFormValues } from "@/dto/place";
import { removePlace, savePlace } from "@/lib/place-mutations";
import { placeLabels } from "@/lib/place-label";

type Library = { id: string; name: string; ownerName: string; isOwner: boolean };
type Place = { id: string; libraryId: string; parentId: string | null; description: string };

function PlaceForm({ libraries, places, editing }: { libraries: Library[]; places: Place[]; editing?: Place }) {
  const router = useRouter();
  const prefix = useId();
  const form = useForm<PlaceFormValues>({ resolver: zodResolver(placeFormSchema), defaultValues: { libraryId: editing?.libraryId ?? libraries[0]?.id ?? "", description: editing?.description ?? "", parentId: editing?.parentId ?? "" } });
  const selectedLibrary = useWatch({ control: form.control, name: "libraryId" });
  const availableParents = places.filter((candidate) => {
    if (candidate.libraryId !== selectedLibrary || candidate.id === editing?.id) return false;
    const visited = new Set<string>();
    let current: Place | undefined = candidate;
    while (current?.parentId) {
      if (current.parentId === editing?.id || visited.has(current.parentId)) return false;
      visited.add(current.parentId);
      current = places.find((entry) => entry.id === current?.parentId);
    }
    return true;
  });
  async function submit(values: PlaceFormValues) {
    try {
      await savePlace({ ...values, parentId: values.parentId || null }, editing?.id);
      if (!editing) form.reset({ ...values, description: "", parentId: "" });
      router.refresh();
    } catch { form.setError("root", { message: "Não foi possível salvar o local. Verifique a biblioteca e a hierarquia e tente novamente." }); }
  }
  return <form className="space-y-3" onSubmit={form.handleSubmit(submit)}>
    {!editing && <Field><FieldLabel htmlFor={`${prefix}-library`}>Biblioteca</FieldLabel><NativeSelect id={`${prefix}-library`} {...form.register("libraryId", { onChange: () => form.setValue("parentId", "") })}><NativeSelectOption value="">Selecione uma biblioteca</NativeSelectOption>{libraries.map((entry) => <NativeSelectOption key={entry.id} value={entry.id}>{entry.name}</NativeSelectOption>)}</NativeSelect><FieldError errors={[form.formState.errors.libraryId]} /></Field>}
    <Field><FieldLabel htmlFor={`${prefix}-name`}>Nome do local</FieldLabel><Input id={`${prefix}-name`} {...form.register("description")} /><FieldError errors={[form.formState.errors.description]} /></Field>
    <Field><FieldLabel htmlFor={`${prefix}-parent`}>Dentro de</FieldLabel><NativeSelect id={`${prefix}-parent`} {...form.register("parentId")}><NativeSelectOption value="">Nenhum local</NativeSelectOption>{placeLabels(places.map((entry) => ({ ...entry, label: entry.description }))).filter((entry) => availableParents.some((parent) => parent.id === entry.id)).map((entry) => <NativeSelectOption key={entry.id} value={entry.id}>{entry.label}</NativeSelectOption>)}</NativeSelect><FieldError errors={[form.formState.errors.parentId]} /></Field>
    {form.formState.errors.root && <FieldError errors={[form.formState.errors.root]} />}
    <Button disabled={form.formState.isSubmitting} type="submit">{form.formState.isSubmitting ? "Salvando..." : "Salvar"}</Button>
  </form>;
}

function RemovePlaceButton({ place }: { place: Place }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    setPending(true); setError("");
    try {
      const result = await removePlace(place.libraryId, place.id);
      if (!result.success) { setError("O local possui itens vinculados ou locais dentro dele."); return; }
      setOpen(false); router.refresh();
    } catch { setError("Não foi possível remover o local. Tente novamente."); }
    finally { setPending(false); }
  }
  return <AlertDialog open={open} onOpenChange={(next) => { if (!pending) { setOpen(next); if (!next) setError(""); } }}><AlertDialogTrigger render={<Button variant="outline" />}>Remover</AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remover {place.description}?</AlertDialogTitle><AlertDialogDescription>O histórico de movimentações será preservado.</AlertDialogDescription></AlertDialogHeader>{error && <p role="alert" className="text-destructive">{error}</p>}<AlertDialogFooter><AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel><AlertDialogAction variant="destructive" disabled={pending} onClick={(event) => { event.preventDefault(); void remove(); }}>{pending ? "Removendo..." : "Remover"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>;
}

export function PlaceManager({ libraries, places }: { libraries: Library[]; places: Place[] }) {
  const ownLibraries = libraries.filter((entry) => entry.isOwner);
  const paths = new Map(placeLabels(places.map((entry) => ({ ...entry, label: entry.description }))).map((entry) => [entry.id, entry.label]));
  return <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 sm:p-6"><header><h1 className="text-2xl font-semibold">Locais</h1><p className="text-muted-foreground">Organize estantes, prateleiras e caixas por biblioteca.</p></header>
    {ownLibraries.length > 0 && <details className="rounded-lg bg-card p-4"><summary className="cursor-pointer font-medium">Cadastrar local</summary><div className="mt-4"><PlaceForm libraries={ownLibraries} places={places} /></div></details>}
    {libraries.map((library) => <section key={library.id} className="space-y-3"><h2 className="font-semibold">{library.name} — {library.isOwner ? "Sua biblioteca" : library.ownerName}</h2>{places.filter((entry) => entry.libraryId === library.id).length === 0 ? <p className="text-sm text-muted-foreground">Nenhum local cadastrado.</p> : <ul className="space-y-2">{places.filter((entry) => entry.libraryId === library.id).map((entry) => <li key={entry.id} className="space-y-3 rounded-lg bg-card p-4"><div><p className="font-medium">{entry.description}</p>{entry.parentId && <p className="text-sm text-muted-foreground">Dentro de: {paths.get(entry.parentId) ?? "Local indisponível"}</p>}</div>{library.isOwner && <div className="space-y-3"><details><summary className="cursor-pointer text-sm font-medium">Editar</summary><div className="mt-3"><PlaceForm libraries={[library]} places={places} editing={entry} /></div></details><RemovePlaceButton place={entry} /></div>}</li>)}</ul>}</section>)}
  </main>;
}
