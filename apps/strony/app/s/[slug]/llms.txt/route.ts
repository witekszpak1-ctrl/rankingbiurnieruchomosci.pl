import { getSite } from "@/lib/sites";

/**
 * llms.txt strony klienta: krótki opis firmy, usług i kontaktu dla asystentów AI (ChatGPT, Claude, Perplexity).
 * Na subdomenie klienta adres /llms.txt trafia tu przez middleware.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await getSite(slug);
  if (!site) return new Response("Nie znaleziono", { status: 404 });
  const plain = (s: string) => s.replaceAll("*", "").replace(/\s+/g, " ").trim();
  const c = site.company;
  const lines = [`# ${c.name}`, "", `> ${plain(site.seo.description)}`, "", "## Kontakt"];
  if (c.phone) lines.push(`- Telefon: ${c.phone}`);
  if (c.email) lines.push(`- E-mail: ${c.email}`);
  if (c.address) lines.push(`- Adres: ${c.address}`);
  if (c.city) lines.push(`- Miasto: ${c.city}`);
  if (c.hours) lines.push(`- Godziny: ${c.hours}`);
  for (const b of site.blocks) {
    if (b.type === "uslugi") {
      lines.push("", `## ${plain(b.title)}`, ...b.items.map((i) => `- ${plain(i.title)}: ${plain(i.text)}`));
    } else if (b.type === "onas") {
      lines.push("", `## ${plain(b.title)}`, ...b.paragraphs.map(plain));
    } else if (b.type === "faq") {
      lines.push("", `## ${plain(b.title)}`, ...b.items.map((i) => `- ${plain(i.q)} ${plain(i.a)}`));
    }
  }
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
