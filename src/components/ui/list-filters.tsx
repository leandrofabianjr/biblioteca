import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";

type ListFiltersProps = {
  children?: ReactNode;
  pathname: string;
  searchDefaultValue?: string;
  searchPlaceholder?: string;
};

export function ListFilters({
  children,
  pathname,
  searchDefaultValue = "",
  searchPlaceholder = "Buscar",
}: ListFiltersProps) {
  return (
    <form
      action={pathname}
      className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <div className="min-w-0 flex-1">
        <SearchInput
          defaultValue={searchDefaultValue}
          name="search"
          placeholder={searchPlaceholder}
        />
      </div>
      {children}
      <Button type="submit">Aplicar</Button>
    </form>
  );
}
