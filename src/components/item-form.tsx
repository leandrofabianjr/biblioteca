"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RelationFilter } from "@/components/ui/relation-filter";
import { itemFormSchema, type ItemFormInput, type ItemFormValues } from "@/dto/item-form";
import { saveItem } from "@/lib/item-mutations";
import type { RelationOption } from "@/dto/common";

type Props = { authors: RelationOption[]; defaults: ItemFormInput; genres: RelationOption[]; itemUuid?: string; locations: RelationOption[]; publishers: RelationOption[] };
export function ItemForm({ itemUuid, ...data }: Props) {
  const router = useRouter(); const form = useForm<ItemFormInput, unknown, ItemFormValues>({ defaultValues: data.defaults, resolver: zodResolver(itemFormSchema) });
  async function submit(values: ItemFormValues) { await saveItem(values, itemUuid); router.back(); router.refresh(); }
  return <form className="w-full" onSubmit={form.handleSubmit(submit)}><FieldGroup>
    <Controller control={form.control} name="description" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="description">Descrição</FieldLabel><Input {...field} aria-invalid={fieldState.invalid} id="description" />{fieldState.error && <FieldError errors={[fieldState.error]} />}</Field>} />
    <Controller control={form.control} name="year" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="year">Ano</FieldLabel><Input {...field} aria-invalid={fieldState.invalid} id="year" min="0" max="9999" type="number" value={field.value} onChange={(event) => field.onChange(event.target.value)} />{fieldState.error && <FieldError errors={[fieldState.error]} />}</Field>} />
    <Controller control={form.control} name="locationUuid" render={({ field }) => <Field><FieldLabel htmlFor="locationUuid">Localização</FieldLabel><NativeSelect {...field} id="locationUuid" value={field.value ?? ""}><NativeSelectOption value="">Sem localização</NativeSelectOption>{data.locations.map((option) => <NativeSelectOption key={option.id} value={option.id}>{option.label}</NativeSelectOption>)}</NativeSelect></Field>} />
    {([['authorIds', 'Autores', data.authors], ['genreIds', 'Gêneros', data.genres], ['publisherIds', 'Editoras', data.publishers]] as const).map(([name, label, options]) => <Controller key={name} control={form.control} name={name} render={({ field }) => <RelationFilter id={name} label={label} name={name} onSelectedIdsChange={field.onChange} options={options} selectedIds={field.value} />} />)}
    <div className="flex justify-end gap-2"><Button onClick={() => router.back()} type="button" variant="outline">Cancelar</Button><Button type="submit">Salvar</Button></div>
  </FieldGroup></form>;
}
