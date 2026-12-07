import { headingSkips } from "./parse";
import type { Finding, Report, SiteVerdict } from "./types";

/**
 * Wnioski z analizy prostym językiem. Liczby tylko z pomiarów (Google PageSpeed) i z tego, co policzyliśmy na stronie,
 * nic szacowanego. Kolejność: najpierw to, co najbardziej kosztuje firmę klientów.
 */

const opinie = (n: number) => (n === 1 ? "opinia" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "opinie" : "opinii");
const sec = (ms: number) => (ms / 1000).toLocaleString("pl-PL", { maximumFractionDigits: 1 });

const clipText = (t: string, n = 50) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

function pathOf(url: string): string {
  try {
    const u = new URL(url);
    return decodeURIComponent(u.pathname + u.search) || "/";
  } catch {
    return url;
  }
}

/** Czy znacznik canonical strony głównej wskazuje gdzie indziej (inna domena albo inna podstrona). */
export function canonicalProblem(canonical: string, finalUrl: string): "inna-domena" | "inna-podstrona" | null {
  if (!canonical) return null;
  try {
    const c = new URL(canonical);
    const f = new URL(finalUrl);
    const host = (u: URL) => u.hostname.toLowerCase().replace(/^www\./, "");
    if (host(c) !== host(f)) return "inna-domena";
    const path = (u: URL) => u.pathname.replace(/\/(index\.(php|html?))?$/, "") || "/";
    return path(c) !== path(f) ? "inna-podstrona" : null;
  } catch {
    return null;
  }
}

/**
 * Czy strona jest porządna, do odświeżenia, czy stara. Punkty za ślady wieku i braki, które widać od razu:
 * brak dopasowania do telefonu (3), brak https (2), rok w stopce sprzed 4+ lat (2) albo 2-3 lat (1), stare technologie
 * (po 1, najwyżej 3), jQuery 1.x (1), bardzo wolny telefon <30 (2) albo wolny <50 (1), dużo niedziałających linków (1).
 * 0-1 pkt porządna, 2-3 do odświeżenia, 4+ stara. Działa też dla starszych raportów (bez śladów wieku liczy resztę).
 */
export function siteVerdict(r: Omit<Report, "findings">): SiteVerdict | null {
  const p = r.page;
  if (!p) return null;
  const year = new Date(r.checkedAt).getFullYear();
  const reasons: string[] = [];
  let points = 0;
  const add = (n: number, why: string) => {
    points += n;
    reasons.push(why);
  };
  if (!p.viewport) add(3, "nie dopasowuje się do telefonu");
  if (!p.https) add(2, "brak https");
  const cy = p.age?.copyrightYear;
  if (cy != null && year - cy >= 4) add(2, `rok w stopce: ${cy}`);
  else if (cy != null && year - cy >= 2) add(1, `rok w stopce: ${cy}`);
  const old = p.age?.oldTech ?? [];
  if (old.length) add(Math.min(3, old.length), `stare technologie: ${old.join(", ")}`);
  if (p.age?.jquery && /^1\./.test(p.age.jquery)) add(1, `stara biblioteka jQuery ${p.age.jquery}`);
  const perf = r.speed.mobile?.performance;
  if (perf != null && perf < 30) add(2, `bardzo wolna na telefonie (${perf}/100)`);
  else if (perf != null && perf < 50) add(1, `wolna na telefonie (${perf}/100)`);
  if (p.age?.template) add(2, `gotowy szablon z programu do ofert (${p.age.template}), taki sam jak u wielu biur`);
  if (p.age?.shopLeftovers) add(2, "zostawione elementy sklepu (koszyk, zamówienie)");
  if (p.words < 200) add(1, `mało treści (${p.words} słów)`);
  if ((p.photos?.length ?? 0) < 3) add(1, "prawie bez zdjęć");
  if ((r.links?.broken.length ?? 0) >= 3) add(1, `niedziałające linki (${r.links!.broken.length})`);
  return { level: points >= 4 ? "stara" : points >= 2 ? "do-odswiezenia" : "porzadna", points, reasons };
}

