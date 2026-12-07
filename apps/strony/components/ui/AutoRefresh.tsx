"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Odświeża dane strony co kilka sekund (postęp analizy i robienia strony), bez przeładowania całej strony. */
export default function AutoRefresh({ ms = 3000 }: { ms?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), ms);
    return () => clearInterval(t);
  }, [router, ms]);
  return null;
}
