import { Notice, one, type SP } from "@/components/Notice";
import { AppShell } from "@/components/shell/AppShell";
import { Card, EmptyState, PageHeader, Pill } from "@/components/ui/ui";
import { formatDate } from "@/lib/admin-stats";
import { requireAdmin } from "@/lib/auth";
import { PORTAL_STATUS_LABEL, portalTone } from "@/lib/master";
import { listPortals, safely } from "@/lib/master-repo";
import { PIXELS, pixelCount } from "@/lib/pixels";
import { listPortalPixels, pixelsOrEmpty } from "@/lib/pixels-repo";
import { listSecretMeta } from "@/lib/secrets-repo";
import { maskSecret, PROVIDERS, secretsKeyProblem } from "@/lib/secrets";

import { deleteSecretAction, savePixelsAction, saveSecretAction } from "./actions";

export const metadata = { title: "Ustawienia" };
export const dynamic = "force-dynamic";

const MIGRATION_0006 = "Ta część wymaga migracji db/geo/0006_settings_bots.sql (właściciel bazy: npm run migrate w apps/geo z GEO_MIGRATE_URL).";

export default async function AdminSettings({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const me = await requireAdmin("/admin/ustawienia");
  const keyProblem = secretsKeyProblem();
  const secretsRes = await safely(listSecretMeta);
  const portalsRes = await safely(listPortals);
  const pixelsRes = await safely(listPortalPixels);
  const secrets = new Map((secretsRes.ok ? secretsRes.value : []).map((s) => [s.name, s]));
  const portals = portalsRes.ok ? portalsRes.value : [];
  const pixels = pixelsRes.ok ? pixelsRes.value : new Map();
  const openSlug = one(sp.portal);

  return (
    <AppShell user={me} current="/admin/ustawienia">
      <PageHeader
        eyebrow="Ustawienia"
        title="Klucze API i piksele"
        sub="Tu wpisujesz klucze do usług AI (LiteScrape, DataForSEO, Anthropic, OpenAI) oraz identyfikatory pikseli reklamowych i statystyk dla każdego portalu. Klucze zapisujemy w bazie tylko w postaci zaszyfrowanej i nigdy nie pokazujemy ich z powrotem. Piksele portal wczytuje dopiero po zgodzie odwiedzającego w oknie cookies."
      />
      <Notice error={one(sp.error)} ok={one(sp.ok)} />

      <Card id="klucze" className="mt-16" title="Klucze API" sub="Darmowa analiza na żywo (audyt dowolnej strony bez konta) korzysta z kluczy LiteScrape (strona firmy, Gemini, Google AI Mode, Google AI Overview, Bing AI), DataForSEO (ChatGPT) i Anthropic (Claude). Bez klucza LiteScrape analiza na żywo nie ruszy, bez pozostałych pominie ten asystent. Klucz OpenAI na razie nie jest używany. Przebiegi i koszty: Analizy na żywo.">
        {keyProblem ? (
          <p className="error" role="alert">
            Kluczy nie można teraz zapisać. {keyProblem} Ustaw w środowisku aplikacji GeoTrace zmienną GEO_SECRETS_KEY (losowy tekst, najmniej 32 znaki, np. wynik polecenia openssl rand -base64 36)
            i uruchom aplikację ponownie. Po jej zmianie zapisanych kluczy nie da się odczytać, trzeba je wpisać od nowa.
          </p>
        ) : null}
        {!secretsRes.ok ? <p className="error" role="alert">{MIGRATION_0006}</p> : null}
        <div className="stack-16">
          {PROVIDERS.map((p) => {
            const saved = secrets.get(p.name);
            return (
              <div key={p.name} className="edit-item">
                <div className="edit-form stack">
                  <div className="secret-row">
                    <b>{p.label}</b>
                    {saved ? <Pill tone="good" dot>zapisany</Pill> : <Pill tone="neutral">brak klucza</Pill>}
                    {saved ? <code aria-label="Zamaskowany klucz">{maskSecret(p.prefix, saved.last4)}</code> : null}
                    {saved ? <span className="muted">zapisano {formatDate(saved.updatedAt)}{saved.updatedBy ? `, ${saved.updatedBy}` : ""}</span> : null}
                  </div>
                  <form action={saveSecretAction} className="stack" autoComplete="off">
                    <input type="hidden" name="name" value={p.name} />
                    <label>{saved ? "Nowy klucz (zastąpi zapisany)" : "Klucz API"}
                      <input name="value" type="password" maxLength={400} autoComplete="new-password" spellCheck={false} placeholder={`${p.prefix}...`} disabled={Boolean(keyProblem) || !secretsRes.ok} required />
                    </label>
                    <p className="muted page-note">{p.hint}</p>
                    <div><button type="submit" disabled={Boolean(keyProblem) || !secretsRes.ok}>{saved ? "Wymień klucz" : "Zapisz klucz"}</button></div>
                  </form>
                  {saved ? (
                    <form action={deleteSecretAction}>
                      <input type="hidden" name="name" value={p.name} />
                      <button type="submit" className="btn ghost sm">Usuń klucz</button>
                    </form>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card id="piksele" className="mt-16" title="Piksele i statystyki portali" sub="Identyfikatory narzędzi reklamowych i statystycznych. Puste pole = narzędzie wyłączone. Każdy identyfikator jest ściśle sprawdzany pod kątem formatu.">
        <p className="muted">
          Portal czyta te identyfikatory co kilka minut i ładuje skrypty dopiero po zgodzie odwiedzającego: Google Analytics 4 po zgodzie na statystyki,
          Meta, TikTok i Google Ads po zgodzie na marketing. Bez zgody w kodzie strony nie ma żadnego skryptu tych narzędzi. Zmiana identyfikatora
          sprawia, że okno cookies zapyta odwiedzających o zgodę ponownie.
        </p>
        {!portalsRes.ok || !pixelsRes.ok ? <p className="error" role="alert">{MIGRATION_0006}</p> : null}
        {portalsRes.ok && pixelsRes.ok ? (
          <div className="edit-list mt-16">
            {portals.map((p) => {
              const v = pixelsOrEmpty(pixels, p.slug);
              const n = pixelCount(v);
              return (
                <details key={p.slug} className="edit-item" open={openSlug === p.slug}>
                  <summary>
                    <Pill tone={portalTone(p.status)} dot>{PORTAL_STATUS_LABEL[p.status]}</Pill> <b>{p.name}</b>
                    <span className="muted">{n ? `włączone narzędzia: ${n}` : "bez pikseli"}</span>
                  </summary>
                  <form action={savePixelsAction} className="stack edit-form" autoComplete="off">
                    <input type="hidden" name="slug" value={p.slug} />
                    <div className="pixel-grid">
                      {PIXELS.map((def) => (
                        <label key={def.key}>{def.label}
                          <input name={def.key} type="text" maxLength={60} defaultValue={v[def.key] ?? ""} placeholder={def.placeholder} autoComplete="off" spellCheck={false} />
                          <span className="muted page-note">{def.help} Zgoda: {def.category === "statistics" ? "statystyki" : "marketing"}.</span>
                        </label>
                      ))}
                    </div>
                    <div><button type="submit">Zapisz piksele</button></div>
                  </form>
                </details>
              );
            })}
            {portals.length === 0 ? <EmptyState icon="globe" title="Brak portali w rejestrze" /> : null}
          </div>
        ) : null}
      </Card>
    </AppShell>
  );
}
