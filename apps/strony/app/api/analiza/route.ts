import { issueCode, normEmail, pendingCookie } from "@/lib/auth";
import { sameOrigin, seeOther, withQuery } from "@/lib/http";
import { mails, sendMail } from "@/lib/mail";
import { clientIp, hit } from "@/lib/ratelimit";
import { addUpload, getAnalysis, patchAnalysis, removeUpload } from "@/lib/store";
import { field } from "@/lib/text";
import { imageType, MAX_SHOT_BYTES, MAX_SHOTS, type ShotType } from "@/lib/zrzuty";

/**
 * Zamówienie darmowej strony spod raportu: imię, e-mail, telefon, zgody, "co poprawić" i do 5 zrzutów stron, które się klientowi
 * podobają (pole "wzory", opcjonalne). Wysyłamy kod na e-mail; dopiero po jego
 * wpisaniu (api/logowanie, action=kod) zaczynamy robić stronę, żeby nie robić stron na cudze adresy.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response("Niedozwolone źródło formularza", { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Błędny formularz", { status: 400 });
  const id = field(form.get("id"), 40);
  const a = await getAnalysis(id);
  if (!a) return new Response("Nie ma takiej analizy", { status: 404 });
  const page = `/analiza/${a.id}`;

  if (!hit(`analiza-kontakt:${clientIp(req)}`, 8, 15 * 60_000)) return seeOther(withQuery(page, { blad: "limit" }, "kontakt"));
  if (a.status !== "gotowa" || !a.report) return seeOther(page);
  if (a.gen.status === "gotowa" || a.gen.status === "trwa" || a.gen.status === "czeka") return seeOther(page);

  const email = normEmail(field(form.get("email"), 254));
  const name = field(form.get("name"), 120);
  const phone = field(form.get("phone"), 40);
  const wishes = field(form.get("wishes"), 2000);
  const yes = (k: string) => field(form.get(k), 5) === "tak";
  if (!name) return seeOther(withQuery(page, { blad: "imie" }, "kontakt"));
  if (!email) return seeOther(withQuery(page, { blad: "email" }, "kontakt"));
  if (phone.replace(/\D/g, "").length < 9) return seeOther(withQuery(page, { blad: "telefon" }, "kontakt"));
  if (!yes("zgoda")) return seeOther(withQuery(page, { blad: "zgoda" }, "kontakt"));
  const consents = { email: true, phone: yes("zgoda_tel"), whatsapp: yes("zgoda_wa"), portfolio: yes("zgoda_realizacje"), at: Date.now() };

  // Zrzuty: najpierw sprawdzamy wszystkie, zapisujemy dopiero gdy są w porządku.
  const files = form.getAll("wzory").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > MAX_SHOTS) return seeOther(withQuery(page, { blad: "zrzuty" }, "kontakt"));
  const shots: { name: string; type: ShotType; size: number; data: string }[] = [];
  for (const f of files) {
    if (f.size > MAX_SHOT_BYTES) return seeOther(withQuery(page, { blad: "zrzuty" }, "kontakt"));
    const buf = Buffer.from(await f.arrayBuffer());
    const type = imageType(buf);
    if (!type) return seeOther(withQuery(page, { blad: "zrzuty" }, "kontakt"));
    shots.push({ name: field(f.name, 120) || "zrzut", type, size: f.size, data: buf.toString("base64") });
  }
  let shotIds = a.contact?.shots ?? [];
  if (shots.length) {
    const saved = await Promise.all(shots.map((s) => addUpload({ analysisId: a.id, ...s })));
    await Promise.all(shotIds.map((old) => removeUpload(old)));
    shotIds = saved.map((s) => s.id);
  }

  await patchAnalysis(a.id, (x) => {
    x.contact = { name, email, phone, wishes, shots: shotIds, consents, confirmedAt: null };
  });
  const code = await issueCode(email, { analysisId: a.id });
  if (!code) return seeOther(withQuery(page, { blad: "limit" }, "kontakt"));
  await sendMail(mails.code(email, code, true));
  const pending = await pendingCookie(req, email);
  return seeOther(`${page}#kod`, pending ? [pending] : []);
}
