/** Prosty limit zapytań w pamięci procesu (jeden kontener). Przy kilku instancjach przeniesiemy go do bazy. */

type Bucket = { count: number; resetAt: number };

const g = globalThis as unknown as { __stronyLimits?: Map<string, Bucket> };
const buckets = (g.__stronyLimits ??= new Map<string, Bucket>());

export function hit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
    }
    return true;
  }
  if (b.count >= max) return false;
  b.count += 1;
  return true;
}

export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "local";
}
