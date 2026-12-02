import Anthropic from "@anthropic-ai/sdk";

import { CLAUDE_MODEL, type LivePlatform } from "./prompts";
import { parseAiMode, parseAiOverview, parseChatgpt, parseClaude, parseGemini, type Parsed } from "./text";

/**
 * Zapytania do dostawców w analizie na żywo. Ten sam kontrakt co w robocie (apps/worker/katalog_worker:
 * litescrape.py, dataforseo.py, claude_measure.py). Klucze przychodzą z geo.secrets (panel /admin/ustawienia),
 * nigdy nie trafiają do logów, komunikatów ani przeglądarki.
 */

export class ProviderError extends Error {
  constructor(
    message: string,
    /** Dostawca wyłączony do końca analizy (zły klucz, brak środków). */
    readonly fatal = false,
  ) {
    super(message);
  }
}

export type Keys = { litescrape: string | null; dataforseo: string | null; anthropic: string | null };

const LITESCRAPE_URL = "https://api.litescrape.com";
export const LITESCRAPE_COST_USD = 0.00015; // 0,15 USD za 1000 zapytań (lib/master.ts)
const DATAFORSEO_URL = "https://api.dataforseo.com/v3";
export const DATAFORSEO_LIVE_USD = 0.004;
const RETRY_STATUSES = new Set([429, 500, 502, 503, 504]);

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/** Ile milisekund zostało do terminu całej analizy (z zapasem); poniżej minimum nie zaczynamy nowego zapytania. */
function remaining(deadline: number, cap: number): number {
  return Math.min(cap, deadline - Date.now() - 3000);
}

const MIN_CALL_MS = 15_000;

