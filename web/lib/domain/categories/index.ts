import type { Category } from "@/lib/domain/types";

import { saas } from "./saas";
import { ecommerce } from "./commerce";
import { marketplace } from "./marketplace";
import { crm, erp, projectManagement, analyticsDashboard } from "./operations";
import { healthcare, lms, booking } from "./industry";
import { fintech, social, aiApp } from "./regulated";
import { contentPlatform, portfolio } from "./content";

/**
 * The application category library.
 *
 * Adding a category is a data change, not a code change: implement the
 * `Category` contract and register it here. The generator, validation,
 * wizard, and tests all derive from this registry.
 */
export const categories: readonly Category[] = [
  saas,
  ecommerce,
  marketplace,
  crm,
  erp,
  projectManagement,
  analyticsDashboard,
  healthcare,
  lms,
  booking,
  fintech,
  social,
  aiApp,
  contentPlatform,
  portfolio,
];

export const categoryById = new Map(categories.map((c) => [c.id, c]));

export function getCategory(id: string): Category | undefined {
  return categoryById.get(id);
}

export function requireCategory(id: string): Category {
  const found = categoryById.get(id);
  if (!found) throw new Error(`Unknown category: ${id}`);
  return found;
}

export const categoryGroups: { group: string; items: Category[] }[] = Array.from(
  categories.reduce((map, category) => {
    const list = map.get(category.group) ?? [];
    list.push(category);
    map.set(category.group, list);
    return map;
  }, new Map<string, Category[]>()),
  ([group, items]) => ({ group, items }),
);
