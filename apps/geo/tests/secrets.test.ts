import { afterEach, describe, expect, it, vi } from "vitest";

import { decryptSecret, deriveKey, encryptSecret, maskSecret, parseSecretValue, providerByName, secretsKeyProblem } from "@/lib/secrets";

const RAW = "k".repeat(40);
const KEY = deriveKey(RAW);
const OPENAI = providerByName("openai")!;
const ANTHROPIC = providerByName("anthropic")!;

describe("szyfrowanie kluczy API", () => {
  it("odszyfrowuje to, co zaszyfrowano, a szyfrogram nie zawiera tekstu jawnego", () => {
    const plain = "sk-test-abcdefghijklmnopqrstuvwxyz1234";
    const enc = encryptSecret("openai", plain, KEY);
    expect(enc.ciphertext.toString("utf8")).not.toContain("sk-test");
    expect(enc.ciphertext.toString("hex")).not.toContain(Buffer.from(plain).toString("hex"));
    expect(enc.iv).toHaveLength(12);
    expect(enc.tag).toHaveLength(16);
    expect(enc.last4).toBe("1234");
    expect(decryptSecret("openai", enc, KEY)).toBe(plain);
  });
  it("każdy zapis ma inny wektor i inny szyfrogram", () => {
    const a = encryptSecret("openai", "sk-aaaaaaaaaaaaaaaaaaaaaaaa", KEY);
    const b = encryptSecret("openai", "sk-aaaaaaaaaaaaaaaaaaaaaaaa", KEY);
    expect(a.iv.equals(b.iv)).toBe(false);
    expect(a.ciphertext.equals(b.ciphertext)).toBe(false);
  });
  it("zły klucz, inna nazwa albo zmieniony szyfrogram nie przechodzą", () => {
    const enc = encryptSecret("openai", "sk-aaaaaaaaaaaaaaaaaaaaaaaa", KEY);
    expect(() => decryptSecret("openai", enc, deriveKey("z".repeat(40)))).toThrow();
    expect(() => decryptSecret("anthropic", enc, KEY)).toThrow();
    const tampered = { ...enc, ciphertext: Buffer.from(enc.ciphertext) };
    tampered.ciphertext[0] ^= 1;
    expect(() => decryptSecret("openai", tampered, KEY)).toThrow();
  });
  it("klucz z GEO_SECRETS_KEY: wymaga co najmniej 32 znaków", () => {
    expect(secretsKeyProblem(undefined)).toMatch(/GEO_SECRETS_KEY/);
    expect(secretsKeyProblem("krotki")).toMatch(/za krótka/);
    expect(secretsKeyProblem(RAW)).toBeNull();
    expect(() => deriveKey("krotki")).toThrow();
    expect(deriveKey(RAW)).toHaveLength(32);
    expect(deriveKey(RAW).equals(deriveKey(RAW))).toBe(true);
  });
});

describe("zapasowe źródło klucza", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("bez GEO_SECRETS_KEY używa GEO_SESSION_SECRET, a ustawiona zmienna ma pierwszeństwo", () => {
    vi.stubEnv("GEO_SECRETS_KEY", "");
    vi.stubEnv("GEO_SESSION_SECRET", "s".repeat(40));
    expect(secretsKeyProblem()).toBeNull();
    expect(deriveKey().equals(deriveKey("s".repeat(40)))).toBe(true);
    vi.stubEnv("GEO_SECRETS_KEY", RAW);
    expect(deriveKey().equals(KEY)).toBe(true);
    vi.stubEnv("GEO_SECRETS_KEY", "");
    vi.stubEnv("GEO_SESSION_SECRET", "");
    expect(secretsKeyProblem()).toMatch(/GEO_SECRETS_KEY/);
  });
});

describe("maska i walidacja", () => {
  it("maska pokazuje tylko początek dostawcy i 4 ostatnie znaki", () => {
    expect(maskSecret(OPENAI.prefix, "a1b2")).toBe("sk-…a1b2");
    expect(maskSecret(ANTHROPIC.prefix, "zz99")).toBe("sk-ant-…zz99");
  });
  it("przyjmuje poprawne klucze i usuwa białe znaki z wklejenia", () => {
    expect(parseSecretValue(OPENAI, "  sk-abcdefghijklmnopqrstuvwxyz\n")).toEqual({ ok: true, value: "sk-abcdefghijklmnopqrstuvwxyz" });
    expect(parseSecretValue(ANTHROPIC, "sk-ant-api03-abcdefghijklmnopqrstuvwxyz").ok).toBe(true);
  });
  it("odrzuca puste, krótkie, cudze i z dziwnymi znakami", () => {
    expect(parseSecretValue(OPENAI, "").ok).toBe(false);
    expect(parseSecretValue(OPENAI, "sk-krotki").ok).toBe(false);
    expect(parseSecretValue(ANTHROPIC, "sk-abcdefghijklmnopqrstuvwxyz").ok).toBe(false);
    expect(parseSecretValue(OPENAI, "sk-abcdefghijklmnopqrstuvwxyz';drop").ok).toBe(false);
  });
  it("nie zna nieznanego dostawcy", () => {
    expect(providerByName("xyz")).toBeNull();
  });
});
