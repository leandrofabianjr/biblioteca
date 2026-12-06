"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BookOpen, LibraryBig, Pencil, Share2, Users } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { libraryNameSchema, libraryShareSchema, type LibraryListEntry, type LibraryNameInput, type LibraryShareInput } from "@/dto/library";
import { leaveLibrary, removeLibrary, revokeLibraryShare, saveLibrary, shareLibrary } from "@/lib/library-mutations";

function NameDialog({ entry }: { entry?: LibraryListEntry }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const form = useForm<LibraryNameInput>({ defaultValues: { name: entry?.name ?? "" }, resolver: zodResolver(libraryNameSchema) });
  async function submit(values: LibraryNameInput) {
    try { await saveLibrary(values, entry?.id); setOpen(false); form.reset({ name: values.name }); router.refresh(); }
    catch { form.setError("root", { message: "Não foi possível salvar a biblioteca. Tente novamente." }); }
  }
  return <Dialog open={open} onOpenChange={(next) => { if (next) form.reset({ name: entry?.name ?? "" }); setOpen(next); }}><DialogTrigger render={<Button variant={entry ? "outline" : "default"} className="min-h-11" />}><Pencil aria-hidden="true" />{entry ? "Renomear" : "Criar biblioteca"}</DialogTrigger><DialogContent><DialogHeader><DialogTitle>{entry ? "Renomear biblioteca" : "Criar biblioteca"}</DialogTitle><DialogDescription>Escolha um nome para identificar a biblioteca.</DialogDescription></DialogHeader><form onSubmit={form.handleSubmit(submit)} className="space-y-4"><Controller control={form.control} name="name" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={`library-name-${entry?.id ?? "new"}`}>Nome</FieldLabel><Input {...field} id={`library-name-${entry?.id ?? "new"}`} aria-invalid={fieldState.invalid} />{fieldState.error && <FieldError errors={[fieldState.error]} />}</Field>} />{form.formState.errors.root && <FieldError errors={[form.formState.errors.root]} />}<DialogFooter><Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Salvando..." : "Salvar"}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function ConfirmAction({ title, description, label, run }: { title: string; description: string; label: string; run: () => Promise<void> }) {
  const [open, setOpen] = useState(false); const [pending, setPending] = useState(false); const [error, setError] = useState(""); const router = useRouter();
  async function execute() { setPending(true); setError(""); try { await run(); setOpen(false); router.refresh(); } catch { setError("Não foi possível concluir. Verifique se o registro ainda está disponível e se a biblioteca está vazia."); } finally { setPending(false); } }
  return <AlertDialog open={open} onOpenChange={(next) => { if (!pending) { setOpen(next); if (!next) setError(""); } }}><AlertDialogTrigger render={<Button variant="outline" />}>{label}</AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{title}</AlertDialogTitle><AlertDialogDescription>{description}</AlertDialogDescription></AlertDialogHeader>{error && <p role="alert" className="text-destructive">{error}</p>}<AlertDialogFooter><AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel><AlertDialogAction variant="destructive" disabled={pending} onClick={execute}>{pending ? "Aguarde..." : label}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>;
}

function ShareDialog({ entry }: { entry: LibraryListEntry }) {
  const [open, setOpen] = useState(false); const router = useRouter();
  const form = useForm<LibraryShareInput, unknown, { email: string }>({ defaultValues: { email: "" }, resolver: zodResolver(libraryShareSchema) });
  async function submit(values: { email: string }) { try { await shareLibrary(entry.id, values); form.reset(); router.refresh(); } catch { form.setError("root", { message: "Não foi possível compartilhar. Verifique o e-mail ou se ele já possui acesso." }); } }
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger render={<Button variant="outline" className="min-h-11" />}><Share2 aria-hidden="true" />Compartilhar</DialogTrigger><DialogContent><DialogHeader><DialogTitle>Compartilhar {entry.name}</DialogTitle><DialogDescription>O acesso é concedido ao usuário autenticado com este e-mail verificado, mesmo que ele ainda não tenha uma conta.</DialogDescription></DialogHeader><form onSubmit={form.handleSubmit(submit)} className="space-y-4"><Controller control={form.control} name="email" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={`share-${entry.id}`}>E-mail</FieldLabel><Input {...field} id={`share-${entry.id}`} type="email" autoComplete="email" aria-invalid={fieldState.invalid} />{fieldState.error && <FieldError errors={[fieldState.error]} />}</Field>} />{form.formState.errors.root && <FieldError errors={[form.formState.errors.root]} />}<Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Compartilhando..." : "Adicionar acesso"}</Button></form><div><h3 className="font-medium">Pessoas com acesso</h3>{entry.shares.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nenhum compartilhamento.</p> : <ul className="mt-2 space-y-2">{entry.shares.map((share) => <li key={share.id} className="flex flex-wrap items-center justify-between gap-2"><span className="break-all">{share.email}</span><ConfirmAction title="Revogar acesso?" description={`O acesso de ${share.email} será removido.`} label="Revogar" run={() => revokeLibraryShare(entry.id, share.id)} /></li>)}</ul>}</div></DialogContent></Dialog>;
}

