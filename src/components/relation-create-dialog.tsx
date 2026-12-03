"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { RelationOption } from "@/dto/common";
import { relationCreateSchema, type RelationCreateInput, type RelationType } from "@/dto/relation-create";
import { createRelation } from "@/lib/relation-mutations";

type Props = { type: RelationType; label: string; onCreated: (option: RelationOption) => void };

export function RelationCreateDialog({ type, label, onCreated }: Props) {
  const [open, setOpen] = useState(false);
  const form = useForm<RelationCreateInput>({ defaultValues: { label: "" }, resolver: zodResolver(relationCreateSchema) });
  const { isSubmitting } = form.formState;

  async function submit(values: RelationCreateInput) {
    try {
      const option = await createRelation(type, values);
      if (!option) throw new Error("Registro não retornado.");
      onCreated(option);
      form.reset();
      setOpen(false);
    } catch {
      form.setError("root", { message: "Não foi possível criar o registro. Tente novamente." });
    }
  }

  return <Dialog open={open} onOpenChange={(nextOpen) => { if (!isSubmitting) { setOpen(nextOpen); if (!nextOpen) form.reset(); } }}>
    <DialogTrigger render={<Button type="button" variant="outline" size="sm" />}>Adicionar {label}</DialogTrigger>
    <DialogContent showCloseButton={!isSubmitting}>
      <DialogHeader><DialogTitle>Adicionar {label}</DialogTitle><DialogDescription>Crie e selecione este registro para o item.</DialogDescription></DialogHeader>
      <form onSubmit={(event) => { event.stopPropagation(); void form.handleSubmit(submit)(event); }}>
        <Controller control={form.control} name="label" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor={`new-${type}`}>Nome</FieldLabel><Input {...field} id={`new-${type}`} aria-invalid={fieldState.invalid} />{fieldState.error && <FieldError errors={[fieldState.error]} />}</Field>} />
        {form.formState.errors.root && <FieldError errors={[form.formState.errors.root]} />}
        <DialogFooter className="mt-4"><Button type="button" variant="outline" disabled={isSubmitting} onClick={() => { form.reset(); setOpen(false); }}>Cancelar</Button><Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Salvando..." : "Salvar"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
