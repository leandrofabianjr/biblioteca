"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { RelationType } from "@/dto/relation-create";
import { removeRelation } from "@/lib/relation-mutations";

export function RelationRemoveButton({ type, id, label }: { type: RelationType; id: string; label: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    setPending(true);
    setError("");
    try {
      const result = await removeRelation(type, id);
      if (!result.success) { setError("O registro está vinculado a itens ou não está mais disponível."); return; }
      setOpen(false);
      router.refresh();
    } catch { setError("Não foi possível remover o registro. Tente novamente."); }
    finally { setPending(false); }
  }
  return <AlertDialog open={open} onOpenChange={(next) => { if (!pending) { setOpen(next); if (!next) setError(""); } }}>
    <AlertDialogTrigger render={<Button type="button" variant="outline" />}>Remover</AlertDialogTrigger>
    <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remover {label}?</AlertDialogTitle><AlertDialogDescription>Registros vinculados a itens não podem ser removidos.</AlertDialogDescription></AlertDialogHeader>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <AlertDialogFooter><AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel><AlertDialogAction type="button" variant="destructive" disabled={pending} onClick={remove}>{pending ? "Removendo..." : "Remover"}</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}
