"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import type { DuplicateMergeInput } from "@/dto/duplicate-merge";
import { mergeDuplicates } from "@/lib/duplicate-mutations";

const formSchema = z.object({ keepId: z.uuid("Selecione o cadastro que permanece."), removeId: z.uuid("Selecione o duplicado."), search: z.string() })
  .refine((value) => value.keepId !== value.removeId, { path: ["removeId"], message: "Escolha cadastros diferentes." });
type FormValues = z.infer<typeof formSchema>;
type Candidate = { id: string; label: string; creator: string | null; createdAt: string; items: number };
const names = { author: "Autores", genre: "Gêneros", publisher: "Editoras" } as const;
const normalize = (value: string) => value.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");

export function DuplicateManager({ type, candidates }: { type: DuplicateMergeInput["type"]; candidates: Candidate[] }) {
  const router = useRouter();
  const prefix = useId();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const form = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues: { keepId: "", removeId: "", search: "" } });
  const [keepId, removeId, search] = useWatch({ control: form.control, name: ["keepId", "removeId", "search"] });
  const keep = candidates.find((entry) => entry.id === keepId);
  const remove = candidates.find((entry) => entry.id === removeId);
  const visible = candidates.filter((entry) => entry.id === keepId || entry.id === removeId || normalize(entry.label).includes(normalize(search ?? "")));
  const suggestions = keep ? visible.filter((entry) => entry.id !== keep.id && normalize(entry.label) === normalize(keep.label)) : [];
  const others = visible.filter((entry) => !suggestions.some((suggestion) => suggestion.id === entry.id));
  const label = (entry: Candidate) => `${entry.label} — ${entry.creator ?? "Criador indisponível"} · ${entry.items} ${entry.items === 1 ? "item" : "itens"} · ${entry.createdAt.slice(0, 10)} · ${entry.id.slice(0, 8)}`;
  async function confirm() {
    setPending(true); setError("");
    try { await mergeDuplicates({ type, keepId, removeIds: [removeId] }); setOpen(false); setMessage("Cadastros mesclados com sucesso."); form.reset(); router.refresh(); }
    catch { setError("Não foi possível mesclar. Atualize a página e confira os cadastros e suas permissões."); }
    finally { setPending(false); }
  }
  return <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 p-4 sm:p-6"><header><h1 className="text-2xl font-semibold">Administrar duplicados</h1><p className="text-muted-foreground">Escolha o cadastro que permanece e o duplicado a incorporar.</p></header>
    <nav aria-label="Tipo de cadastro" className="flex flex-wrap gap-2">{Object.entries(names).map(([key, text]) => <Button key={key} variant={key === type ? "secondary" : "ghost"} nativeButton={false} render={<Link href={`/duplicados?tipo=${key}`} aria-current={key === type ? "page" : undefined} />}>{text}</Button>)}</nav>
    {message && <p role="status">{message}</p>}
    <form className="space-y-4 rounded-lg bg-card p-4" onSubmit={form.handleSubmit(() => { setError(""); setMessage(""); setOpen(true); })}>
      <Field><FieldLabel htmlFor={`${prefix}-search`}>Filtrar por nome</FieldLabel><Input id={`${prefix}-search`} {...form.register("search")} /></Field>
      <Field><FieldLabel htmlFor={`${prefix}-keep`}>Cadastro que permanece</FieldLabel><NativeSelect id={`${prefix}-keep`} {...form.register("keepId")}><NativeSelectOption value="">Selecione</NativeSelectOption>{visible.map((entry) => <NativeSelectOption key={entry.id} value={entry.id}>{label(entry)}</NativeSelectOption>)}</NativeSelect><FieldError errors={[form.formState.errors.keepId]} /></Field>
      <Field><FieldLabel htmlFor={`${prefix}-remove`}>Duplicado a incorporar</FieldLabel><NativeSelect id={`${prefix}-remove`} {...form.register("removeId")}><NativeSelectOption value="">Selecione</NativeSelectOption>{suggestions.length > 0 && <optgroup label="Possíveis duplicados">{suggestions.map((entry) => <NativeSelectOption key={entry.id} value={entry.id}>{label(entry)}</NativeSelectOption>)}</optgroup>}<optgroup label="Outros cadastros">{others.filter((entry) => entry.id !== keepId).map((entry) => <NativeSelectOption key={entry.id} value={entry.id}>{label(entry)}</NativeSelectOption>)}</optgroup></NativeSelect><FieldError errors={[form.formState.errors.removeId]} /></Field>
      <Button type="submit">Revisar mesclagem</Button>
    </form>
    <AlertDialog open={open} onOpenChange={(next) => { if (!pending) setOpen(next); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Confirmar mesclagem?</AlertDialogTitle><AlertDialogDescription>Os vínculos de “{remove?.label}” passarão para “{keep?.label}”. O cadastro duplicado será excluído permanentemente, incluindo sua autoria.</AlertDialogDescription></AlertDialogHeader>{error && <p role="alert" className="text-destructive">{error}</p>}<AlertDialogFooter><AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel><AlertDialogAction variant="destructive" disabled={pending} onClick={(event) => { event.preventDefault(); void confirm(); }}>{pending ? "Mesclando..." : "Mesclar cadastros"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </main>;
}
