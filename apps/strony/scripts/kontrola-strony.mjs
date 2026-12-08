// Samokontrola strony przed pokazaniem klientowi (obowiązkowa).
// Użycie: node scripts/kontrola-strony.mjs <adres strony głównej> [katalog na zrzuty]
// Sprawdza każdą podstronę z menu i stopki na 3 szerokościach (telefon 375, tablet 768, komputer 1366):
// - nic nie wystaje poza ekran (przewijanie w bok), brak błędów JS,
// - każdy link wewnętrzny prowadzi do istniejącej strony i kotwicy,
// - menu na telefonie się otwiera, formularze pokazują błąd przy pustych polach i potwierdzenie po wypełnieniu,
// - zrzuty całych stron do obejrzenia.
// Kod wyjścia 1 = są błędy, strony nie pokazujemy.
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // playwright z projektu albo globalny (NODE_PATH)
import { mkdirSync } from "node:fs";

const start = process.argv[2];
const shots = process.argv[3] ?? "/tmp/kontrola";
if (!start) {
  console.error("Podaj adres strony głównej");
  process.exit(2);
}
mkdirSync(shots, { recursive: true });
const WIDTHS = [
  ["telefon", 375, 812],
  ["tablet", 768, 1024],
  ["komputer", 1366, 900],
];
const errors = [];
const err = (m) => {
  errors.push(m);
  console.log("BŁĄD", m);
};

const browser = await chromium.launch();
const ctx = await browser.newContext();
// Zdjęcia z zewnątrz, gdy sieć ich nie przepuszcza: zastępczy obrazek, żeby układ był taki jak u klienta.
const PIX = Buffer.from(
  "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==",
  "base64",
);
if (process.env.ZDJECIA_ZASTEPCZE) await ctx.route(/images\.unsplash\.com/, (r) => r.fulfill({ body: PIX, contentType: "image/jpeg" }));

// 1. Zbierz podstrony z menu i stopki strony głównej.
const p0 = await ctx.newPage();
await p0.goto(start, { waitUntil: "domcontentloaded" });
const origin = new URL(start);
const pages = new Set([start.split("#")[0]]);
for (const href of await p0.$$eval("header a[href], footer a[href], .drawer a[href]", (as) => as.map((a) => a.href))) {
  const u = new URL(href);
  if (u.host === origin.host && u.protocol.startsWith("http")) pages.add(u.origin + u.pathname + u.search);
}
await p0.close();
console.log("Podstrony:", [...pages].join(", "));