export const VERDICT_LABEL: Record<SiteVerdict["level"], string> = { porzadna: "bez błędów technicznych (wygląd do oceny)", "do-odswiezenia": "do odświeżenia", stara: "stara" };

export function buildFindings(r: Omit<Report, "findings">): Finding[] {
  const f: Finding[] = [];
  const p = r.page;
  const m = r.speed.mobile;
  const d = r.speed.desktop;

  // Szybkość
  if (m?.performance != null) {
    const lcp = m.lcpMs != null ? ` Najważniejsza treść pojawia się po ${sec(m.lcpMs)} s.` : "";
    if (m.performance >= 90)
      f.push({ area: "szybkosc", level: "ok", title: "Strona szybko ładuje się na telefonie", text: `Google ocenia szybkość na telefonie na ${m.performance}/100.${lcp}` });
    else if (m.performance >= 50)
      f.push({
        area: "szybkosc",
        level: "uwaga",
        title: "Strona ładuje się na telefonie za wolno",
        text: `Wynik Google: ${m.performance}/100.${lcp} Część osób zamknie stronę, zanim zobaczy ofertę.`,
      });
    else
      f.push({
        area: "szybkosc",
        level: "zle",
        title: "Strona ładuje się na telefonie bardzo wolno",
        text: `Wynik Google: ${m.performance}/100.${lcp} Większość klientów wchodzi z telefonu, więc to realna strata zapytań.`,
      });
  } else {
    f.push({
      area: "szybkosc",
      level: "uwaga",
      title: "Nie udało się zmierzyć szybkości",
      text: r.speed.error ?? "Google nie zwrócił wyniku pomiaru. Spróbujemy ponownie przy nowej stronie.",
    });
  }
  if (d?.performance != null && d.performance < 50) {
    f.push({ area: "szybkosc", level: "uwaga", title: "Na komputerze też jest wolno", text: `Wynik Google na komputerze: ${d.performance}/100.` });
  }

  if (!p) return f;

  // Wygląd i wiek strony (to, co klient widzi od razu)
  if (r.design) {
    const d = { ...r.design, reasons: r.design.reasons.map((x) => x.replace(/[.\s]+$/, "")) };
    if (p.age?.template || p.age?.shopLeftovers) d.score = Math.min(d.score, 2) as typeof d.score;
    const word = ["", "fatalny", "przestarzały", "przeciętny", "dobry", "bardzo dobry"][d.score];
    f.push({
      area: "tresc",
      level: d.score <= 2 ? "zle" : d.score === 3 ? "uwaga" : "ok",
      title: `Wygląd strony: ${d.score}/5 (${word})`,
      text: `${d.reasons.join(". ")}${d.reasons.length ? ". " : ""}${d.score <= 3 ? "Klient ocenia firmę po stronie w kilka sekund." : ""}`.trim(),
    });
  }
  if (p.age?.template)
    f.push({
      area: "tresc",
      level: "zle",
      title: `Strona to gotowy szablon z programu ${p.age.template}`,
      text: "Taki sam układ ma wiele innych biur. Klient nie odróżni Twojej firmy od konkurencji, a szablonu nie da się dobrze dopasować do marki.",
    });
  if (p.age?.shopLeftovers)
    f.push({
      area: "tresc",
      level: "zle",
      title: "Na stronie zostały elementy sklepu",
      text: "W menu albo na stronie widać koszyk lub zamówienie, choć nic nie sprzedajesz online. Wygląda to na niedokończoną stronę.",
    });

  // Telefon
  if (!p.viewport)
    f.push({
      area: "telefon",
      level: "zle",
      title: "Strona nie jest dopasowana do telefonu",
      text: "Brakuje ustawienia, które dopasowuje stronę do ekranu. Na telefonie trzeba ją powiększać palcami.",
    });
  const telLinks = p.phones.length > 0;
  if (!telLinks)
    f.push({
      area: "telefon",
      level: "zle",
      title: "Na stronie głównej nie widać numeru telefonu",
      text: "Klient, który chce zadzwonić od razu, musi szukać numeru na podstronach.",
    });
  else
    f.push({
      area: "telefon",
      level: "ok",
      title: "Numer telefonu jest na stronie",
      text: `Znaleźliśmy: ${p.phones.slice(0, 2).join(", ")}. Na nowej stronie będzie przyklejony przycisk "Zadzwoń" na telefonie.`,
    });
  if (!p.whatsapp.length)
    f.push({
      area: "telefon",
      level: "uwaga",
      title: "Brak przycisku WhatsApp",
      text: "Wiele osób woli napisać niż dzwonić. Przycisk WhatsApp zwykle dokłada zapytania od takich osób.",
    });
  else f.push({ area: "telefon", level: "ok", title: "Jest kontakt przez WhatsApp", text: "Dobrze, ten przycisk zostanie i będzie zawsze pod ręką na telefonie." });

  // Kontakt
  if (p.forms === 0)
    f.push({
      area: "kontakt",
      level: "zle",
      title: "Na stronie głównej nie ma formularza",
      text: "Osoba, która nie chce dzwonić, nie ma jak zostawić numeru. Na nowej stronie formularz jest od razu w pierwszym widoku.",
    });
  else
    f.push({
      area: "kontakt",
      level: "ok",
      title: "Jest formularz kontaktowy",
      text: "Na nowej stronie przeniesiemy go wyżej, do pierwszego widoku, i dodamy panel, w którym widać wszystkie zgłoszenia.",
    });
  if (!p.emails.length) f.push({ area: "kontakt", level: "uwaga", title: "Nie widać adresu e-mail", text: "Część klientów (zwłaszcza firmy) woli napisać maila." });

  // Google
  if (!p.https)
    f.push({ area: "google", level: "zle", title: "Brak bezpiecznego połączenia (https)", text: "Przeglądarka pokazuje ostrzeżenie, a Google gorzej ocenia takie strony." });
  if (!p.title) f.push({ area: "google", level: "zle", title: "Strona nie ma tytułu dla Google", text: "To pierwsza linijka, którą ludzie widzą w wynikach wyszukiwania." });
  else if (p.title.length < 15 || p.title.length > 65)
    f.push({
      area: "google",
      level: "uwaga",
      title: p.title.length < 15 ? "Tytuł strony jest za krótki" : "Tytuł strony jest za długi",
      text: `Obecnie: "${p.title}". Dobry tytuł ma nazwę usługi, miasto i nazwę firmy.`,
    });
  else f.push({ area: "google", level: "ok", title: "Strona ma tytuł dla Google", text: `"${p.title}"` });
  if (!p.description)
    f.push({ area: "google", level: "zle", title: "Brak opisu strony dla Google", text: "Google wstawia wtedy przypadkowy fragment tekstu, który rzadko zachęca do kliknięcia." });
  if (p.h1.length === 0) f.push({ area: "google", level: "uwaga", title: "Brak głównego nagłówka", text: "Google i AI nie wiedzą od razu, o czym jest strona." });
  else if (p.h1.length > 1)
    f.push({
      area: "google",
      level: "uwaga",
      title: "Kilka głównych nagłówków naraz",
      text: `Na stronie jest ${p.h1.length} nagłówków H1. Powinien być jeden, z usługą i miastem.`,
    });
  if (p.images > 0 && p.imagesNoAlt > 0)
    f.push({ area: "google", level: "uwaga", title: "Zdjęcia bez opisów", text: `${p.imagesNoAlt} z ${p.images} zdjęć nie ma opisu (alt). Google nie wie, co na nich jest.` });
  // Google i Mapy ze skraperów (tylko gdy jest klucz LiteScrape albo Serper)
  const gi = r.google?.index;
  if (gi && !gi.indexed)
    f.push({
      area: "google",
      level: "zle",
      title: "Google nie pokazuje Twojej strony",
      text: `Sprawdziliśmy w Google zapytanie site:${r.domain} i nie ma ani jednej podstrony. Klient, który szuka Twojej firmy w wyszukiwarce, nie trafi na stronę.`,
    });
  else if (gi)
    f.push({
      area: "google",
      level: "ok",
      title: "Google zna Twoją stronę",
      text:
        gi.pages >= 10
          ? `Google pokazuje co najmniej 10 podstron (sprawdziliśmy site:${r.domain}).`
          : `Google pokazuje ${gi.pages} ${gi.pages === 1 ? "podstronę" : gi.pages < 5 ? "podstrony" : "podstron"} (sprawdziliśmy site:${r.domain}).`,
    });
  const gm = r.google?.maps;
  if (gm?.found) {
    const stars = gm.rating != null ? `${gm.rating.toLocaleString("pl-PL", { maximumFractionDigits: 1 })}/5` : "bez oceny";
    const n = gm.reviews;
    const reviews = n != null ? `, ${n} ${opinie(n)}` : "";
    const good = gm.rating != null && gm.rating >= 4.5 && (n ?? 0) >= 10;
    f.push({
      area: "google",
      level: good ? "ok" : "uwaga",
      title: good ? "Dobra wizytówka w Mapach Google" : gm.rating != null && gm.rating < 4 ? "Niska ocena w Mapach Google" : "Mało opinii w Mapach Google",
      text: `${gm.name ? `„${gm.name}”: ` : ""}${stars}${reviews}. ${good ? "Na nowej stronie pokażemy ocenę z linkiem do opinii w Google, bo to mocny argument dla nowych klientów." : "Więcej opinii od zadowolonych klientów podnosi pozycję w Mapach. Na nowej stronie dodamy prośbę o opinię z linkiem."}`,
    });
  } else if (gm) {
    f.push({
      area: "google",
      level: "uwaga",
      title: "Nie znaleźliśmy wizytówki w Mapach Google",
      text: "Szukaliśmy wizytówki z numerem telefonu albo adresem tej strony. Jeśli masz wizytówkę, wpisz w niej adres strony i ten sam numer: Google łączy wtedy stronę z firmą w wynikach lokalnych.",
    });
  }
  if (p.noindex)
    f.push({
      area: "google",
      level: "zle",
      title: "Strona ma zakaz pokazywania w Google",
      text: "W kodzie strony głównej jest polecenie noindex. Google nie pokaże jej w wynikach, nawet gdy ktoś wpisze nazwę firmy.",
    });
  if (p.description && (p.description.length < 70 || p.description.length > 160))
    f.push({
      area: "google",
      level: "uwaga",
      title: p.description.length < 70 ? "Opis dla Google jest za krótki" : "Opis dla Google jest za długi",
      text: `Ma ${p.description.length} znaków. Najlepiej 120-155: Google pokaże go w całości, a klient od razu zobaczy, co oferujesz.`,
    });
  const canon = canonicalProblem(p.canonical, p.finalUrl);
  if (canon === "inna-domena")
    f.push({
      area: "google",
      level: "zle",
      title: "Strona wskazuje Google inną domenę",
      text: `Znacznik canonical prowadzi do ${p.canonical}. Google uzna tamten adres za główny i może nie pokazywać tej strony.`,
    });
  else if (canon === "inna-podstrona")
    f.push({
      area: "google",
      level: "uwaga",
      title: "Strona główna wskazuje inny adres jako główny",
      text: `Znacznik canonical prowadzi do ${p.canonical}, a nie do strony głównej. To często błąd w ustawieniach wtyczki SEO.`,
    });
  if (!p.lang)
    f.push({ area: "google", level: "uwaga", title: "Brak oznaczenia języka strony", text: "Kod strony nie mówi, w jakim jest języku. Google i czytniki ekranu muszą zgadywać." });
  if (r.httpsRedirect === false)
    f.push({
      area: "google",
      level: "uwaga",
      title: "Adres bez https nie przenosi na bezpieczną wersję",
      text: `Kto wpisze http://${new URL(p.finalUrl).host}, zostanie na niezabezpieczonej wersji z ostrzeżeniem przeglądarki. Google widzi wtedy dwie kopie strony.`,
    });

  // Struktura strony: nagłówki, linki, podstrony
  const outline = p.outline;
  if (outline) {
    const skips = headingSkips(outline);
    const h2 = outline.filter((h) => h.level === 2).length;
    if (skips.length) {
      const s0 = skips[0];
      f.push({
        area: "tresc",
        level: "uwaga",
        title: "Nagłówki nie idą po kolei",
        text: `Po nagłówku H${s0.from.level} („${clipText(s0.from.text)}”) jest od razu H${s0.to.level} („${clipText(s0.to.text)}”)${skips.length > 1 ? `, i tak jeszcze ${skips.length - 1} ${skips.length - 1 === 1 ? "raz" : "razy"}` : ""}. Google czyta nagłówki jak spis treści, więc powinny iść po kolei: H1, potem H2, potem H3.`,
      });
    }
    if (h2 === 0 && p.words >= 150)
      f.push({
        area: "tresc",
        level: "uwaga",
        title: "Brak śródtytułów (H2)",
        text: "Tekst nie jest podzielony śródtytułami. Klient trudniej znajduje to, czego szuka, a Google gorzej rozumie, o czym są części strony.",
      });
    if (p.h1.length === 1 && !skips.length && h2 > 0)
      f.push({
        area: "tresc",
        level: "ok",
        title: "Nagłówki są dobrze ułożone",
        text: `Jeden nagłówek H1 („${clipText(p.h1[0])}”), pod nim ${h2} ${h2 === 1 ? "śródtytuł" : h2 < 5 ? "śródtytuły" : "śródtytułów"} H2.`,
      });
  }
  if ((p.emptyHeadings ?? 0) > 0)
    f.push({
      area: "tresc",
      level: "uwaga",
      title: "Puste nagłówki",
      text: `${p.emptyHeadings} ${p.emptyHeadings === 1 ? "nagłówek nie ma" : "nagłówki nie mają"} żadnego tekstu. Zwykle to pozostałość po szablonie, która myli Google.`,
    });
  const lc = r.links;
  if (lc && lc.broken.length) {
    const list = lc.broken
      .slice(0, 3)
      .map((b) => `${pathOf(b.url)} (błąd ${b.status})`)
      .join(", ");
    f.push({
      area: "tresc",
      level: lc.broken.length >= 3 ? "zle" : "uwaga",
      title: "Niedziałające linki na stronie",
      text: `${lc.broken.length} z ${lc.checked} sprawdzonych linków prowadzi do błędu: ${list}${lc.broken.length > 3 ? " i inne" : ""}. Klient klika i trafia na pustą stronę.`,
    });
  } else if (lc && lc.checked >= 3)
    f.push({ area: "tresc", level: "ok", title: "Linki na stronie działają", text: `Sprawdziliśmy ${lc.checked} linków do podstron, wszystkie się otwierają.` });
  if (r.subpages.length) {
    const titles = [p.title, ...r.subpages.map((s) => s.title)].filter(Boolean).map((t) => t.toLowerCase());
    const dupTitles = titles.length - new Set(titles).size;
    if (dupTitles > 0)
      f.push({
        area: "google",
        level: "uwaga",
        title: "Podstrony mają ten sam tytuł",
        text: "Kilka podstron ma w Google identyczny tytuł. Klient w wynikach wyszukiwania nie odróżni oferty od kontaktu.",
      });
    const noH1 = r.subpages.filter((s) => s.h1 && s.h1.length === 0);
    if (noH1.length)
      f.push({
        area: "tresc",
        level: "uwaga",
        title: "Podstrony bez głównego nagłówka",
        text: `Bez nagłówka H1: ${noH1
          .slice(0, 3)
          .map((s) => pathOf(s.url))
          .join(", ")}. Każda podstrona powinna mieć jeden, opisujący jej treść.`,
      });
    const noDesc = r.subpages.filter((s) => s.description !== undefined && !s.description);
    if (noDesc.length && p.description)
      f.push({
        area: "google",
        level: "uwaga",
        title: "Podstrony bez opisu dla Google",
        text: `Bez opisu: ${noDesc
          .slice(0, 3)
          .map((s) => pathOf(s.url))
          .join(", ")}. Google wstawi tam przypadkowy fragment tekstu.`,
      });
  }
  if (p.ogTitle !== undefined && !p.ogImage)
    f.push({
      area: "tresc",
      level: "uwaga",
      title: "Brak obrazka do udostępniania",
      text: "Gdy ktoś wyśle link do strony na Messengerze, WhatsAppie albo Facebooku, nie pojawi się żadne zdjęcie, tylko sam adres.",
    });
  if (p.favicon === false)
    f.push({ area: "tresc", level: "uwaga", title: "Brak ikony strony", text: "W karcie przeglądarki i w zakładkach zamiast logo firmy widać pustą, szarą ikonę." });

  if (!r.ai.sitemap)
    f.push({ area: "google", level: "uwaga", title: "Brak mapy strony dla Google", text: "Mapa strony (sitemap) pomaga Google szybciej znaleźć wszystkie podstrony." });
  if (p.words < 250)
    f.push({
      area: "tresc",
      level: "uwaga",
      title: "Mało tekstu na stronie głównej",
      text: `Policzyliśmy około ${p.words} słów. Za mało, żeby Google i AI dobrze zrozumiały ofertę.`,
    });

  // AI
  if (r.ai.blockedBots.length)
    f.push({
      area: "ai",
      level: "zle",
      title: "Strona blokuje roboty AI",
      text: `Plik robots.txt zamyka stronę dla: ${r.ai.blockedBots.join(", ")}. Asystenci AI nie przeczytają oferty, więc nie polecą firmy.`,
    });
  const business = p.jsonLd.some((t) => /LocalBusiness|Organization|RealEstateAgent|Store|ProfessionalService|Corporation|Dentist|Restaurant|Hotel|Attorney|Accountant/i.test(t));
  if (!business)
    f.push({
      area: "ai",
      level: "uwaga",
      title: "Brak danych o firmie dla Google i AI",
      text: "Strona nie ma danych strukturalnych (schema.org) z nazwą, adresem i telefonem. Nowa strona będzie je miała.",
    });
  else f.push({ area: "ai", level: "ok", title: "Są dane o firmie dla Google i AI", text: `Znaleźliśmy: ${p.jsonLd.slice(0, 3).join(", ")}.` });
  if (!r.ai.llmsTxt)
    f.push({ area: "ai", level: "uwaga", title: "Brak opisu firmy dla asystentów AI", text: "Nowy, prosty plik llms.txt z opisem firmy i usług. Nowa strona będzie go miała." });

  // Wiek strony
  const v = siteVerdict(r);
  if (v?.level === "stara")
    f.push({
      area: "tresc",
      level: "zle",
      title: "Strona wygląda na przestarzałą",
      text: `Widać to po: ${v.reasons.join("; ")}. Klienci oceniają firmę po stronie w kilka sekund, a stara strona obniża zaufanie.`,
    });
  else if (v?.level === "do-odswiezenia")
    f.push({ area: "tresc", level: "uwaga", title: "Strona wymaga odświeżenia", text: `Widać to po: ${v.reasons.join("; ")}.` });
  else if (v) f.push({ area: "tresc", level: "ok", title: "Strona nie wygląda na starą", text: "Nie znaleźliśmy śladów przestarzałej technologii ani starego roku w stopce." });

  const order = { zle: 0, uwaga: 1, ok: 2 } as const;
  return f.sort((a, b) => order[a.level] - order[b.level]);
}

