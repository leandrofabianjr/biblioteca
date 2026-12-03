"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { relationCreateSchema, type RelationCreateInput, type RelationType } from "@/dto/relation-create";
import { createRelation, updateRelation } from "@/lib/relation-mutations";

export function RelationForm({ type, pathname, id, label = "", modal }: { type: RelationType; pathname: string; id?: string; label?: string; modal: boolean }) {
  const router = useRouter();
  const form = useForm<RelationCreateInput>({ defaultValues: { label }, resolver: zodResolver(relationCreateSchema) });
  function close() { if (modal) router.back(); else router.push(pathname); }
  async function submit(values: RelationCreateInput) {
    try {
      if (id) await updateRelation(type, id, values);
      else await createRelation(type, values);
      close();
      router.refresh();
    } catch {
      form.setError("root", { message: "Não foi possível salvar o registro. Tente novamente." });
    }
  }
  return <form onSubmit={form.handleSubmit(submit)} className="space-y-4">
    <Controller control={form.control} name="label" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="relation-label">Nome</FieldLabel><Input {...field} id="relation-label" aria-invalid={fieldState.invalid} />{fieldState.error && <FieldError errors={[fieldState.error]} />}</Field>} />
    {form.formState.errors.root && <FieldError errors={[form.formState.errors.root]} />}
    <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={close} disabled={form.formState.isSubmitting}>Cancelar</Button><Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Salvando..." : "Salvar"}</Button></div>
  </form>;
}
