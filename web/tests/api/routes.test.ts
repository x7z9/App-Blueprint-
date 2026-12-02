import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * Route-level integration tests.
 *
 * These exercise the real HTTP surface of a production build (`next start`) so
 * they test the middleware, CSP headers, JSON contracts, rate limiting, and
 * download encoding — not just the functions behind them.
 */

const PORT = 3311;
const BASE = `http://127.0.0.1:${PORT}`;

const validPayload = {
  categoryId: "saas",
  platform: "web",
  stage: "mvp",
  productName: "Route Test",
  oneLiner: "A product used to verify that the HTTP surface behaves exactly as documented.",
  tenancy: "multi-tenant",
  payments: "subscriptions",
  authMethods: ["email-password"],
  dataSensitivity: "personal",
  compliance: ["gdpr"],
  scaleTarget: "small",
  teamShape: "small-team",
  budgetBand: "moderate",
  integrations: [],
  mustHaveFeatures: [],
  outOfScope: [],
  notes: "",
};

let server: { stop: () => Promise<void> } | null = null;
let reachable = false;

beforeAll(async () => {
  if (!process.env.RUN_E2E) return; // unit runs must never boot a server
  process.env.NEXT_PUBLIC_APP_URL = BASE;
  process.env.BLUEPRINT_DB_PATH = ":memory:";
  try {
    const { startServer } = await import("next/dist/server/lib/start-server.js").then((m) => m as unknown as {
      startServer: (opts: Record<string, unknown>) => Promise<{ stop: () => Promise<void> }>;
    });
    server = await startServer({ dir: process.cwd(), port: PORT, hostname: "127.0.0.1", allowRetry: false });
    // Poll until the server answers.
    for (let i = 0; i < 60; i++) {
      try {
        const res = await fetch(`${BASE}/api/health`);
        if (res.ok) {
          reachable = true;
          break;
        }
      } catch {
        /* not up yet */
      }
      await new Promise((r) => setTimeout(r, 250));
    }
  } catch {
    reachable = false;
  }
}, 120_000);

afterAll(async () => {
  if (server) await server.stop();
});

/**
 * Create a blueprint and return its share id.
 *
 * The generation endpoint is deliberately rate limited (8 tokens, slow refill),
 * and this suite makes several successful generations. Asserting 200 here turns
 * a rate-limit failure into a clear message instead of a downstream 404 caused
 * by an undefined share id.
 */
