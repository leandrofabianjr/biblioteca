"use client";

import { ItemListErrorScreen } from "@/components/item-list-error-screen";

type ItemsErrorProps = {
  reset: () => void;
};

export default function ItemsError({ reset }: ItemsErrorProps) {
  return <ItemListErrorScreen reset={reset} />;
}
