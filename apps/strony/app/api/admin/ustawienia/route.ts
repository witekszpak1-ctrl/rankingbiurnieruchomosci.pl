import { isOperator, sessionEmail } from "@/lib/auth";
import { sameOrigin, seeOther, withQuery } from "@/lib/http";
import { mailReady, operators } from "@/lib/config";
import { unsubscribeUrl } from "@/lib/wysylka";
import { mails, sendMail } from "@/lib/mail";
import { cleanValue, keyDef, loadSettings, saveKey, testKey } from "@/lib/settings";

/** Klucze API z panelu operatora: zapis, usunięcie i bezpłatne sprawdzenie. Wartości nigdy nie wracają w odpowiedzi. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const email = await sessionEmail();
  if (!email || !isOperator(email)) return new Response("Brak dostępu", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  const def = keyDef(String(form.get("name") ?? ""));
  if (!def) return new Response("Nieznany klucz", { status: 400 });
  const action = String(form.get("akcja") ?? "zapisz");
  const back = (wynik: string) => seeOther(withQuery("/admin/ustawienia", { k: def.name, wynik }, `k-${def.name}`));

  if (action === "sprawdz") return back(`test-${await testKey(def.name)}`);
  if (action === "probny") {
    // Próbny mail tylko do operatora: adres z sesji, a przy logowaniu hasłem ("admin witek") adresy z pola "Twój e-mail (operator)".
    // Treść jak mail do firmy (z linkiem do dema), z dopiskiem [PRÓBA] - do żadnej firmy nic nie idzie (Witek 9.12.2026).
    await loadSettings();
    if (!mailReady()) return back("mail-testowy");
    const to = email.includes("@") ? [email] : operators();
    if (!to.length) return back("mail-brak");
    let status = "wyslany";
    for (const t of to) {
      const f = mails.siteForFirm(t, "Alfa Świdnica", "", "https://flyilo.com/demo/alfa.html", 14, await unsubscribeUrl("https://flyilo.com", t), null, "https://flyilo.com/s/myszewska/panel");
      const m = await sendMail({ ...f, subject: `[PRÓBA] ${f.subject}`, tag: "probny" });
      if (m.status !== "wyslany") status = m.status;
    }
    return back(`mail-${status}`);
  }
  if (action === "usun") {
    const err = await saveKey(def.name, null, email);
    return back(err ? `blad-${err}` : "usunieto");
  }
  const cleaned = cleanValue(def, String(form.get("value") ?? ""));
  if ("error" in cleaned) return back(`blad-${cleaned.error}`);
  const err = await saveKey(def.name, cleaned.value, email);
  if (err) return back(`blad-${err}`);
  // Po zapisie od razu sprawdzamy klucz, jeśli da się to zrobić za darmo i szybko.
  // Poczta: gdy są już serwer, login i hasło, sprawdzamy logowanie po zmianie każdego z pól SMTP.
  if (def.name.startsWith("SMTP_")) {
    const r = await testKey(def.name);
    return back(r === "smtp-brak" ? "zapisano" : `zapisano-${r}`);
  }
  if (def.testable && def.name !== "PAGESPEED_API_KEY") return back(`zapisano-${await testKey(def.name)}`);
  return back("zapisano");
}