async function liteScrape(key: string, kind: string, path: string, params: Record<string, string>, deadline: number, opts: { body?: unknown; retries?: number; timeoutMs?: number } = {}): Promise<Record<string, unknown>> {
  const url = new URL(LITESCRAPE_URL + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const retries = opts.retries ?? 1;
  for (let attempt = 0; ; attempt++) {
    const timeout = remaining(deadline, opts.timeoutMs ?? 110_000);
    if (timeout < MIN_CALL_MS) throw new ProviderError(`LiteScrape ${kind}: brak czasu na zapytanie`);
    let res: Response;
    try {
      res = await fetch(url, {
        method: opts.body ? "POST" : "GET",
        headers: { Authorization: `Bearer ${key}`, Accept: "application/json", ...(opts.body ? { "Content-Type": "application/json" } : {}) },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        signal: AbortSignal.timeout(timeout),
        cache: "no-store",
      });
    } catch (e) {
      if (attempt < retries) {
        await sleep(2000 * 2 ** attempt);
        continue;
      }
      throw new ProviderError(`LiteScrape ${kind}: ${e instanceof Error && e.name === "TimeoutError" ? "przekroczony czas" : "błąd sieci"}`);
    }
    if (res.status === 200) {
      const data = (await res.json().catch(() => null)) as unknown;
      if (!data || typeof data !== "object") throw new ProviderError(`LiteScrape ${kind}: odpowiedź nie jest JSON`);
      return data as Record<string, unknown>;
    }
    if (res.status === 401 || res.status === 403) throw new ProviderError("klucz LiteScrape odrzucony albo wyłączony", true);
    if (res.status === 402) throw new ProviderError("brak salda LiteScrape", true);
    if (RETRY_STATUSES.has(res.status) && attempt < retries) {
      await sleep(2000 * 2 ** attempt);
      continue;
    }
    throw new ProviderError(`LiteScrape ${kind}: HTTP ${res.status}`);
  }
}

/** Strona główna firmy jako HTML (jedno zapytanie LiteScrape, bez ponowień, jak w robocie). */
export async function fetchHomepage(key: string, domain: string, deadline: number): Promise<{ html: string; finalUrl: string }> {
  let lastError: ProviderError | null = null;
  for (const url of [`https://${domain}/`, `https://www.${domain}/`]) {
    try {
      const data = await liteScrape(key, "fetch", "/api/web/fetch", { timeout: "45" }, deadline, { body: { url, respond_with: "html", assert_status_code: 200 }, retries: 0, timeoutMs: 55_000 });
      const html = data.html;
      if (typeof html === "string" && html.length >= 50 && html.includes("<")) {
        const meta = (data.metadata && typeof data.metadata === "object" ? data.metadata : {}) as Record<string, unknown>;
        const finalUrl = [meta.final_url, meta.url, data.url].find((v): v is string => typeof v === "string" && v.startsWith("http")) ?? url;
        return { html, finalUrl };
      }
      lastError = new ProviderError("strona nie zwróciła HTML");
    } catch (e) {
      if (e instanceof ProviderError && e.fatal) throw e;
      lastError = e instanceof ProviderError ? e : new ProviderError("nie udało się pobrać strony");
    }
  }
  throw lastError ?? new ProviderError("nie udało się pobrać strony");
}

const LITE_PARSERS: Record<string, (d: unknown) => Parsed> = {
  gemini: parseGemini,
  google_ai_mode: parseAiMode,
  google_ai_overview: parseAiOverview,
  bing_ai_mode: parseAiMode, // te same pola text_blocks i references co Google AI Mode
};

async function askLiteScrape(key: string, p: LivePlatform, prompt: string, deadline: number): Promise<Parsed> {
  const data = await liteScrape(key, p.kind ?? p.name, p.path ?? "", { [p.queryParam ?? "q"]: prompt, ...(p.params ?? {}) }, deadline, { retries: 1, timeoutMs: 110_000 });
  return { ...LITE_PARSERS[p.name](data), costUsd: LITESCRAPE_COST_USD };
}

/** ChatGPT z prawdziwego interfejsu: DataForSEO LLM Scraper, jedno zadanie od ręki (do 120 s). */
async function askChatgpt(credentials: string, prompt: string, deadline: number): Promise<Parsed> {
  const timeout = remaining(deadline, 150_000);
  if (timeout < MIN_CALL_MS) throw new ProviderError("DataForSEO: brak czasu na zapytanie");
  const keyword = prompt.trim().slice(0, 2000).replaceAll("%", "%25").replaceAll("+", "%2B");
  const task = { keyword, location_code: 2616, language_code: "pl", force_web_search: true };
  let res: Response;
  try {
    res = await fetch(`${DATAFORSEO_URL}/ai_optimization/chat_gpt/llm_scraper/live/advanced`, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(credentials).toString("base64")}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify([task]),
      signal: AbortSignal.timeout(timeout),
      cache: "no-store",
    });
  } catch (e) {
    throw new ProviderError(`DataForSEO: ${e instanceof Error && e.name === "TimeoutError" ? "przekroczony czas" : "błąd sieci"}`);
  }
  if (res.status === 401) throw new ProviderError("DataForSEO odrzucił login albo hasło API", true);
  if (res.status === 402) throw new ProviderError("brak środków na koncie DataForSEO", true);
  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!data) throw new ProviderError(`DataForSEO: odpowiedź nie jest JSON (HTTP ${res.status})`);
  const checkCode = (code: unknown, message: unknown) => {
    if (typeof code !== "number" || code < 40000) return;
    const text = String(message ?? "").slice(0, 160);
    if (code >= 40100 && code < 40300) throw new ProviderError(`DataForSEO: konto, dostęp albo środki (${code})`, true);
    throw new ProviderError(`DataForSEO: ${code} ${text}`.trim());
  };
  checkCode(data.status_code, data.status_message);
  if (res.status !== 200) throw new ProviderError(`DataForSEO: HTTP ${res.status}`);
  const out = Array.isArray(data.tasks) ? (data.tasks[0] as Record<string, unknown> | undefined) : undefined;
  if (!out || typeof out !== "object") throw new ProviderError("DataForSEO: brak zadania w odpowiedzi");
  checkCode(out.status_code, out.status_message);
  const parsed = parseChatgpt(out);
  return { ...parsed, costUsd: parsed.costUsd || DATAFORSEO_LIVE_USD };
}

// USD za milion tokenów i za jedno wyszukiwanie (jak claude_measure.py, cennik z 1.12.2026).
const PRICE_INPUT = 0.1;
const PRICE_OUTPUT = 0.5;
const PRICE_SEARCH = 0.01;

