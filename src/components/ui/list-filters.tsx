"use client";

import { useEffect, useRef, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";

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
  const formRef = useRef<HTMLFormElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  function applyFilters() {
    const form = formRef.current;

    if (!form) {
      return;
    }

    const params = new URLSearchParams();

    for (const [key, value] of new FormData(form).entries()) {
      if (typeof value === "string" && value.trim()) {
        params.append(key, value);
      }
    }

    const query = params.toString();
    const href = query ? `${pathname}?${query}` : pathname;

    startTransition(() => {
      router.replace(href, { scroll: false });
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    applyFilters();
  }

  function handleSearchChange() {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(applyFilters, 500);
  }

  function clearFilters() {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    startTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  }

  const formKey = `${searchDefaultValue}:${appliedFilters.join("|")}`;

  return (
    <form key={formKey} className="space-y-3" onSubmit={handleSubmit} ref={formRef}>
      <div className="flex items-center gap-2">
        <SearchInput
          className="flex-1"
          defaultValue={searchDefaultValue}
          name="search"
          onChange={handleSearchChange}
          placeholder={searchPlaceholder}
        />
        <Button disabled={isPending} type="submit">
          Aplicar
        </Button>
        <Button disabled={isPending} onClick={clearFilters} type="button" variant="outline">
          Limpar filtros
        </Button>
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
