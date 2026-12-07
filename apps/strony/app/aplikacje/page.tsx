import type { Metadata } from "next";
import { AppsLanding } from "@/components/landing/AppsLanding";
import { BRAND } from "@/lib/landing";
import { one, type SearchParams } from "@/lib/page";

export const metadata: Metadata = {
  title: `Aplikacje AI i automatyzacje na zamówienie | ${BRAND.name}`,
  description:
    "Aplikacje AI, CRM-y, generatory ofert i automatyzacje szyte na miarę firmy. Za 10, 20 albo 30 tys. zł zamiast setek tysięcy. Najpierw robimy, płacisz, gdy aplikacja Ci pasuje. Bez przedpłat i zadatków.",
};

export default async function Aplikacje({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  return <AppsLanding state={{ status: one(sp.zapytanie) }} ideas={one(sp.uslugi) ?? undefined} />;
}
