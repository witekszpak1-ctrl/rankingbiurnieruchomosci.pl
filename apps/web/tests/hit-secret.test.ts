import { describe, expect, it } from "vitest";

import { hitSecret, hitToken } from "../lib/hit-token";

describe("hitSecret", () => {
  it("prefers the admin secret (portal nieruchomości, bez zmian)", () => {
    expect(hitSecret({ ADMIN_SESSION_SECRET: "a".repeat(40), DATABASE_URL: "postgres://x" })).toBe("a".repeat(40));
  });

  it("falls back to the database URL on portals without a panel", () => {
    expect(hitSecret({ DATABASE_URL: "postgres://x" })).toBe("postgres://x");
    expect(hitSecret({ ADMIN_SESSION_SECRET: "  ", DATABASE_URL: "postgres://x" })).toBe("postgres://x");
  });

  it("returns null when nothing is set", () => {
    expect(hitSecret({})).toBeNull();
  });

  it("token does not contain the secret", async () => {
    const token = await hitToken("postgres://user:pass@host/db");
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(token).not.toContain("pass");
  });
});
