"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Wybór portalu jako lista: przy 9 portalach przyciski zajmowały trzy wiersze. */
export function PortalFilter({ value, options }: { value: string; options: { value: string; label: string; href: string }[] }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  return (
    <select className="ib-portal" aria-label="Portal" aria-busy={busy} value={value}
      onChange={(e) => { const o = options.find((x) => x.value === e.target.value); if (o) start(() => router.push(o.href, { scroll: false })); }}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
