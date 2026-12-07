"use client";

import { useCallback, useEffect, useState } from "react";

type Ids = { ga4?: string; gtm?: string; gads?: string; meta?: string; tiktok?: string };
type Choice = { v: 1; stats: boolean; ads: boolean; at: number };

/* Identyfikatory sprawdza serwer przy zapisie (lib/tracking.ts); tu sprawdzamy jeszcze raz przed wstawieniem do kodu. */
const SAFE: Record<keyof Ids, RegExp> = {
  ga4: /^G-[A-Z0-9]{4,15}$/,
  gtm: /^GTM-[A-Z0-9]{4,10}$/,
  gads: /^AW-\d{6,12}$/,
  meta: /^\d{10,20}$/,
  tiktok: /^[A-Z0-9]{15,25}$/,
};

type W = Window & {
  dataLayer?: unknown[];
  gtag?: (...a: unknown[]) => void;
  fbq?: ((...a: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue?: unknown[] };
  _fbq?: unknown;
  ttq?: { load: (id: string) => void; page: () => void; track: (e: string) => void };
  TiktokAnalyticsObject?: string;
  __czLoaded?: boolean;
};

function addScript(src: string) {
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function inline(code: string) {
  const s = document.createElement("script");
  s.text = code;
  document.head.appendChild(s);
}

/** Oficjalne kody Google, Meta i TikToka, wstawiane dopiero po zgodzie (podstawowy tryb zgody Google v2). */
function loadTrackers(ids: Ids, c: Choice) {
  const w = window as W;
  if (w.__czLoaded) return;
  w.__czLoaded = true;
  const g = (k: keyof Ids) => (ids[k] && SAFE[k].test(ids[k]!) ? ids[k]! : null);
  const ga4 = c.stats ? g("ga4") : null;
  const gads = c.ads ? g("gads") : null;
  const gtm = c.stats || c.ads ? g("gtm") : null;

  if (ga4 || gads || gtm) {
    w.dataLayer = w.dataLayer || [];
    // gtag musi wkładać do dataLayer obiekt arguments, tak jak w oficjalnym kodzie Google.
    w.gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
    const on = (b: boolean) => (b ? "granted" : "denied");
    w.gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
    w.gtag("consent", "update", { ad_storage: on(c.ads), ad_user_data: on(c.ads), ad_personalization: on(c.ads), analytics_storage: on(c.stats) });
    w.gtag("js", new Date());
    if (ga4) w.gtag("config", ga4);
    if (gads) w.gtag("config", gads);
    if (ga4 || gads) addScript(`https://www.googletagmanager.com/gtag/js?id=${ga4 ?? gads}`);
    if (gtm) {
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      addScript(`https://www.googletagmanager.com/gtm.js?id=${gtm}`);
    }
  }

  const meta = c.ads ? g("meta") : null;
  if (meta) {
    inline(
      `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${meta}');fbq('track','PageView');`,
    );
  }

  const tiktok = c.ads ? g("tiktok") : null;
  if (tiktok) {
    inline(
      `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=d.createElement("script");n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=d.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};ttq.load('${tiktok}');ttq.page();}(window,document,'ttq');`,
    );
  }

  // Wysłany formularz (strona pokazuje podziękowanie): zdarzenie zgłoszenia dla statystyk i reklam, raz na adres.
  if (document.querySelector("[data-lead-ok]")) {
    const key = `cz-lead:${location.pathname}${location.search}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      /* tryb prywatny: wysyłamy bez zapamiętania */
    }
    if (w.gtag && (ga4 || gads)) w.gtag("event", "generate_lead");
    if (gtm) w.dataLayer?.push({ event: "generate_lead" });
    if (meta) w.fbq?.("track", "Lead");
    if (tiktok) w.ttq?.track("SubmitForm");
  }
}

/** Po cofnięciu zgody: usuwamy pliki cookie statystyk i reklam z tej domeny i domeny nadrzędnej. */
function clearCookies() {
  const names = document.cookie.split(";").map((c) => c.split("=")[0].trim());
  const hit = (n: string) => /^(_ga|_gid|_gat|_gcl_|_fbp|_fbc|_ttp|_tt_|ttcsid)/.test(n);
  const host = location.hostname;
  const parts = host.split(".");
  const domains = ["", host, ...parts.map((_, i) => "." + parts.slice(i).join(".")).filter((d) => d.split(".").length > 2)];
  for (const n of names.filter(hit)) {
    for (const d of domains) document.cookie = `${n}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
  }
}

/**
 * Baner zgody na pliki cookie strony klienta. Pojawia się tylko, gdy klient dodał w panelu kody statystyk albo reklam.
 * Do decyzji nic się nie ładuje. Przyciski „Akceptuję wszystkie” i „Tylko niezbędne” są tak samo widoczne;
 * decyzję można zmienić linkiem „Ustawienia cookies” w stopce (element z atrybutem data-cookie-settings).
 */
export default function Consent({ slug, company, ids, policyHref }: { slug: string; company: string; ids: Ids; policyHref: string }) {
  const key = `cz:${slug}`;
  const hasStats = Boolean(ids.ga4 || ids.gtm);
  const hasAds = Boolean(ids.gads || ids.meta || ids.tiktok || ids.gtm);
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const [prev, setPrev] = useState<Choice | null>(null);
  const [stats, setStats] = useState(false);
  const [ads, setAds] = useState(false);

  useEffect(() => {
    let saved: Choice | null = null;
    try {
      const raw = JSON.parse(localStorage.getItem(key) ?? "null");
      if (raw && raw.v === 1) saved = { v: 1, stats: Boolean(raw.stats), ads: Boolean(raw.ads), at: Number(raw.at) || 0 };
    } catch {
      saved = null;
    }
    setPrev(saved);
    if (saved) {
      setStats(saved.stats);
      setAds(saved.ads);
      if (saved.stats || saved.ads) loadTrackers(ids, saved);
    } else {
      setOpen(true);
    }
    const onClick = (e: MouseEvent) => {
      const t = (e.target as Element | null)?.closest?.("[data-cookie-settings]");
      if (!t) return;
      e.preventDefault();
      setMore(true);
      setOpen(true);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const decide = useCallback(
    (s: boolean, a: boolean) => {
      const c: Choice = { v: 1, stats: hasStats && s, ads: hasAds && a, at: Date.now() };
      try {
        localStorage.setItem(key, JSON.stringify(c));
      } catch {
        /* bez pamięci przeglądarki baner wróci przy następnej wizycie */
      }
      setOpen(false);
      setMore(false);
      const w = window as W;
      const withdrew = prev && ((prev.stats && !c.stats) || (prev.ads && !c.ads));
      if (withdrew || (w.__czLoaded && (c.stats !== prev?.stats || c.ads !== prev?.ads))) {
        // Raz załadowanych kodów nie da się wyłączyć w locie: czyścimy pliki cookie i przeładowujemy stronę.
        if (withdrew) clearCookies();
        location.reload();
        return;
      }
      setPrev(c);
      if (c.stats || c.ads) loadTrackers(ids, c);
    },
    [hasAds, hasStats, ids, key, prev],
  );

  if (!open) return null;
  return (
    <div className="cz" role="dialog" aria-modal="false" aria-labelledby="cz-t">
      <div className="cz-in">
        <b id="cz-t">Pliki cookie</b>
        <p>
          {company} chce używać plików cookie do {hasStats && hasAds ? "statystyk odwiedzin i mierzenia skuteczności reklam" : hasStats ? "statystyk odwiedzin" : "mierzenia skuteczności reklam"}.
          Włączymy je tylko za Twoją zgodą. Pliki niezbędne do działania strony działają zawsze. Więcej w{" "}
          <a href={policyHref}>polityce prywatności</a>
          .
        </p>
        {more && (
          <div className="cz-opts">
            <label>
              <input type="checkbox" checked disabled /> <span>Niezbędne</span>
              <small>formularze, czat i zapamiętanie tej decyzji</small>
            </label>
            {hasStats && (
              <label>
                <input type="checkbox" checked={stats} onChange={(e) => setStats(e.target.checked)} /> <span>Statystyki</span>
                <small>{[ids.ga4 && "Google Analytics", ids.gtm && "Google Tag Manager"].filter(Boolean).join(", ")}: ile osób odwiedza stronę i skąd przychodzą</small>
              </label>
            )}
            {hasAds && (
              <label>
                <input type="checkbox" checked={ads} onChange={(e) => setAds(e.target.checked)} /> <span>Marketing</span>
                <small>
                  {[ids.gads && "Google Ads", ids.meta && "Meta (Facebook, Instagram)", ids.tiktok && "TikTok", ids.gtm && "Google Tag Manager"].filter(Boolean).join(", ")}: mierzenie
                  i dopasowanie reklam
                </small>
              </label>
            )}
          </div>
        )}
        <div className="cz-btns">
          <button type="button" className="cz-b cz-yes" onClick={() => decide(true, true)}>
            Akceptuję wszystkie
          </button>
          <button type="button" className="cz-b cz-no" onClick={() => decide(false, false)}>
            Tylko niezbędne
          </button>
          {more ? (
            <button type="button" className="cz-b cz-no" onClick={() => decide(stats, ads)}>
              Zapisz wybór
            </button>
          ) : (
            <button type="button" className="cz-link" onClick={() => setMore(true)}>
              Ustawienia
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
