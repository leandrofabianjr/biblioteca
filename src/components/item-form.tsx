"use client";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RelationFilter } from "@/components/ui/relation-filter";
import { RelationCreateDialog } from "@/components/relation-create-dialog";
import { itemFormSchema, type ItemFormInput, type ItemFormValues } from "@/dto/item-form";
import { saveItem } from "@/lib/item-mutations";
import type { RelationOption } from "@/dto/common";

type Props = { authors: RelationOption[]; defaults: ItemFormInput; genres: RelationOption[]; itemUuid?: string; locations: RelationOption[]; publishers: RelationOption[] };
export function ItemForm({ itemUuid, ...data }: Props) {
  const router = useRouter(); const form = useForm<ItemFormInput, unknown, ItemFormValues>({ defaultValues: data.defaults, resolver: zodResolver(itemFormSchema) });
  const [options, setOptions] = useState({ author: data.authors, genre: data.genres, publisher: data.publishers, location: data.locations });
  async function submit(values: ItemFormValues) { await saveItem(values, itemUuid); router.back(); router.refresh(); }
  return <form className="w-full" onSubmit={form.handleSubmit(submit)}><FieldGroup>
    <Controller control={form.control} name="description" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="description">Descrição</FieldLabel><Input {...field} aria-invalid={fieldState.invalid} id="description" />{fieldState.error && <FieldError errors={[fieldState.error]} />}</Field>} />
    <Controller control={form.control} name="year" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="year">Ano</FieldLabel><Input {...field} aria-invalid={fieldState.invalid} id="year" min="0" max="9999" type="number" value={field.value} onChange={(event) => field.onChange(event.target.value)} />{fieldState.error && <FieldError errors={[fieldState.error]} />}</Field>} />
    <Controller control={form.control} name="locationUuid" render={({ field }) => <Field><FieldLabel htmlFor="locationUuid">Localização</FieldLabel><NativeSelect {...field} id="locationUuid" value={field.value}><NativeSelectOption value="">Sem localização</NativeSelectOption>{options.location.map((option) => <NativeSelectOption key={option.id} value={option.id}>{option.label}</NativeSelectOption>)}</NativeSelect><div><RelationCreateDialog type="location" label="localização" onCreated={(option) => { setOptions((current) => ({ ...current, location: [...current.location, option] })); field.onChange(option.id); }} /></div></Field>} />
    {([['authorIds', 'Autores', 'author', 'autor'], ['genreIds', 'Gêneros', 'genre', 'gênero'], ['publisherIds', 'Editoras', 'publisher', 'editora']] as const).map(([name, label, type, singular]) => <Controller key={name} control={form.control} name={name} render={({ field }) => <div className="space-y-2"><RelationFilter id={name} label={label} name={name} onSelectedIdsChange={field.onChange} options={options[type]} selectedIds={field.value} /><RelationCreateDialog type={type} label={singular} onCreated={(option) => { setOptions((current) => ({ ...current, [type]: [...current[type], option] })); field.onChange([...field.value, option.id]); }} /></div>} />)}
    <div className="flex justify-end gap-2"><Button onClick={() => router.back()} type="button" variant="outline">Cancelar</Button><Button type="submit">Salvar</Button></div>
  </FieldGroup></form>;
}