/**
 * Co znaczą najczęstsze przyczyny wolnego ładowania z Google PageSpeed, prostym językiem (klucze to identyfikatory
 * audytów Lighthouse: starsze "okazje" i nowsze "insights"). Gdy przyczyny nie ma na liście, pokazujemy sam tytuł z Google.
 */
const TIPS: [RegExp, string, string][] = [
  [/^render-blocking/, "Pliki blokujące wyświetlanie strony", "Przeglądarka musi najpierw pobrać te pliki, zanim cokolwiek pokaże. Klient w tym czasie patrzy na pusty ekran."],
  [/^unused-javascript$/, "Niepotrzebny kod JavaScript", "Strona pobiera kod, którego wcale nie używa. Telefon traci na to czas i internet."],
  [/^unused-css-rules$/, "Niepotrzebne style CSS", "Strona pobiera style, których nie używa, i dopiero po nich pokazuje treść."],
  [
    /^(modern-image-formats|uses-optimized-images|uses-responsive-images|image-delivery-insight)$/,
    "Za ciężkie zdjęcia",
    "Zdjęcia są cięższe, niż trzeba. Po zmniejszeniu i zapisaniu w nowym formacie ładują się kilka razy szybciej.",
  ],
  [/^offscreen-images$/, "Zdjęcia ładowane za wcześnie", "Zdjęcia, których jeszcze nie widać, ładują się od razu i spowalniają resztę strony."],
  [
    /^(server-response-time|document-latency-insight)$/,
    "Serwer odpowiada za wolno",
    "Serwer długo myśli, zanim w ogóle wyśle stronę. Zwykle to słaby hosting albo brak pamięci podręcznej.",
  ],
  [/^redirects$/, "Przekierowania przed otwarciem strony", "Zanim strona się otworzy, przeglądarka jest odsyłana pod inny adres, czasem kilka razy."],
  [/^(uses-text-compression|unminified-css|unminified-javascript)$/, "Nieskompresowane pliki", "Pliki strony nie są skompresowane, więc są większe, niż muszą."],
  [
    /^(uses-long-cache-ttl|cache-insight)$/,
    "Przeglądarka nie zapamiętuje plików",
    "Przy każdej wizycie strona pobiera wszystkie pliki od nowa, zamiast wziąć je z pamięci telefonu.",
  ],
  [/^total-byte-weight$/, "Strona waży za dużo", "Na telefonie przy słabszym zasięgu taka strona ładuje się bardzo długo."],
  [/^(third-party-summary|third-parties-insight)$/, "Skrypty z innych serwisów", "Czaty, liczniki, reklamy i mapy z innych serwisów spowalniają stronę."],
  [/^(bootup-time|mainthread-work-breakdown|long-tasks)$/, "Skrypty długo zajmują telefon", "Przez to strona z opóźnieniem reaguje na dotyk."],
  [
    /^(prioritize-lcp-image|lcp-lazy-loaded|lcp-discovery-insight|lcp-breakdown-insight|largest-contentful-paint-element)$/,
    "Główny element ładuje się za późno",
    "Najważniejsza część strony (zwykle duże zdjęcie u góry) pojawia się za późno.",
  ],
  [/^legacy-javascript/, "Przestarzały kod JavaScript", "Strona wysyła dodatkowy kod dla bardzo starych przeglądarek, którego nowe telefony nie potrzebują."],
  [/^dom-size/, "Zbyt rozbudowany kod strony", "Przeglądarka długo układa tak dużą stronę."],
  [/^font-display/, "Czcionki opóźniają tekst", "Tekst czeka, aż pobiorą się czcionki, więc przez chwilę go nie widać."],
  [/^efficient-animated-content$/, "Ciężkie animacje GIF", "Animacje GIF są wielokrotnie cięższe niż krótkie wideo."],
  [/^(layout-shifts|cls-culprits-insight)$/, "Elementy przesuwają się przy ładowaniu", "Treść skacze, przez co łatwo kliknąć coś przez pomyłkę."],
  [/^duplicated-javascript/, "Powielony kod JavaScript", "Ten sam kod jest pobierany kilka razy."],
  [/^(network-dependency-tree-insight|critical-request-chains)$/, "Pliki ładowane po kolei", "Pliki ładują się jeden po drugim, zamiast równocześnie."],
  [/^(modern-http-insight|uses-http2)$/, "Starszy sposób przesyłania plików", "Serwer przesyła pliki w starszy sposób, który przy wielu plikach jest wolniejszy."],
  [/^forced-reflow-insight$/, "Wielokrotne przeliczanie układu", "Skrypty każą przeglądarce wiele razy przeliczać układ strony."],
];

/** Nasz tytuł i wyjaśnienie przyczyny; gdy jej nie znamy, zostaje tytuł z Google i puste wyjaśnienie. */
export function tipInfo(id: string, googleTitle: string): { title: string; text: string } {
  const t = TIPS.find(([re]) => re.test(id));
  return t ? { title: t[1], text: t[2] } : { title: googleTitle, text: "" };
}