export function claudeCostUsd(usage: Anthropic.Usage | null | undefined): number | null {
  if (!usage) return null;
  const searches = usage.server_tool_use?.web_search_requests ?? 0;
  const tokens = (usage.input_tokens ?? 0) * PRICE_INPUT + (usage.output_tokens ?? 0) * PRICE_OUTPUT;
  return Math.round((tokens / 1e6 + searches * PRICE_SEARCH) * 1e6) / 1e6;
}

/** Claude przez API Anthropic z wyszukiwaniem w sieci (Polska i miasto z pytania), jak claude_measure.py. */
async function askClaude(apiKey: string, prompt: string, city: string | null, deadline: number): Promise<Parsed> {
  const timeout = remaining(deadline, 120_000);
  if (timeout < MIN_CALL_MS) throw new ProviderError("Claude: brak czasu na zapytanie");
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout });
  const location: Anthropic.WebSearchTool20250305["user_location"] = { type: "approximate", country: "PL", timezone: "Europe/Warsaw", ...(city ? { city } : {}) };
  const tools: Anthropic.ToolUnion[] = [{ type: "web_search_20250305", name: "web_search", max_uses: 1, user_location: location }];
  const first: Anthropic.MessageParam = { role: "user", content: prompt };
  let cost = 0;
  try {
    let messages: Anthropic.MessageParam[] = [first];
    let response = await client.messages.create({ model: CLAUDE_MODEL, max_tokens: 4000, output_config: { effort: "low" }, tools, messages });
    cost += claudeCostUsd(response.usage) ?? 0;
    for (let i = 0; i < 3 && response.stop_reason === "pause_turn"; i++) {
      messages = [first, { role: "assistant", content: response.content }];
      response = await client.messages.create({ model: CLAUDE_MODEL, max_tokens: 4000, output_config: { effort: "low" }, tools, messages });
      cost += claudeCostUsd(response.usage) ?? 0;
    }
    if (response.stop_reason === "refusal") throw new ProviderError("Claude odmówił odpowiedzi");
    const parsed = parseClaude(JSON.parse(JSON.stringify(response)));
    return { ...parsed, costUsd: Math.round(cost * 1e6) / 1e6 };
  } catch (err) {
    if (err instanceof ProviderError) throw err;
    if (err instanceof Anthropic.AuthenticationError) throw new ProviderError("Anthropic odrzucił klucz API", true);
    if (err instanceof Anthropic.PermissionDeniedError) throw new ProviderError("klucz API Anthropic bez uprawnień do modelu albo wyszukiwania", true);
    if (err instanceof Anthropic.RateLimitError) throw new ProviderError("Claude: limit zapytań");
    if (err instanceof Anthropic.BadRequestError) {
      const msg = String(err.message ?? "").toLowerCase();
      if (msg.includes("credit balance") || msg.includes("billing")) throw new ProviderError("brak środków na koncie Anthropic", true);
      throw new ProviderError("Claude: błędne zapytanie");
    }
    if (err instanceof Anthropic.APIConnectionError) throw new ProviderError("Claude: błąd połączenia");
    if (err instanceof Anthropic.APIError) throw new ProviderError(`Claude: HTTP ${err.status ?? "?"}`);
    throw new ProviderError("Claude: nieznany błąd");
  }
}

/** Czy mamy klucz do platformy. */
export function platformAvailable(p: LivePlatform, keys: Keys): boolean {
  return Boolean(keys[p.provider]);
}

/** Jedno pytanie do jednej platformy; deadline to termin całej analizy (ms od epoki). */
export async function ask(p: LivePlatform, prompt: string, city: string | null, keys: Keys, deadline: number): Promise<Parsed> {
  const key = keys[p.provider];
  if (!key) throw new ProviderError(`brak klucza ${p.provider}`, true);
  if (p.provider === "litescrape") return askLiteScrape(key, p, prompt, deadline);
  if (p.provider === "dataforseo") return askChatgpt(key, prompt, deadline);
  return askClaude(key, prompt, city, deadline);
}
