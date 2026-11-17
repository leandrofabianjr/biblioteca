"use client";

import type { ReactNode } from "react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";
import { SearchInput } from "@/components/ui/search-input";

type ListFiltersProps = {
  appliedFilters?: string[];
  children?: ReactNode;
  pathname: string;
  searchDefaultValue?: string;
  searchPlaceholder?: string;
};

export function ListFilters({
  appliedFilters = [],
  children,
  pathname,
  searchDefaultValue = "",
  searchPlaceholder = "Buscar",
}: ListFiltersProps) {
  return (
    <form action={pathname} className="space-y-3">
      <div className="flex items-center gap-2">
        <SearchInput
          className="flex-1"
          defaultValue={searchDefaultValue}
          name="search"
          placeholder={searchPlaceholder}
        />
        <Button type="submit">Aplicar</Button>
      </div>
      <Accordion className="border-0 bg-card">
        <AccordionItem value="advanced-filters">
          <AccordionTrigger>
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <span>Filtros avançados</span>
              <span className="truncate text-muted-foreground">
                {appliedFilters.length > 0
                  ? appliedFilters.join(" · ")
                  : "Nenhum filtro aplicado"}
              </span>
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <FieldSet>
              <FieldLegend className="sr-only">Filtros avançados</FieldLegend>
              <FieldGroup className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {children}
              </FieldGroup>
            </FieldSet>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </form>
  );
}
