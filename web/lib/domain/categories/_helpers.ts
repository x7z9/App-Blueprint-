import { auditLogEntity, notificationEntity } from "./base";
import type { EntityDef, FieldDef, RoleDef, ScreenDef } from "@/lib/domain/types";

/**
 * Small factories for category definitions.
 *
 * Categories are authored data, but repetition invites drift (a renamed field
 * in one category and not another). These helpers keep the shape consistent
 * while leaving each category's semantics explicit.
 */

export const entity = (
  id: string,
  name: string,
  purpose: string,
  fields: FieldDef[],
  relations: EntityDef["relations"] = [],
): EntityDef => ({ id, name, purpose, fields, relations });

export const f = (name: string, type: string, note?: string, extra?: Partial<FieldDef>): FieldDef => ({
  name,
  type,
  ...(note ? { note } : {}),
  ...extra,
});

export const stdTimestamps: FieldDef[] = [
  f("createdAt", "timestamptz", "server-set"),
  f("updatedAt", "timestamptz", "server-set"),
  f("deletedAt", "timestamptz | null", "soft delete with retention purge"),
];

export const stdPrefix = (table: string, extra: FieldDef[] = []): FieldDef[] => [
  f("id", "uuid", "primary key"),
  f(`${singular(table)}Id`, "uuid | null", "tenant or owner scoping", { indexed: true }),
  ...extra,
];

export const singular = (table: string): string => table.replace(/ies$/, "y").replace(/s$/, "");

export const idFields = (name: string, note = "foreign key"): FieldDef =>
  f(name, "uuid", note, { indexed: true });

export const role = (r: RoleDef): RoleDef => r;

export const screen = (
  id: string,
  name: string,
  route: string,
  purpose: string,
  roles: string[],
  states: string[] = ["loading", "empty", "ready", "error"],
): ScreenDef => ({ id, name, route, purpose, roles, states });

export const commonSystemEntities: EntityDef[] = [auditLogEntity, notificationEntity];

export const userTable = (extra: FieldDef[] = []): EntityDef =>
  entity(
    "users",
    "User",
    "Authenticated person. Personal data is minimised and never exposed in list endpoints.",
    [
      f("id", "uuid"),
      f("email", "citext", "normalised, unique, case-insensitive", { indexed: true, sensitive: true }),
      f("displayName", "string(120)", undefined, { sensitive: true }),
      f("emailVerifiedAt", "timestamptz | null"),
      f("passwordHash", "text", "Argon2id; never returned by any API", { sensitive: true }),
      f("mfaEnabled", "boolean"),
      f("lastSeenAt", "timestamptz | null"),
      ...extra,
      ...stdTimestamps,
    ],
    [],
  );

export const dateWindowFields = (): FieldDef[] => [
  f("startsAt", "timestamptz", "inclusive", { indexed: true }),
  f("endsAt", "timestamptz", "exclusive; CHECK (endsAt > startsAt)", { indexed: true }),
];
