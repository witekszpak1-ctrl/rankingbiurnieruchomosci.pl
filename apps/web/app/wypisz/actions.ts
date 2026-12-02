"use server";

import { redirect } from "next/navigation";

import { decodeUnsubscribeEmail, verifyUnsubscribe } from "@/lib/award-mail";
import { suppressEmail } from "@/lib/award-mail-repo";

/** Wypisanie po kliknięciu przycisku (nie samym wejściem w link: skanery poczty otwierają linki same). */
export async function unsubscribeAction(formData: FormData) {
  const e = String(formData.get("e") ?? "");
  const t = String(formData.get("t") ?? "");
  const email = decodeUnsubscribeEmail(e);
  const secret = process.env.ADMIN_SESSION_SECRET ?? "";
  if (!email || !secret || !verifyUnsubscribe(email, t, secret)) redirect("/wypisz?blad=link");
  let ok = false;
  try {
    ok = await suppressEmail(email, "unsubscribe");
  } catch {
    ok = false;
  }
  redirect(ok ? "/wypisz?gotowe=1" : "/wypisz?blad=zapis");
}
