// Zrzuty ekranu na stronę główną (public/landing/*.webp): panel demo do zakładek, strony przykładowe
// i nasze realizacje. Używa zainstalowanego Google Chrome w trybie bez okna i samego Node (bez pakietów).
// Uruchom przy działającym `npm run dev`:  node scripts/zrzuty.mjs [adres, domyślnie http://localhost:3200] [tylko: panel|strona|realizacja]
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = (process.argv[2] ?? "http://localhost:3200").replace(/\/+$/, "");
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = join(import.meta.dirname, "..", "public", "landing");
const PORT = 9333;
const W = 1280;
const H = 800;

/** Co chowamy na zrzutach: pasek podglądu, zakładkę zamówienia, plakietkę demo, stan klucza AI i wskaźnik Next.js. */
const HIDE = `.demo-bar,.od-tab,.od,.pn-badge,.status-line,.cb-note,nextjs-portal{display:none!important}`;

/** Na stronach klientów chowamy tylko pasek podglądu i zakładkę zamówienia. */
const HIDE_SITE = `.demo-bar,.od-tab,.od,nextjs-portal{display:none!important}`;

const SHOTS = [
  { name: "panel-pulpit", path: "/s/demo/panel", hide: HIDE },
  { name: "panel-leady", path: "/s/demo/panel/leady", hide: HIDE },
  { name: "panel-asystent", path: "/s/demo/panel/asystent", hide: HIDE, ask: "Jakie usługi mamy opisane na stronie?" },
  { name: "panel-frazy", path: "/s/demo/panel/frazy", hide: HIDE },
  { name: "strona-demo", path: "/s/demo", hide: HIDE_SITE },
  { name: "strona-zielony-dom", path: "/s/zielony-dom", hide: HIDE_SITE },
  { name: "strona-atelier-mieszkan", path: "/s/atelier-mieszkan", hide: HIDE_SITE },
  { name: "realizacja-aistats", url: "https://aistats.pl/", wait: 3500, consent: "Tylko niezbędne" },
  { name: "realizacja-witekwtajlandii", url: "https://www.witekwtajlandii.pl/", wait: 3500, consent: "Tylko niezbędne" },
  { name: "realizacja-magnolia", url: "https://magnoliakohsamui.com/", wait: 3500 },
];
const ONLY = process.argv[3];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  mkdirSync(OUT, { recursive: true });
  const profile = mkdtempSync(join(tmpdir(), "zrzuty-"));
  const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
  try {
    let pages;
    for (let i = 0; i < 50 && !pages; i++) {
      await sleep(200);
      pages = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json()).catch(() => null);
    }
    const page = pages?.find((p) => p.type === "page");
    if (!page) throw new Error("Chrome nie wystartował");
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
    let id = 0;
    const waiting = new Map();
    const events = [];
    ws.onmessage = (m) => {
      const msg = JSON.parse(m.data);
      if (msg.id && waiting.has(msg.id)) {
        waiting.get(msg.id)(msg);
        waiting.delete(msg.id);
      } else if (msg.method) events.push(msg.method);
    };
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const n = ++id;
        waiting.set(n, (msg) => (msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
        ws.send(JSON.stringify({ id: n, method, params }));
      });
    const js = (expression) => send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }).then((r) => r.result?.value);

    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 2, mobile: false });
    for (const s of SHOTS) {
      if (ONLY && !s.name.startsWith(ONLY)) continue;
      events.length = 0;
      await send("Page.navigate", { url: s.url ?? BASE + s.path });
      for (let i = 0; i < 150 && !events.includes("Page.loadEventFired"); i++) await sleep(100);
      await sleep(s.wait ?? 800);
      // Baner cookies: wybieramy tylko niezbędne pliki (zgoda zostaje w tymczasowym profilu, który kasujemy).
      if (s.consent) {
        await js(`(() => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === ${JSON.stringify(s.consent)}); b?.click(); return Boolean(b); })()`);
        await sleep(900);
      }
      if (s.hide) await js(`(() => { const st = document.createElement("style"); st.textContent = ${JSON.stringify(s.hide)}; document.head.append(st); })()`);
      if (s.ask) {
        await js(`(() => { const b = [...document.querySelectorAll(".cb-sugg button")].find((x) => x.textContent.trim() === ${JSON.stringify(s.ask)}); b?.click(); return Boolean(b); })()`);
        for (let i = 0; i < 60; i++) {
          await sleep(250);
          if (await js(`!document.querySelector(".cb-typing") && document.querySelectorAll(".cb-log .msg").length > 2`)) break;
        }
        await sleep(400);
      }
      // Dwie wielkości: pełna (2560 px, duże okno) i mała (1280 px, karty i telefony), wybiera przeglądarka (srcset).
      for (const [suffix, scale] of [["", 1], ["-1280", 0.5]]) {
        const shot = await send("Page.captureScreenshot", { format: "webp", quality: 80, clip: { x: 0, y: 0, width: W, height: H, scale } });
        writeFileSync(join(OUT, `${s.name}${suffix}.webp`), Buffer.from(shot.data, "base64"));
      }
      console.log(`zapisano public/landing/${s.name}.webp (i -1280)`);
    }
    ws.close();
  } finally {
    chrome.kill();
    await sleep(300);
    rmSync(profile, { recursive: true, force: true });
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