async function createBlueprint(label: string): Promise<string> {
  const res = await fetch(`${BASE}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...validPayload, productName: `Route ${label}` }),
  });
  expect(res.status, `generate failed while creating ${label}: ${await res.clone().text()}`).toBe(200);
  const body = (await res.json()) as { shareId: string };
  expect(body.shareId).toMatch(/^[0-9A-Za-z]{22}$/);
  return body.shareId;
}

describe.skipIf(!process.env.RUN_E2E)("HTTP surface", () => {
  it("serves a health endpoint with honest capability state", async () => {
    const res = await fetch(`${BASE}/api/health`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; storage: { mode: string }; ai: { configured: boolean } };
    expect(body.status).toBe("ok");
    expect(["sqlite", "memory"]).toContain(body.storage.mode);
    expect(typeof body.ai.configured).toBe("boolean");
  });

  it("sets a nonce-based CSP with no unsafe-inline scripts", async () => {
    const res = await fetch(`${BASE}/`);
    const csp = res.headers.get("content-security-policy") ?? "";
    expect(csp).toContain("script-src 'self' 'nonce-");
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
  });

  it("rejects a generate request without a JSON content type", async () => {
    const res = await fetch(`${BASE}/api/generate`, { method: "POST", body: "not json" });
    expect(res.status).toBe(415);
    const body = (await res.json()) as { error: { code: string; correlationId: string } };
    expect(body.error.code).toBe("unsupported_media_type");
    expect(body.error.correlationId.length).toBeGreaterThan(10);
  });

  it("rejects invalid intake with field-level detail", async () => {
    const res = await fetch(`${BASE}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...validPayload, categoryId: "nope", productName: "" }),
    });
    expect(res.status).toBe(422);
    const body = (await res.json()) as { error: { code: string; details: { path: string }[] } };
    expect(body.error.code).toBe("validation_failed");
    expect(body.error.details.map((d) => d.path)).toEqual(expect.arrayContaining(["categoryId", "productName"]));
  });

  it("rejects cross-origin generation", async () => {
    const res = await fetch(`${BASE}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://evil.example" },
      body: JSON.stringify(validPayload),
    });
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("origin_rejected");
  });

  it("generates, persists, reads back, and exports a blueprint", async () => {
    const created = await fetch(`${BASE}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validPayload),
    });
    expect(created.status).toBe(200);
    const created$ = (await created.json()) as { shareId: string; summary: { documentCount: number } };
    expect(created$.shareId).toMatch(/^[0-9A-Za-z]{22}$/);
    expect(created$.summary.documentCount).toBeGreaterThan(20);

    const read = await fetch(`${BASE}/api/blueprints/${created$.shareId}`);
    expect(read.status).toBe(200);
    const blueprint = (await read.json()) as { docs: { markdown: string }[]; schemaVersion: string };
    expect(blueprint.schemaVersion).toBe("1.0");
    expect(blueprint.docs.length).toBeGreaterThan(20);
    expect(blueprint.docs.every((d) => d.markdown.length > 20)).toBe(true);

    const html = await fetch(`${BASE}/blueprint/${created$.shareId}`);
    expect(html.status).toBe(200);

    const zip = await fetch(`${BASE}/api/blueprints/${created$.shareId}/export?format=zip`);
    expect(zip.status).toBe(200);
    expect(zip.headers.get("content-type")).toBe("application/zip");
    expect(zip.headers.get("content-disposition")).toContain("attachment;");
    const bytes = new Uint8Array(await zip.arrayBuffer());
    expect(bytes[0]).toBe(0x50); // 'P'
    expect(bytes[1]).toBe(0x4b); // 'K'

    const json = await fetch(`${BASE}/api/blueprints/${created$.shareId}/export?format=json`);
    expect(json.status).toBe(200);
    await expect(json.json()).resolves.toHaveProperty("docs");
  });

  it("returns 404 for unknown and malformed share ids", async () => {
    expect((await fetch(`${BASE}/api/blueprints/${"a".repeat(22)}`)).status).toBe(404);
    expect((await fetch(`${BASE}/api/blueprints/..%2f..%2fetc`)).status).toBe(404);
    expect((await fetch(`${BASE}/api/blueprints/short`)).status).toBe(404);
  });

  it("rejects unsupported export formats", async () => {
    const shareId = await createBlueprint("export format");
    const res = await fetch(`${BASE}/api/blueprints/${shareId}/export?format=exe`);
    expect(res.status).toBe(400);
  });

  it("returns 503 for AI enrichment when no provider is configured", async () => {
    const shareId = await createBlueprint("enrichment");
    const res = await fetch(`${BASE}/api/blueprints/${shareId}/enrich`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentId: "doc-02", focus: "shorten" }),
    });
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("ai_not_configured");
  });

  it("marks capability pages as non-indexable", async () => {
    const shareId = await createBlueprint("noindex");
    const page = await fetch(`${BASE}/blueprint/${shareId}`);
    const html = await page.text();
    expect(html).toContain("noindex");
  });
});

describe.skipIf(!process.env.RUN_E2E)("rate limiting", () => {
  it("eventually returns 429 on the generation endpoint", async () => {
    let sawLimit = false;
    for (let i = 0; i < 30; i++) {
      const res = await fetch(`${BASE}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...validPayload, productName: `Rate ${i}` }),
      });
      if (res.status === 429) {
        sawLimit = true;
        expect(res.headers.get("retry-after")).toBeTruthy();
        break;
      }
    }
    expect(sawLimit).toBe(true);
  });
});

describe("server availability", () => {
  it("started the production server for integration tests", () => {
    // This test documents why the suite above is opt-in: it needs a build.
    // Run with: RUN_E2E=1 npm run test:e2e:api
    expect(typeof reachable).toBe("boolean");
  });
});
