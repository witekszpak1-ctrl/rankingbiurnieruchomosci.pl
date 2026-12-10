import { createPublicKey, verify, type JsonWebKey } from "node:crypto";

/**
 * Dostęp do stanu serwisu dla automatów z naszego repozytorium (GitHub Actions), bez wspólnego hasła:
 * akcja prosi GitHuba o podpisany token (OIDC), a my sprawdzamy podpis kluczem GitHuba i to, z którego
 * repozytorium, pliku i gałęzi przyszła. Token żyje kilka minut, więc nie ma czego wykraść na stałe.
 */
const ISSUER = "https://token.actions.githubusercontent.com";
// Od 10.12.2026 flyilo ma własne repo (witekszpak1-ctrl/flyilo). Stare repo zostaje na czas przejścia.
const REPOS = ["witekszpak1-ctrl/flyilo", "witekszpak1-ctrl/rankingbiurnieruchomosci.pl"];
const WORKFLOWS = REPOS.map((r) => `${r}/.github/workflows/flyilo-stan.yml@refs/heads/main`);
export const AUDIENCE = "flyilo";

let jwks: { at: number; keys: (JsonWebKey & { kid?: string })[] } | null = null;

async function keys(): Promise<(JsonWebKey & { kid?: string })[]> {
  if (jwks && Date.now() - jwks.at < 3600_000) return jwks.keys;
  const r = await fetch(`${ISSUER}/.well-known/jwks`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`jwks ${r.status}`);
  const j = (await r.json()) as { keys: (JsonWebKey & { kid?: string })[] };
  jwks = { at: Date.now(), keys: j.keys };
  return j.keys;
}

const b64 = (s: string) => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");

/** true, gdy nagłówek Authorization niesie ważny token z naszej akcji flyilo-stan na gałęzi main. */
export async function fromOurWorkflow(req: Request): Promise<boolean> {
  const m = /^Bearer\s+([\w-]+)\.([\w-]+)\.([\w-]+)$/.exec(req.headers.get("authorization") ?? "");
  if (!m) return false;
  try {
    const head = JSON.parse(b64(m[1]).toString("utf8")) as { alg: string; kid?: string };
    if (head.alg !== "RS256") return false;
    const jwk = (await keys()).find((k) => k.kid === head.kid);
    if (!jwk) return false;
    const ok = verify("RSA-SHA256", Buffer.from(`${m[1]}.${m[2]}`), createPublicKey({ key: jwk, format: "jwk" }), b64(m[3]));
    if (!ok) return false;
    const c = JSON.parse(b64(m[2]).toString("utf8")) as { iss: string; aud: string | string[]; exp: number; nbf?: number; repository: string; job_workflow_ref?: string; workflow_ref?: string; ref: string };
    const now = Date.now() / 1000;
    const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
    return c.iss === ISSUER && aud.includes(AUDIENCE) && c.exp > now && (c.nbf ?? 0) <= now + 60 && REPOS.includes(c.repository) && c.ref === "refs/heads/main" && WORKFLOWS.includes(c.workflow_ref ?? "");
  } catch {
    return false;
  }
}