const anchors = new Map();
for (const url of pages) {
  for (const [label, w, h] of WIDTHS) {
    const pg = await ctx.newPage({ viewport: { width: w, height: h } });
    await pg.setViewportSize({ width: w, height: h });
    pg.on("pageerror", (e) => err(`${url} [${label}] błąd JS: ${e.message}`));
    const res = await pg.goto(url, { waitUntil: "load" }).catch((e) => err(`${url} nie otwiera się: ${e.message}`));
    if (!res) continue;
    if (res.status() >= 400) err(`${url} status ${res.status()}`);
    // Witek 8.12: karty poradnika zawsze ze zdjęciem.
    const bezZdjec = await pg.$$eval(".post-top", (els) => els.filter((e) => !e.querySelector("img")).length).catch(() => 0);
    if (bezZdjec) err(`${url} [${label}] poradnik: ${bezZdjec} kart bez zdjęcia`);
    await pg.evaluate(() => document.querySelectorAll(".rv").forEach((e) => e.classList.add("in")));
    await pg.waitForTimeout(400);
    // Przewijanie w bok i elementy poza ekranem.
    const over = await pg.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const out = [];
      if (document.documentElement.scrollWidth > vw + 1) out.push(`strona szersza niż ekran (${document.documentElement.scrollWidth} > ${vw})`);
      for (const el of document.querySelectorAll("body *")) {
        const st = getComputedStyle(el);
        if (st.position === "fixed" || el.closest(".drawer,.modal,svg") || st.display === "none") continue;
        const r = el.getBoundingClientRect();
        if (r.width && (r.right > vw + 1 || r.left < -1) && !el.closest(".hero-bg") && !el.matches(".hero-bg")) {
          let anc = el.parentElement, clipped = false;
          while (anc) { if (["hidden", "clip", "auto", "scroll"].includes(getComputedStyle(anc).overflowX)) { const ar = anc.getBoundingClientRect(); if (ar.right <= vw + 1 && ar.left >= -1) { clipped = true; break; } } anc = anc.parentElement; }
          if (!clipped) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join(".")} wystaje (${Math.round(r.left)}-${Math.round(r.right)})`);
        }
        if (out.length > 5) break;
      }
      // Nakładające się teksty w polach formularzy i etykiety.
      for (const f of document.querySelectorAll(".in, .f")) {
        const lab = f.querySelector("label"), inp = f.querySelector("input,select,textarea");
        if (lab && inp && getComputedStyle(lab).display !== "none") {
          const a = lab.getBoundingClientRect(), b = inp.getBoundingClientRect();
          if (a.width && (a.top < b.top - 40 || a.bottom > b.bottom + 4)) out.push(`etykieta "${lab.textContent}" poza polem`);
        }
      }
      return out;
    });
    over.forEach((m) => err(`${url} [${label}] ${m}`));
    // Linki i kotwice.
    if (label === "komputer") {
      for (const href of await pg.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")))) {
        if (!href || /^(tel:|mailto:|https?:)/.test(href)) continue;
        const u = new URL(href, url);
        if (u.host !== origin.host) continue;
        const key = u.origin + u.pathname + u.search;
        if (!anchors.has(key)) {
          const p2 = await ctx.newPage();
          const r2 = await p2.goto(key, { waitUntil: "domcontentloaded" }).catch(() => null);
          anchors.set(key, r2 && r2.status() < 400 ? new Set(await p2.$$eval("[id]", (els) => els.map((e) => e.id))) : null);
          await p2.close();
        }
        const ids = anchors.get(key);
        if (!ids) err(`${url}: link ${href} prowadzi do nieistniejącej strony`);
        else if (u.hash && u.hash !== "#" && !ids.has(u.hash.slice(1))) err(`${url}: link ${href} - brak kotwicy ${u.hash}`);
        if (href === "#") err(`${url}: pusty link #`);
      }
    }
    // Menu na telefonie.
    if (label === "telefon") {
      const burger = await pg.$(".burger");
      if (burger && (await burger.isVisible())) {
        await burger.click();
        await pg.waitForTimeout(500);
        const open = await pg.evaluate(() => { const n = document.querySelector(".drawer nav"); return !!n && n.getBoundingClientRect().left < innerWidth - 50; });
        if (!open) err(`${url}: menu na telefonie się nie otwiera`);
        await pg.screenshot({ path: `${shots}/${new URL(url).pathname.split("/").pop()}-menu.png` });
        await pg.click(".drawer .x");
        await pg.waitForTimeout(400);
      } else err(`${url}: brak przycisku menu na telefonie`);
    }
    // Formularze: pusty = błąd, wypełniony = potwierdzenie.
    if (label === "komputer") {
      for (const id of await pg.$$eval("form[id]", (fs) => fs.map((f) => f.id))) {
        if (id === "mform") continue;
        const f = `#${id}`;
        const visible = await pg.$eval(f, (el) => !!el.offsetParent);
        if (!visible) continue;
        const ok = await pg.evaluate(async (sel) => {
          const form = document.querySelector(sel);
          const wait = (ms) => new Promise((r) => setTimeout(r, ms));
          for (let i = 0; i < 5; i++) {
            const pane = form.querySelector(".pane.on");
            if (!pane) return "brak kroku";
            if (pane.querySelector(".done")) return "ok";
            const req = [...pane.querySelectorAll("input[required]")];
            const btn = pane.querySelector("[data-next]") || pane.querySelector("button:not([type=button])");
            if (req.length && i === 0) {
              btn.click(); await wait(50);
              if (!pane.querySelector(".err") && form.querySelector(".pane.on") !== pane) return "puste pola przeszły bez błędu";
            }
            req.forEach((x) => { x.value = x.type === "tel" ? "500100200" : "Test 12"; x.dispatchEvent(new Event("input", { bubbles: true })); });
            if (btn.matches("[data-next]")) btn.click(); else form.requestSubmit();
            await wait(700);
          }
          return form.querySelector(".pane.on .done") ? "ok" : "brak potwierdzenia";
        }, f);
        if (ok !== "ok") err(`${url}: formularz ${id} - ${ok}`);
      }
      await pg.goto(url, { waitUntil: "load" });
      await pg.evaluate(() => document.querySelectorAll(".rv").forEach((e) => e.classList.add("in")));
      await pg.waitForTimeout(300);
    }
    const name = new URL(url).pathname.split("/").pop().replace(".html", "") + (new URL(url).search ? "-q" : "");
    await pg.screenshot({ path: `${shots}/${name}-${label}.png`, fullPage: true });
    await pg.close();
  }
}
await browser.close();
console.log(errors.length ? `\n${errors.length} błędów - NIE pokazuj strony` : "\nOK - wszystkie kontrole przeszły");
process.exit(errors.length ? 1 : 0);
