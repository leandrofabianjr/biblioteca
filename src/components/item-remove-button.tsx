"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { removeItem } from "@/lib/item-mutations";

export function ItemRemoveButton({ id, modal }: { id: string; modal: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    setPending(true); setError("");
    try { await removeItem(id); setOpen(false); if (modal) router.back(); else router.push("/itens"); router.refresh(); }
    catch { setError("Não foi possível remover o item. Verifique se você ainda tem acesso e tente novamente."); }
    finally { setPending(false); }
  }
  return <AlertDialog open={open} onOpenChange={(next) => { if (!pending) { setOpen(next); if (!next) setError(""); } }}><AlertDialogTrigger render={<Button variant="outline" />}>Remover item</AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remover item?</AlertDialogTitle><AlertDialogDescription>O item deixará de aparecer para as pessoas com acesso à biblioteca.</AlertDialogDescription></AlertDialogHeader>{error && <p role="alert" className="text-destructive">{error}</p>}<AlertDialogFooter><AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel><AlertDialogAction variant="destructive" disabled={pending} onClick={remove}>{pending ? "Removendo..." : "Remover"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>;
}
