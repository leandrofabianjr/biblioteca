import { z } from "zod";

export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().catch(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).catch(20).default(20),
  search: z.string().trim().max(120).catch("").default(""),
});

export const relationOptionSchema = z.object({
  id: z.uuid(),
  label: z.string().trim().min(1),
});

export const relationIdsSchema = z.array(z.uuid()).default([]);

export type ListSearchParams = Record<string, string | string[] | undefined>;

export type ListQuery = z.output<typeof listQuerySchema>;
export type RelationIds = z.output<typeof relationIdsSchema>;
export type RelationOption = z.output<typeof relationOptionSchema>;
