// Nutrition figures for single products Runivore has reviewed, one entry per product.
// Every number comes from the product's own review post (data/products.json). A null means
// the review does not give that figure, or gives it with a unit that can't be trusted.
import { z } from "zod";
import raw from "@/data/products.json";
import { PRODUCT_TYPES } from "./schema";

export const productSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    name: z.string().min(1),
    brand: z.string().min(1),
    type: z.enum(PRODUCT_TYPES),
    // race = eaten during a run; the others are shown in the explorer but not offered by the planner.
    use: z.enum(["race", "pre-race", "recovery", "electrolyte"]),
    serving: z.string().min(1),
    carbsG: z.number().nonnegative().nullable(),
    sodiumMg: z.number().nonnegative().nullable(),
    caffeineMg: z.number().nonnegative().nullable(),
    // Price per serving in US dollars, only where the review states a price, with the review's own wording.
    priceUsd: z.number().positive().optional(),
    priceNote: z.string().min(1).optional(),
    review: z.string().regex(/^[a-z0-9_-]+$/),
    note: z.string().optional(),
  })
  .strict();

export type Product = z.infer<typeof productSchema>;

export function loadProducts(): Product[] {
  const products = z.array(productSchema).parse(raw);
  const ids = new Set<string>();
  for (const p of products) {
    if (ids.has(p.id)) throw new Error(`data/products.json: duplicate id "${p.id}"`);
    ids.add(p.id);
    if ((p.priceUsd === undefined) !== (p.priceNote === undefined))
      throw new Error(`data/products.json: "${p.id}" needs both priceUsd and priceNote, or neither`);
  }
  return products;
}
