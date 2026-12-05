"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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
  return <Dialog open={open} onOpenChange={(next) => { if (next) form.reset({ name: entry?.name ?? "" }); setOpen(next); }}><DialogTrigger render={<Button variant={entry ? "outline" : "default"} />}>{entry ? "Renomear" : "Criar biblioteca"}</DialogTrigger><DialogContent><DialogHeader><DialogTitle>{entry ? "Renomear biblioteca" : "Criar biblioteca"}</DialogTitle><DialogDescription>Escolha um nome para identificar a biblioteca.</DialogDescription></DialogHeader><form onSubmit={form.handleSubmit(submit)} className="space-y-4"><Controller control={form.control} name="name" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={`library-name-${entry?.id ?? "new"}`}>Nome</FieldLabel><Input {...field} id={`library-name-${entry?.id ?? "new"}`} aria-invalid={fieldState.invalid} />{fieldState.error && <FieldError errors={[fieldState.error]} />}</Field>} />{form.formState.errors.root && <FieldError errors={[form.formState.errors.root]} />}<DialogFooter><Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Salvando..." : "Salvar"}</Button></DialogFooter></form></DialogContent></Dialog>;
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
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger render={<Button variant="outline" />}>Compartilhar</DialogTrigger><DialogContent><DialogHeader><DialogTitle>Compartilhar {entry.name}</DialogTitle><DialogDescription>O acesso é concedido ao usuário autenticado com este e-mail verificado, mesmo que ele ainda não tenha uma conta.</DialogDescription></DialogHeader><form onSubmit={form.handleSubmit(submit)} className="space-y-4"><Controller control={form.control} name="email" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={`share-${entry.id}`}>E-mail</FieldLabel><Input {...field} id={`share-${entry.id}`} type="email" autoComplete="email" aria-invalid={fieldState.invalid} />{fieldState.error && <FieldError errors={[fieldState.error]} />}</Field>} />{form.formState.errors.root && <FieldError errors={[form.formState.errors.root]} />}<Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Compartilhando..." : "Adicionar acesso"}</Button></form><div><h3 className="font-medium">Pessoas com acesso</h3>{entry.shares.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nenhum compartilhamento.</p> : <ul className="mt-2 space-y-2">{entry.shares.map((share) => <li key={share.id} className="flex flex-wrap items-center justify-between gap-2"><span className="break-all">{share.email}</span><ConfirmAction title="Revogar acesso?" description={`O acesso de ${share.email} será removido.`} label="Revogar" run={() => revokeLibraryShare(entry.id, share.id)} /></li>)}</ul>}</div></DialogContent></Dialog>;
}

export function LibraryManager({ libraries }: { libraries: LibraryListEntry[] }) {
  return <div className="space-y-6"><header className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-2xl font-semibold">Bibliotecas</h1><p className="mt-1 text-muted-foreground">Organize suas bibliotecas e consulte as compartilhadas com você.</p></div><NameDialog /></header>{libraries.length === 0 ? <p>Nenhuma biblioteca disponível.</p> : <ul className="space-y-3">{libraries.map((entry) => <li key={entry.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-card p-4"><div className="min-w-0"><h2 className="break-words font-medium">{entry.name}</h2><p className="text-sm text-muted-foreground">{entry.isOwner ? "Sua biblioteca" : `Pertence a ${entry.ownerName}`}{entry.isDefault && entry.isOwner ? " · Padrão" : ""}</p></div><div className="flex flex-wrap gap-2"><Link className={buttonVariants({ variant: "secondary" })} href={`/itens?biblioteca=${entry.id}`}>Ver itens</Link>{entry.isOwner ? <><NameDialog entry={entry} /><ShareDialog entry={entry} />{!entry.isDefault && <ConfirmAction title="Excluir biblioteca?" description="A exclusão só é permitida sem itens ou locais; os compartilhamentos serão encerrados." label="Excluir" run={() => removeLibrary(entry.id)} />}</> : <ConfirmAction title="Sair da biblioteca?" description="Você perderá o acesso até que o proprietário compartilhe novamente." label="Sair" run={() => leaveLibrary(entry.id)} />}</div></li>)}</ul>}</div>;
}
