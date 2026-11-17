"use client";

import { useState } from "react";

import type { RelationOption } from "@/dto/common";

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxClear,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
} from "@/components/ui/combobox";
import { Field, FieldLabel } from "@/components/ui/field";

type RelationFilterProps = {
  emptyMessage?: string;
  id: string;
  label: string;
  name: string;
  options: RelationOption[];
  onSelectedIdsChange?: (selectedIds: string[]) => void;
  placeholder?: string;
  selectedIds: string[];
};

export function RelationFilter({ options, selectedIds, ...props }: RelationFilterProps) {
  const componentKey = `${options.map((option) => option.id).join(",")}:${selectedIds.join(",")}`;

  return <RelationFilterContent key={componentKey} options={options} selectedIds={selectedIds} {...props} />;
}

function RelationFilterContent({
  emptyMessage = "Nenhuma opção encontrada.",
  id,
  label,
  name,
  options,
  onSelectedIdsChange,
  placeholder = "Buscar opções",
  selectedIds: initialSelectedIds,
}: RelationFilterProps) {
  const [value, setValue] = useState(() =>
    options.filter((option) => initialSelectedIds.includes(option.id)),
  );

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Combobox
        itemToStringValue={(option) => option.label}
        items={options}
        multiple
        onValueChange={(nextValue) => {
          setValue(nextValue);
          onSelectedIdsChange?.(nextValue.map((option) => option.id));
        }}
        value={value}
      >
        <ComboboxChips>
          <ComboboxValue>
            {value.map((option) => (
              <ComboboxChip key={option.id}>{option.label}</ComboboxChip>
            ))}
          </ComboboxValue>
          <ComboboxChipsInput id={id} placeholder={placeholder} />
          <ComboboxClear aria-label={`Limpar ${label.toLocaleLowerCase("pt-BR")}`} />
        </ComboboxChips>
        <ComboboxContent>
          <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
          <ComboboxList>
            {(option) => (
              <ComboboxItem key={option.id} value={option}>
                {option.label}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
        {value.map((option) => (
          <input key={option.id} name={name} type="hidden" value={option.id} />
        ))}
      </Combobox>
    </Field>
  );
}
