import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { safeParseJson, safeStringify } from "@/lib/domain/safe-json";
import type { Blueprint } from "@/lib/domain/types";

/**
 * Persistence for saved and shared blueprints.
 *
 * Design notes:
 * - Uses the built-in `node:sqlite` driver so there is no native build step.
 * - Statements are always prepared with bound parameters; no string SQL.
 * - If a persistent file cannot be opened the store degrades to in-memory and
 *   reports that state through `getStoreInfo()` (surfaced by /api/health) rather
 *   than pretending persistence works.
 */

export interface StoredBlueprint {
  id: string;
  shareId: string;
  createdAt: string;
  updatedAt: string;
  productName: string;
  categoryId: string;
  riskTier: string;
  payload: string;
}

export type StoreMode = "sqlite" | "memory";

interface StoreHandle {
  db: DatabaseSync;
  mode: StoreMode;
  reason?: string;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS blueprints (
  id TEXT PRIMARY KEY,
  share_id TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  product_name TEXT NOT NULL,
  category_id TEXT NOT NULL,
  risk_tier TEXT NOT NULL,
  payload TEXT NOT NULL,
  checksum TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_blueprints_created_at ON blueprints (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_blueprints_category ON blueprints (category_id);

CREATE TABLE IF NOT EXISTS generation_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  blueprint_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  duration_ms INTEGER NOT NULL,
  document_count INTEGER NOT NULL,
  requirement_count INTEGER NOT NULL,
  risk_tier TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_created_at ON generation_events (created_at DESC);
`;

let handle: StoreHandle | null = null;

function openStore(): StoreHandle {
  if (handle) return handle;

  const defaultPath = process.env.BLUEPRINT_DB_PATH ?? resolve(process.cwd(), ".data", "blueprints.db");

  try {
    mkdirSync(dirname(defaultPath), { recursive: true });
    const db = new DatabaseSync(defaultPath);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA foreign_keys = ON;");
    db.exec("PRAGMA busy_timeout = 5000;");
    db.exec(SCHEMA);
    handle = { db, mode: "sqlite" };
    return handle;
  } catch (error) {
    // Do not lose the request: fall back to memory and report it honestly.
    const db = new DatabaseSync(":memory:");
    db.exec(SCHEMA);
    handle = {
      db,
      mode: "memory",
      reason: error instanceof Error ? error.message : "Unknown storage initialisation error",
    };
    return handle;
  }
}

export function getStoreInfo(): { mode: StoreMode; reason?: string } {
  const store = openStore();
  return { mode: store.mode, reason: store.reason };
}

/** Test hook: close and forget the current store. */
export function resetStore(): void {
  if (handle) {
    try {
      handle.db.close();
    } catch {
      /* already closed */
    }
  }
  handle = null;
}

export interface SaveResult {
  shareId: string;
  id: string;
}

export function saveBlueprint(blueprint: Blueprint, shareId: string): SaveResult {
  const store = openStore();
  const now = new Date().toISOString();
  const payload = safeStringify(blueprint);
  const checksum = checksumOf(payload);

  const stmt = store.db.prepare(
    `INSERT INTO blueprints (id, share_id, created_at, updated_at, product_name, category_id, risk_tier, payload, checksum)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(share_id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at, checksum = excluded.checksum`,
  );
  stmt.run(
    blueprint.id,
    shareId,
    blueprint.createdAt,
    now,
    blueprint.intake.productName,
    blueprint.category.id,
    blueprint.summary.riskTier,
    payload,
    checksum,
  );

  const event = store.db.prepare(
    `INSERT INTO generation_events (blueprint_id, created_at, duration_ms, document_count, requirement_count, risk_tier)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  event.run(blueprint.id, now, 0, blueprint.summary.documentCount, blueprint.summary.requirementCount, blueprint.summary.riskTier);

  return { shareId, id: blueprint.id };
}

export function getBlueprintByShareId(shareId: string): Blueprint | null {
  const store = openStore();
  const row = store.db
    .prepare(`SELECT payload, checksum FROM blueprints WHERE share_id = ?`)
    .get(shareId) as { payload: string; checksum: string } | undefined;
  if (!row) return null;
  if (checksumOf(row.payload) !== row.checksum) return null;
  return safeParseJson<Blueprint>(row.payload);
}

export interface BlueprintIndexEntry {
  shareId: string;
  productName: string;
  categoryId: string;
  riskTier: string;
  createdAt: string;
}

export function listRecentBlueprints(limit = 20): BlueprintIndexEntry[] {
  const store = openStore();
  const safeLimit = Math.max(1, Math.min(Math.trunc(limit), 50));
  const rows = store.db
    .prepare(`SELECT share_id, product_name, category_id, risk_tier, created_at FROM blueprints ORDER BY created_at DESC LIMIT ?`)
    .all(safeLimit) as { share_id: string; product_name: string; category_id: string; risk_tier: string; created_at: string }[];

  return rows.map((r) => ({
    shareId: r.share_id,
    productName: r.product_name,
    categoryId: r.category_id,
    riskTier: r.risk_tier,
    createdAt: r.created_at,
  }));
}

export function deleteBlueprintByShareId(shareId: string): boolean {
  const store = openStore();
  const stmt = store.db.prepare(`DELETE FROM blueprints WHERE share_id = ?`);
  const result = stmt.run(shareId);
  return Number(result.changes) > 0;
}

export function countBlueprints(): number {
  const store = openStore();
  const row = store.db.prepare(`SELECT COUNT(*) AS count FROM blueprints`).get() as { count: number } | undefined;
  return row ? Number(row.count) : 0;
}

function checksumOf(payload: string): string {
  // FNV-1a: fast integrity check for detecting truncated or tampered payloads.
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
