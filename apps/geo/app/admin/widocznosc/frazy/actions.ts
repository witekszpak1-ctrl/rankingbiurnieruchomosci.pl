"use server";

import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import { deletePhrase, insertPhrase, setPhraseActive, updatePhrase } from "@/lib/ranking-repo";
import { RANKING_PORTALS, validatePhrase } from "@/lib/ranking-view";

const PAGE = "/admin/widocznosc/frazy";

function field(form: FormData, name: string): string {
  const v = form.get(name);
  return typeof v === "string" ? v.slice(0, 300) : "";
}

function portalOf(form: FormData): string {
  const slug = field(form, "industry");
  return Object.hasOwn(RANKING_PORTALS, slug) ? slug : "nieruchomosci";
}

function back(portal: string, kind: "ok" | "error", message: string): never {
  redirect(`${PAGE}?portal=${portal}&${kind}=${encodeURIComponent(message)}`);
}

function phraseId(form: FormData, portal: string): string {
  const id = field(form, "id");
  if (!/^\d{1,18}$/.test(id)) back(portal, "error", "Niepoprawna fraza.");
  return id;
}

function parsed(form: FormData, portal: string) {
  const result = validatePhrase({ industry: portal, kind: field(form, "kind"), template: field(form, "template"), everyDays: field(form, "everyDays") });
  if (!result.ok) back(portal, "error", result.error);
  return result.value;
}

/** Dodanie, zmiana, włączanie i usuwanie fraz pomiaru. Tylko administrator; nic tu nie wysyła płatnych zapytań. */
export async function addPhraseAction(form: FormData): Promise<void> {
  await requireAdmin(PAGE);
  const portal = portalOf(form);
  const value = parsed(form, portal);
  const added = await insertPhrase(value);
  back(portal, added ? "ok" : "error", added ? "Dodane. Robot zapyta o tę frazę przy najbliższym przebiegu." : "Taka fraza już jest.");
}

export async function updatePhraseAction(form: FormData): Promise<void> {
  await requireAdmin(PAGE);
  const portal = portalOf(form);
  const id = phraseId(form, portal);
  const value = parsed(form, portal);
  let saved: boolean | null = null;
  try {
    saved = await updatePhrase(id, value);
  } catch {
    saved = null; // np. taka sama fraza już istnieje
  }
  if (saved === null) back(portal, "error", "Nie zapisałem: taka fraza już jest albo baza odmówiła.");
  back(portal, saved ? "ok" : "error", saved ? "Zapisane." : "Nie znaleziono frazy.");
}

export async function togglePhraseAction(form: FormData): Promise<void> {
  await requireAdmin(PAGE);
  const portal = portalOf(form);
  const active = field(form, "active") === "1";
  const ok = await setPhraseActive(phraseId(form, portal), active);
  back(portal, ok ? "ok" : "error", ok ? (active ? "Fraza włączona." : "Fraza wyłączona, robot jej nie pyta.") : "Nie znaleziono frazy.");
}

export async function deletePhraseAction(form: FormData): Promise<void> {
  await requireAdmin(PAGE);
  const portal = portalOf(form);
  const ok = await deletePhrase(phraseId(form, portal));
  back(portal, ok ? "ok" : "error", ok ? "Fraza usunięta. Dotychczasowe wyniki zostają." : "Nie znaleziono frazy.");
}