export function LibraryManager({ libraries }: { libraries: LibraryListEntry[] }) {
  const ownedLibraries = libraries.filter((entry) => entry.isOwner);
  const sharedLibraries = libraries.filter((entry) => !entry.isOwner);
  const renderLibrary = (entry: LibraryListEntry) => <Card key={entry.id} className="gap-0">
    <CardHeader className="gap-3 pb-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"><LibraryBig aria-hidden="true" className="size-5" /></span>
        <div className="min-w-0">
          <CardTitle className="break-words text-base">{entry.name}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">{entry.isOwner ? "Sua biblioteca" : `Compartilhada por ${entry.ownerName}`}{entry.isDefault && entry.isOwner ? " · Padrão" : ""}</p>
        </div>
      </div>
      {entry.isOwner && <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"><Users aria-hidden="true" className="size-3.5" />{entry.shares.length} {entry.shares.length === 1 ? "pessoa" : "pessoas"}</span>}
    </CardHeader>
    <CardContent className="pb-4"><p className="text-sm text-muted-foreground">Acesse o acervo e gerencie as permissões desta biblioteca.</p></CardContent>
    <CardFooter className="flex flex-col items-stretch gap-2 border-t border-border/70 pt-4 sm:flex-row sm:flex-wrap sm:items-center">
      <Link className={buttonVariants({ variant: "secondary", className: "min-h-11 flex-1 sm:flex-none" })} href={`/itens?biblioteca=${entry.id}`}><BookOpen aria-hidden="true" />Ver itens<ArrowRight aria-hidden="true" className="ml-auto sm:ml-0" /></Link>
      {entry.isOwner ? <><NameDialog entry={entry} /><ShareDialog entry={entry} />{!entry.isDefault && <ConfirmAction title="Excluir biblioteca?" description="A exclusão só é permitida sem itens ou locais; os compartilhamentos serão encerrados." label="Excluir" run={() => removeLibrary(entry.id)} />}</> : <ConfirmAction title="Sair da biblioteca?" description="Você perderá o acesso até que o proprietário compartilhe novamente." label="Sair" run={() => leaveLibrary(entry.id)} />}
    </CardFooter>
  </Card>;
  return <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-8"><header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-sm font-medium text-primary">Organização do acervo</p><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Bibliotecas</h1><p className="mt-2 max-w-2xl text-muted-foreground">Mantenha seus acervos organizados e encontre rapidamente as bibliotecas compartilhadas com você.</p></div><NameDialog /></header><section aria-label="Resumo das bibliotecas" className="grid grid-cols-2 gap-3 sm:max-w-xl"><div className="rounded-xl bg-card p-4"><p className="text-2xl font-semibold tracking-tight">{libraries.length}</p><p className="mt-1 text-sm text-muted-foreground">{libraries.length === 1 ? "biblioteca acessível" : "bibliotecas acessíveis"}</p></div><div className="rounded-xl bg-card p-4"><p className="text-2xl font-semibold tracking-tight">{sharedLibraries.length}</p><p className="mt-1 text-sm text-muted-foreground">{sharedLibraries.length === 1 ? "compartilhada com você" : "compartilhadas com você"}</p></div></section>{libraries.length === 0 ? <EmptyState title="Nenhuma biblioteca ainda" description="Crie sua primeira biblioteca para começar a organizar o seu acervo." action={<NameDialog />} /> : <div className="space-y-8">{ownedLibraries.length > 0 && <section aria-labelledby="owned-libraries"><div className="mb-3 flex items-baseline justify-between gap-3"><h2 id="owned-libraries" className="text-lg font-semibold">Suas bibliotecas</h2><span className="text-sm text-muted-foreground">{ownedLibraries.length}</span></div><div className="grid gap-4 lg:grid-cols-2">{ownedLibraries.map(renderLibrary)}</div></section>}{sharedLibraries.length > 0 && <section aria-labelledby="shared-libraries"><div className="mb-3 flex items-baseline justify-between gap-3"><h2 id="shared-libraries" className="text-lg font-semibold">Compartilhadas com você</h2><span className="text-sm text-muted-foreground">{sharedLibraries.length}</span></div><div className="grid gap-4 lg:grid-cols-2">{sharedLibraries.map(renderLibrary)}</div></section>}</div>}</main>;
}
