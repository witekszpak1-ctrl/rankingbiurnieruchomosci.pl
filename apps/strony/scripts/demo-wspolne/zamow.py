#!/usr/bin/env python3
"""Zakładka "Zamów tę stronę" na KAŻDYM demie dla firm (public/demo/**/*.html). Stały element (Witek 9.12.2026).

Ta sama zakładka co na stronach z generatora (components/order/OrderPanel.tsx): boczny przycisk, wysuwany panel
z logo flyilo i linkiem do przykładów (/#przyklady), pakietami i cenami (z lib/landing.ts) i formularzem: Kupuję stronę / Mam pytanie / Chcę poprawki / Nie jestem
zainteresowany. Formularz idzie do /api/demo-zamowienie (publiczny, bez logowania), powrót z ?zamowienie=ok#zamow.

Przyklejona do dołu ekranu cienka belka flyilo (Witek 9.12): logo, "Twoja nowa strona jest już gotowa!", ceny Kup jednorazowo / Kup na raty
(otwierają panel z wybranym wariantem), Chcę tę stronę, Zobacz portfolio (/#przyklady). Na telefonie belka ukryta (zakrywałaby przyklejone przyciski stron), zostaje większa zakładka z prawej. Skrypt przesuwa w górę inne przyklejone do dołu elementy strony.

Wywołanie: python3 zamow.py  (każdy build.py dema woła go na końcu; skrypt jest idempotentny - podmienia blok między znacznikami)
"""
import html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent
APP = ROOT.parents[1]
DEMO = APP / "public/demo"
# demo -> (slug strony w bazie flyilo, nazwa firmy do maila)
FIRMY = {
    "alfa": ("myszewska", "Alfa Świdnica"),
    "realnet": ("biuro-nieruchomosci-realnet-marek-ciszew", "REALNET Busko-Zdrój"),
    "konkret": ("domy-2", "Biuro Konkret Bielsko-Biała"),
    "adma": ("adma", "ADMA Będzin"),
    "biuro": ("", "Lumen (demo przykładowe)"),
    "bs": ("b-s-nieruchomosci", "B&S Braniewo"),
    "helik": ("biuro-obrotu-nieruchomosciami-helik", "Helik Gniezno"),
    "dalar": ("dalar-nieruchomosci", "DALAR Góra Kalwaria"),
    "tekton": ("tekton-property", "Tekton Property"),
    "taksator": ("agencja-obrotu-nieruchomosciami-i-wyceny", "TAKSATOR Tarnobrzeg"),
}
# Analiza starej strony firmy (id z /analiza/<id>): belka i panel pokazują zrzut, parametry i link do raportu.
# Nowe demo: dopisz klucz tu i w FIRMY.
ANALIZY = {
    "alfa": "f61932df-2eeb-4367-ad7f-7fff99df3011",
    "realnet": "07bf80be-6c7b-4f91-b075-bb913e44c099",
    "konkret": "796982c4-973a-4694-a346-98965f8c9711",
    "adma": "249a9a4a-124a-41b5-950e-75d4cfdc93f2",
    "bs": "20ce1c01-826e-46b8-b164-a3ff7e38afbf",
    "helik": "062b7051-4175-410e-b283-02b71fe7b388",
    "dalar": "527d43f4-9312-4720-9542-f62a25ff91a8",
    "tekton": "ba0980c8-825a-49fa-bf52-db2b49d472fc",
    "taksator": "f88701f2-1935-4a1d-9096-c2d9e3b1fdbd",
}
START, KONIEC = "<!-- flyilo-zamow -->", "<!-- /flyilo-zamow -->"

landing = (APP / "lib/landing.ts").read_text()
PLANY = []
for m in re.finditer(r'name: "([^"]+)",\s*lead: "([^"]+)",\s*price: (\d+),\s*monthly: (\d+),\s*features: \[([^\]]+)\]', landing):
    PLANY.append({"name": m[1], "lead": m[2], "price": int(m[3]), "monthly": int(m[4]), "features": re.findall(r'"([^"]+)"', m[5])})
assert len(PLANY) >= 2, "nie znalazłem pakietów w lib/landing.ts"
RATY = int(re.search(r"export const RATY = (\d+)", landing)[1])


def zl(n):
    return f"{n:,}".replace(",", " ") + " zł"


CSS = """<style>
.fzb{position:fixed;left:0;right:0;bottom:0;z-index:84;padding:10px 18px calc(10px + env(safe-area-inset-bottom));background:radial-gradient(40% 160% at 0% 100%,rgb(37 99 235/.55),transparent 70%),radial-gradient(45% 180% at 100% 0%,rgb(168 85 247/.5),transparent 70%),linear-gradient(100deg,#0b1220,#1e1b4b 55%,#2e1065);color:#fff;border-top:1px solid rgb(255 255 255/.14);box-shadow:0 -16px 40px -20px rgb(15 23 42/.7);font:400 15px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left}
.fzb *{box-sizing:border-box;letter-spacing:normal;text-transform:none;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.fzb-in{max-width:1240px;margin:0 auto;display:flex;align-items:center;gap:14px}
.fzb-t{flex:1;min-width:0;display:flex;align-items:center;gap:14px}
.fzb-t img{flex:none;height:24px;width:auto}
.fzb-t b{font-size:18px;font-weight:800;line-height:1.2;color:#fff;letter-spacing:-.01em}
.fzb-h{display:grid;gap:2px;padding-left:14px;border-left:1px solid rgb(255 255 255/.22);min-width:0}
.fzb-h em{font-style:normal;font-size:12.5px;font-weight:600;line-height:1.25;color:#86efac}
.fzb .fzb-h em{font-family:system-ui,-apple-system,"Segoe UI",sans-serif!important;font-style:normal!important;font-weight:600!important;color:#86efac!important;font-size:13px!important}
@media (max-width:860px){.fzb .fzb-h em{font-size:12px!important}}
.fz-tt small,.od-tab .od-tt small{font-family:system-ui,-apple-system,"Segoe UI",sans-serif!important;font-style:normal!important;color:#86efac!important}
.fz-ai,.od-ai{margin:0;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,#ecfdf5,#eef2ff);border:1px solid #c7d2fe;color:#334155;font-size:14px;line-height:1.45}
.fz-ai b,.od-ai b{display:block;color:#0b1220;font-size:15px;margin-bottom:2px}
.fzb-t b span{background:linear-gradient(90deg,#93c5fd,#d8b4fe);-webkit-background-clip:text;background-clip:text;color:transparent}
.fzb-c{display:flex;align-items:center;gap:8px}
.fzb a{text-decoration:none!important;transition:transform .2s,box-shadow .2s,background .2s}
.fzb a.fzb-p{display:grid;justify-items:start;gap:1px;padding:6px 16px;border-radius:14px;background:rgb(255 255 255/.09);border:1px solid rgb(255 255 255/.24);color:#fff!important;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.fzb-p small{font-size:10.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:rgb(255 255 255/.68)}
.fzb-p strong{font-size:17px;font-weight:800;line-height:1.15;white-space:nowrap}
.fzb-p strong i{font-style:normal;font-size:12px;font-weight:600;opacity:.75}
.fzb-p span{font-size:11px;font-weight:500;line-height:1.2;color:rgb(255 255 255/.72);white-space:nowrap}
.fzb a.fzb-a{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 20px;border-radius:999px;background:#fff;color:#0b1220!important;font-size:15px;font-weight:700;white-space:nowrap;box-shadow:0 10px 24px -12px rgb(147 197 253/.9)}
.fzb a.fzb-pf{color:#fff!important;font-size:14px;font-weight:600;white-space:nowrap;opacity:.85;border-bottom:1px solid rgb(255 255 255/.35)}
.fzb a.fzb-p:hover,.fzb a.fzb-a:hover{transform:translateY(1px);box-shadow:inset 0 3px 10px rgb(0 0 0/.25)}
.fzb a.fzb-pf:hover{opacity:1}
.fzb-m{display:none}
@media (max-width:860px){.fzb{display:none!important}}
@media (max-width:1180px) and (min-width:861px){.fzb .fzb-d{display:none}.fzb .fzb-m{display:inline}.fzb-t b{font-size:16px}.fzb a.fzb-p{padding:6px 12px}.fzb a.fzb-a{padding:0 16px}.fzb-in{gap:10px}}
.fz-tab{position:fixed;right:0;top:38%;z-index:85;writing-mode:vertical-rl;transform:rotate(180deg);display:flex;align-items:center;gap:8px;padding:18px 11px;border:0;border-radius:0 12px 12px 0;background:#0b1220;color:#fff;font:700 14.5px/1 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.02em;cursor:pointer;box-shadow:0 10px 30px -10px rgb(0 0 0/.55)}
.fz-tt{display:flex;flex-direction:column;gap:5px}.fz-tt small{font-size:11px;font-weight:600;letter-spacing:.01em;color:#86efac}
.fz-tab i{width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 0 rgb(34 197 94/.6);animation:fzp 2.2s infinite}
@keyframes fzp{70%{box-shadow:0 0 0 8px rgb(34 197 94/0)}100%{box-shadow:0 0 0 0 rgb(34 197 94/0)}}
.fz-bg{position:fixed;inset:0;z-index:96;background:rgb(8 12 20/.5);opacity:0;visibility:hidden;transition:opacity .3s,visibility .3s}
.fz{position:fixed;top:0;right:0;bottom:0;z-index:97;width:min(440px,100%);display:flex;flex-direction:column;background:#fff;color:#0b1220;font:400 15.5px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:-30px 0 60px -20px rgb(0 0 0/.35);transform:translateX(105%);transition:transform .4s cubic-bezier(.2,.8,.2,1);visibility:hidden}
.fz-on .fz{transform:none;visibility:visible}.fz-on .fz-bg{opacity:1;visibility:visible}
.fz *{box-sizing:border-box;font-family:inherit;letter-spacing:normal;text-transform:none}
.fz-h{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid #e5e7eb}
.fz-h b{font-size:17px;font-weight:700}
.fz-x{width:40px;height:40px;border:0;border-radius:50%;background:#f1f5f9;color:#0b1220;font-size:24px;line-height:1;cursor:pointer}
.fz-b{flex:1;overflow-y:auto;padding:20px;display:grid;gap:18px;align-content:start}
.fz-k{margin:0;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#2563eb}
.fz h3{margin:0;font-size:22px;line-height:1.25;font-weight:700;color:#0b1220}
.fz p{margin:0;color:#475569}
.fz-plans{display:grid;gap:10px}
.fz-plan{padding:14px 16px;border:1px solid #e2e8f0;border-radius:14px;background:#f8fafc}
.fz-plan:first-child{border-color:#2563eb;background:#eff6ff}
.fz-plan b{display:block;font-size:16px}
.fz-plan em{display:block;margin-top:2px;font-style:normal;font-weight:600;color:#1d4ed8}
.fz-plan small{display:block;margin-top:4px;color:#64748b;font-size:13.5px}
.fz ul{margin:0;padding:0;list-style:none;display:grid;gap:6px}
.fz li{display:flex;gap:8px;font-size:14.5px;color:#334155}
.fz li::before{content:"✓";color:#16a34a;font-weight:700}
.fz form{display:grid;gap:10px;margin:0}
.fz fieldset{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;border:0}
.fz fieldset label{position:relative;cursor:pointer}
.fz fieldset input{position:absolute;opacity:0}
.fz fieldset span{display:inline-block;padding:9px 13px;border:1px solid #cbd5e1;border-radius:999px;font-size:14px;font-weight:500;background:#fff}
.fz fieldset input:checked+span{background:#0b1220;border-color:#0b1220;color:#fff}
.fz fieldset input:focus-visible+span{outline:3px solid #2563eb;outline-offset:2px}
.fz .fz-f{display:grid;gap:4px;font-size:13px;font-weight:600;color:#334155}
.fz .fz-f input,.fz .fz-f textarea{width:100%;padding:11px 13px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;font-size:16px;font-weight:400;color:#0b1220}
.fz .fz-f textarea{min-height:90px;resize:vertical}
.fz .fz-f input:focus,.fz .fz-f textarea:focus{outline:0;border-color:#2563eb;box-shadow:0 0 0 3px rgb(37 99 235/.15)}
.fz-2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
.fz-btn{min-height:50px;border:0;border-radius:999px;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;font-size:16px;font-weight:700;cursor:pointer;box-shadow:0 12px 24px -12px rgb(37 99 235/.8)}
.fz-btn:hover{box-shadow:inset 0 3px 10px rgb(0 0 0/.25)}
.fz-m{padding:12px 14px;border-radius:12px;font-size:14.5px}
.fz-ok{background:#dcfce7;color:#14532d}.fz-err{background:#fee2e2;color:#7f1d1d}
.fz-ceny{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
.fz-cena{display:grid;gap:2px;padding:16px 14px;border:2px solid #e2e8f0;border-radius:16px;background:#f8fafc}
.fz-cena{cursor:pointer;position:relative}.fz-cena input{position:absolute;opacity:0}.fz-cena:has(input:focus-visible){outline:3px solid #2563eb;outline-offset:2px}
.fz-cena:has(input:checked){border-color:#2563eb;background:linear-gradient(160deg,#eff6ff,#dbeafe);box-shadow:0 12px 24px -16px rgb(37 99 235/.8)}
.fz-cena small{font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#64748b}
.fz-cena b{font-size:26px;white-space:nowrap;line-height:1.1;font-weight:800;color:#0b1220;letter-spacing:-.02em}
.fz-cena span{font-size:12.5px;color:#475569}
.fz-ex{display:flex;align-items:center;gap:14px;padding:14px 16px;border:1px solid #e2e8f0;border-radius:14px;background:#fff;color:#0b1220;text-decoration:none;box-shadow:0 8px 20px -14px rgb(11 18 32/.35);transition:box-shadow .25s,transform .25s}
.fz-ex:hover{transform:translateY(1px);box-shadow:inset 0 2px 8px rgb(11 18 32/.12)}
.fz-ex img{flex:none;height:30px;width:auto}
.fz-ex span{flex:1;display:grid;gap:2px;padding-left:14px;border-left:1px solid #e2e8f0}
.fz-ex b{font-size:15px}.fz-ex small{font-size:13px;color:#64748b}
.fz-ex i{font-style:normal;font-size:20px;color:#2563eb}
.fz-ex .fz-pi{flex:none;display:grid;place-items:center;width:46px;height:46px;border-radius:12px;background:#eef2ff;color:#4338ca}
.fz-pn{margin-bottom:10px}
.fzb a.fzb-pn{display:grid;gap:1px;color:#fff!important;text-decoration:none;font-size:14px;font-weight:700;white-space:nowrap;padding:6px 14px;border:1px solid rgb(255 255 255/.3);border-radius:12px;transition:background .2s}
.fzb a.fzb-pn small{font-size:11px;font-weight:500;opacity:.75}
.fzb a.fzb-pn:hover{background:rgb(255 255 255/.12)}
.fz-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.fz-s{font-size:12.5px;color:#64748b}
.fz-wl{font-size:13.5px;font-weight:600;color:#0b1220!important;padding:10px 12px;border-radius:12px;background:#f0fdf4;border:1px solid #bbf7d0}
@media (max-width:860px){.fz-tab{top:34%;padding:20px 12px;font-size:15.5px;border-radius:0 14px 14px 0}.fz-tab i{width:9px;height:9px}.fz-tt small{font-size:12px}}
@media (prefers-reduced-motion:reduce){.fz,.fz-bg{transition:none}.fz-tab i{animation:none}}
/* Stara strona firmy (Witek 9.12.2026) - to samo w app/globals.css */
.fzb a.fzb-r{display:grid;justify-items:start;gap:1px;padding:6px 14px;border-radius:14px;background:rgb(239 68 68/.16);border:1px solid rgb(248 113 113/.5);color:#fff!important}
.fzb-r small{font-size:10.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#fca5a5}
.fzb-r b{font-size:14px;font-weight:700;line-height:1.2;white-space:nowrap;color:#fff}
.fzb-r span{font-size:11px;color:rgb(255 255 255/.78);text-decoration:underline}
.fzb a.fzb-r:hover{transform:translateY(1px);box-shadow:inset 0 3px 10px rgb(0 0 0/.25)}
/* Belka v3 (Witek 9.12 17:32): nic się nie zawija, "Przyjazna Google i AI" jako znaczek, obecna strona z miniaturą i domeną */
.fzb-in{justify-content:space-between}
.fzb-t{flex:none}
.fzb-t b{white-space:nowrap}
.fzb .fzb-h em.fzb-ai{display:inline-flex;justify-self:start;align-items:center;padding:3px 10px;border-radius:999px;background:rgb(34 197 94/.14);border:1px solid rgb(134 239 172/.55);font-size:12px!important;line-height:1.2;white-space:nowrap}
.fzb a.fzb-r{display:flex;align-items:center;gap:10px;padding:6px 14px 6px 6px}
.fzb-r img{flex:none;width:68px;height:46px;object-fit:cover;object-position:top;border-radius:9px;border:1px solid rgb(255 255 255/.35);background:#fff}
.fzb-r .fzb-r-t{display:grid;gap:1px;justify-items:start}
.fzb-r b{font-size:14px}.fzb-r b i{font-style:normal;color:#fca5a5}
.fzb-r .fzb-r-t>span{font-size:11px;color:rgb(255 255 255/.8);white-space:nowrap;text-decoration:none}
.fzb-r .fzb-r-t>span u{text-decoration:underline}
.fzb a.fzb-r *{text-decoration:none!important}.fzb-r .fzb-r-t>span u{text-decoration:underline!important}
.fzb-p span{font-size:10.5px}
@media (max-width:1800px){.fzb a.fzb-pf{display:none}}
@media (max-width:1560px){.fzb-in{gap:10px}.fzb a.fzb-p{padding:6px 12px}.fzb a.fzb-a{padding:0 16px}}
@media (max-width:1500px){.fzb-t b{white-space:normal;max-width:180px;font-size:15px}}
@media (max-width:1240px){.fzb-r img{display:none}.fzb a.fzb-r{padding-left:12px}}
@media (max-width:1120px){.fzb a.fzb-r{display:none}}
@media (max-width:1300px){.fzb a.fzb-pn small{display:none}.fzb a.fzb-pn{padding:6px 12px}}
.fso[hidden],.fzb a.fzb-r[hidden],.fzb-r img[hidden]{display:none!important}
.fso{display:grid;gap:10px;margin:12px 0;padding:14px;border:1px solid #fecaca;border-radius:16px;background:#fff7f7;color:#0b1220}
.fso .fso-k{margin:0;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#b91c1c}
.fso img{display:block;width:100%;height:auto;max-height:230px;object-fit:cover;object-position:top;border-radius:10px;border:1px solid #e5e7eb;box-shadow:0 8px 20px -14px rgb(11 18 32/.4)}
.fso p{margin:0;font-size:14px;line-height:1.45;color:#334155}
.fso ul{list-style:none;margin:0;padding:0;display:grid;gap:0}
.fso li{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:7px 0;border-bottom:1px solid #fde2e2;font-size:13.5px;color:#334155}
.fso li::before{content:none!important;display:none!important}
.fso li b{white-space:nowrap;font-weight:700}
.fso .l-zle b{color:#b91c1c}.fso .l-uwaga b{color:#b45309}.fso .l-ok b{color:#15803d}
.fso a{font-size:14px;font-weight:700;color:#b91c1c!important;text-decoration:underline}
/* iPhone (Safari z przezroczystym paskiem): panel i tło do samego dołu ekranu, zamknięcie dobrze widoczne (Witek 9.12) */
.fz,.od{bottom:auto!important;height:100vh;height:100lvh}
.fz-bg,.od-backdrop{bottom:auto!important;height:100vh;height:100lvh}
.fz-b{padding-bottom:calc(90px + env(safe-area-inset-bottom))!important}
.od{padding-bottom:calc(70px + env(safe-area-inset-bottom))}
.fz-h,.od-head{position:sticky;top:0;z-index:2;background:#fff}
.fz-x{width:46px!important;height:46px!important;background:#0b1220!important;color:#fff!important;font-size:26px!important;flex:none}
/* Karta analizy starej strony z kółkami (Witek 9.12.2026) - to samo w app/globals.css */
.fso-h{margin:4px 0 -4px!important;font-size:19px!important;line-height:1.25!important;font-weight:800!important;color:#0b1220!important;letter-spacing:-.01em}
.fso.fso2{gap:12px;margin:0;padding:16px;border:2px solid #fca5a5;border-radius:18px;background:linear-gradient(180deg,#fff1f1,#fff 60%);box-shadow:0 18px 36px -24px rgb(185 28 28/.55)}
.fso-top{display:flex;align-items:center;gap:12px;min-width:0}
.fso.fso2 .fso-top img{flex:none;width:72px;height:48px;max-height:none;object-fit:cover;object-position:top;border-radius:8px;border:1px solid #e5e7eb;box-shadow:none}
.fso-top span{flex:1;min-width:0;display:grid;gap:1px}
.fso-top small{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#64748b}
.fso-top b{font-size:15.5px;font-weight:800;color:#0b1220;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fso-top em{flex:none;padding:6px 12px;border-radius:999px;background:#dc2626;color:#fff;font-style:normal;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;box-shadow:0 8px 16px -10px rgb(220 38 38/.9)}
.fso-rings{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:6px}
.fso-ring{display:grid;justify-items:center;gap:6px;text-align:center}
.fso-ring i{position:relative;display:grid;place-items:center;width:76px;height:76px;border-radius:50%;background:conic-gradient(var(--c) calc(var(--p)*1%),#e8ebf0 0)}
.fso-ring i::before{content:"";position:absolute;inset:8px;border-radius:50%;background:#fff}
.fso-ring b{position:relative;font-style:normal;font-size:24px;font-weight:800;line-height:1;color:var(--c);letter-spacing:-.02em}
.fso-ring b.w{font-size:14px;letter-spacing:0}
.fso-ring span{font-size:12.5px;font-weight:700;color:#334155;line-height:1.2}
.fso p.fso-v{margin:0;padding:10px 12px;border-radius:12px;background:#fee2e2;color:#991b1b;font-size:15px;font-weight:700;line-height:1.35;text-align:center}
.fso.fso2>a{justify-self:center;font-size:13.5px}
.od-chce,.fz-chce{display:flex!important;align-items:center;justify-content:center;width:100%;min-height:54px;border:0;border-radius:999px;background:linear-gradient(135deg,#16a34a,#15803d)!important;color:#fff!important;font-size:17px;font-weight:800;text-decoration:none!important;box-shadow:0 14px 26px -14px rgb(22 163 74/.9);transition:box-shadow .2s,transform .2s}
.od-chce:hover,.fz-chce:hover{transform:translateY(1px);box-shadow:inset 0 3px 10px rgb(0 0 0/.25)}
@media (max-width:400px){.fso-ring i{width:64px;height:64px}.fso-ring i::before{inset:7px}.fso-ring b{font-size:20px}.fso-ring b.w{font-size:12.5px}}
.fso-neu{display:grid;gap:10px;margin-top:2px;padding:12px;border-radius:14px;border:2px solid #86efac;background:linear-gradient(180deg,#f0fdf4,#fff)}
.fso-neu .fso-top em{background:#16a34a;box-shadow:0 8px 16px -10px rgb(22 163 74/.9)}
.fso-neu .fso-top b{font-size:13px;font-weight:600;color:#166534;white-space:normal}
.fso-ring b.w{font-size:11px!important;letter-spacing:-.03em;white-space:nowrap}.fso-ring i:has(b.w)::before{inset:6px}
.fso-rap{display:block;margin:8px 0 0;padding:12px 0 4px;text-align:center;font-size:13.5px;font-weight:600;color:#64748b!important;text-decoration:underline}
.fso-rap[hidden]{display:none!important}
@media (max-width:400px){.fso-ring b.w{font-size:10px!important}.fso-ring i:has(b.w)::before{inset:5px}}
</style>"""


def blok(slug, firma, back, analiza=""):
    panel = f"/s/{slug}/panel" if slug else "/s/demo/panel"  # własny panel firmy (podgląd bez logowania, lib/panel.ts guestPreview)
    # Jedna oferta (Witek 9.12.2026): kup jednorazowo 1 999 zł albo na raty 12 × 249 zł (razem 2 988 zł), ceny brutto.
    p0 = PLANY[0]
    plany = (f'<div class="fz-ceny" role="radiogroup" aria-label="Wariant"><label class="fz-cena"><input type="radio" name="billing" form="fz-form" value="jednorazowo" checked><small>Kup jednorazowo</small><b>{zl(p0["price"])}</b><span>brutto, bez dodatkowych opłat miesięcznych</span></label>'
             f'<label class="fz-cena"><input type="radio" name="billing" form="fz-form" value="abonament"><small>Kup na raty</small><b>{RATY} &times; {zl(p0["monthly"])}</b><span>brutto, razem {zl(RATY * p0["monthly"])}. Po {RATY} miesiącach koniec płatności</span></label></div>'
             f'<p class="fz-wl">W obu wariantach kupujesz stronę na własność. To nie wynajem ani abonament.</p>')
    cechy = "".join(f"<li>{html.escape(c)}</li>" for c in PLANY[0]["features"])
    rodzaje = [("kupuje", "Kupuję stronę"), ("pytanie", "Mam pytanie"), ("poprawki", "Chcę poprawki"), ("rezygnacja", "Nie jestem zainteresowany")]
    radia = "".join(f'<label><input type="radio" name="kind" value="{k}"{" checked" if i == 0 else ""}><span>{t}</span></label>' for i, (k, t) in enumerate(rodzaje))
    return f"""{START}
{CSS}
<div class="fzb" id="fzb" role="region" aria-label="Strona przygotowana przez flyilo"><div class="fzb-in">
  <div class="fzb-t"><img src="/brand/flyilo-logo-white.svg" alt="flyilo" width="92" height="24"><div class="fzb-h"><b>Twoja nowa strona jest <span>już gotowa!</span></b><em class="fzb-ai">&#10022; Przyjazna Google i AI</em></div></div>
  <a class="fzb-r" id="fzb-r" href="#" target="_blank" rel="noopener" title="Raport Twojej obecnej strony" hidden><img alt="" width="68" height="46" hidden><span class="fzb-r-t"><small>Twoja obecna strona</small><b></b><span></span></span></a>
  <div class="fzb-c"><a class="fzb-p" href="#zamow" data-billing="jednorazowo"><small>Kup jednorazowo</small><strong>{zl(p0["price"])}</strong><span>Bez dodatkowych opłat miesięcznych</span></a><a class="fzb-p" href="#zamow" data-billing="abonament"><small>Kup na raty</small><strong>{RATY} &times; {zl(p0["monthly"])}</strong><span>Po {RATY} miesiącach koniec płatności</span></a><a class="fzb-pn" href="{panel}" target="_blank" rel="noopener"><small>Twój panel</small>Zobacz panel &#8599;</a><a class="fzb-a" href="#zamow">Chcę tę stronę</a></div>
  <a class="fzb-pf" href="/#przyklady" target="_blank" rel="noopener"><span class="fzb-d">Zobacz portfolio</span><span class="fzb-m">Portfolio</span> &#8599;</a>
</div></div>
<button class="fz-tab" type="button" id="fz-tab" aria-expanded="false" aria-controls="zamow"><i aria-hidden="true"></i><span class="fz-tt">Zamów tę stronę<small>Przyjazna Google i AI</small></span></button>
<div class="fz-bg" id="fz-bg"></div>
<aside class="fz" id="zamow" role="dialog" aria-modal="true" aria-label="Zamów tę stronę">
  <div class="fz-h"><b>Zamów tę stronę</b><button class="fz-x" type="button" id="fz-x" aria-label="Zamknij panel">&times;</button></div>
  <div class="fz-b">
    <div class="fz-m fz-ok" id="fz-ok" role="status" hidden>Dziękujemy, wiadomość dotarła. Odezwiemy się na podany telefon albo e-mail.</div>
    <div class="fz-m fz-err" id="fz-err" role="alert" hidden>Podaj telefon albo poprawny e-mail. Przy pytaniu i poprawkach napisz kilka słów.</div>
    <div class="fz-m fz-err" id="fz-limit" role="alert" hidden>Wysłano już kilka wiadomości. Spróbuj za kilka minut.</div>
    <h3>Twoja nowa strona jest już gotowa!</h3>
    <h3 class="fso-h" id="fz-old-h" hidden>Analiza Twojej starej strony</h3>
    <div class="fso fso2" id="fz-old" hidden></div>
    {plany}
    <a class="fz-chce" href="#fz-form" id="fz-chce">Chcę tę stronę</a>
    <p>Przygotowaliśmy ją z treści i ofert z Twojej obecnej strony. Poprawki według Twoich uwag i publikacja na Twojej domenie. Płacisz, gdy strona Ci się spodoba.</p>
    <p class="fz-ai"><b>&#10022; Przyjazna Google i AI</b>Zbudowana tak, żeby Google i czaty AI (ChatGPT, Gemini) łatwo ją rozumiały i polecały Twoje biuro klientom.</p>
    <a class="fz-ex fz-pn" href="{panel}" target="_blank" rel="noopener"><i class="fz-pi" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg></i><span><b>Zobacz panel strony</b><small>Zapytania klientów, oferty, blog i czat AI</small></span><i aria-hidden="true">&rarr;</i></a>
    <a class="fz-ex" href="/#przyklady" target="_blank" rel="noopener"><img src="/brand/flyilo-logo.svg" alt="flyilo" width="114" height="30"><span><b>Zobacz nasze strony</b><small>Przykłady stron, które zrobiliśmy</small></span><i aria-hidden="true">&rarr;</i></a>
    <ul>{cechy}</ul>
    <form id="fz-form" action="/api/demo-zamowienie" method="post">
      <input type="hidden" name="slug" value="{html.escape(slug)}"><input type="hidden" name="firma" value="{html.escape(firma)}"><input type="hidden" name="back" value="{html.escape(back)}">
      <input class="fz-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <fieldset><legend class="fz-hp">Czego dotyczy wiadomość</legend>{radia}</fieldset>
      <label class="fz-f">Uwagi, pytanie albo lista poprawek<textarea name="message" maxlength="3000" placeholder="Np. zmieńcie zdjęcie w nagłówku, dodajcie zakładkę z ofertami najmu"></textarea></label>
      <label class="fz-f">Imię i nazwisko<input name="name" autocomplete="name" maxlength="120"></label>
      <div class="fz-2"><label class="fz-f">Telefon<input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="40"></label>
      <label class="fz-f">E-mail<input name="email" type="email" autocomplete="email" maxlength="160"></label></div>
      <button class="fz-btn" type="submit">Wyślij</button>
      <p class="fz-s">Wystarczy telefon albo e-mail. Odpowiadamy w dni robocze.</p>
    </form>
    <a class="fso-rap" id="fz-rap" href="#" target="_blank" rel="noopener" hidden>Pełny raport obecnej strony &#8599;</a>
  </div>
</aside>
<script>(function(){{var d=document.documentElement,t=document.getElementById('fz-tab'),f=document.getElementById('zamow');
function o(v){{d.classList.toggle('fz-on',v);t.setAttribute('aria-expanded',v);document.body.style.overflow=v?'hidden':'';if(v)setTimeout(function(){{document.getElementById('fz-x').focus()}},50)}}
t.onclick=function(){{o(true)}};document.getElementById('fz-x').onclick=function(){{o(false)}};document.getElementById('fz-bg').onclick=function(){{o(false)}};
addEventListener('keydown',function(e){{if(e.key==='Escape'&&d.classList.contains('fz-on'))o(false)}});
document.querySelectorAll('a[href="#zamow"]').forEach(function(a){{a.addEventListener('click',function(e){{e.preventDefault();e.stopPropagation();o(true)}},true)}});
var q=new URLSearchParams(location.search).get('zamowienie');if(q||location.hash==='#zamow'){{var m={{ok:'fz-ok',blad:'fz-err',limit:'fz-limit'}}[q];if(m)document.getElementById(m).hidden=false;o(true)}}}})();</script>
<script>(function(){{var b=document.getElementById('fzb');if(!b||b.dataset.ok)return;b.dataset.ok=1;var d=document.documentElement;
function przesun(x){{document.querySelectorAll('body *').forEach(function(e){{if(b.contains(e)||e.closest('#zamow,.fz,.od'))return;var s=getComputedStyle(e);if(s.position!=='fixed')return;
if(e.dataset.fzbB===undefined){{var bt=parseFloat(s.bottom),r=e.getBoundingClientRect();if(isNaN(bt)||r.height===0)return;e.dataset.fzbB=(bt>160||r.height>innerHeight*.5)?'x':bt}}
if(e.dataset.fzbB!=='x')e.style.setProperty('bottom',(parseFloat(e.dataset.fzbB)+x)+'px','important')}})}}
function h(){{var x=b.offsetHeight;d.style.setProperty('--fzb-h',x+'px');document.body.style.paddingBottom=x+'px';przesun(x)}}
h();addEventListener('resize',h);addEventListener('load',h);setTimeout(h,1500);setTimeout(h,4000);
document.addEventListener('click',function(e){{var a=e.target.closest&&e.target.closest('#fzb [data-billing]');if(!a)return;var r=document.querySelector('input[name="billing"][value="'+a.dataset.billing+'"]');if(r){{r.checked=true;r.dispatchEvent(new Event('change',{{bubbles:true}}))}}}},true)}})();</script>
<script>(function(){{var id={json.dumps(analiza)};if(!id)return;
function e(x){{return String(x).replace(/[&<>"]/g,function(c){{return{{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}}[c]}})}}
fetch('/api/stara-strona?analiza='+encodeURIComponent(id)).then(function(r){{return r.ok?r.json():null}}).then(function(o){{if(!o)return;
var b=document.getElementById('fzb-r');if(b&&o.short){{b.href=o.reportUrl;var im=b.querySelector('img');if(o.shotUrl){{im.src=o.shotUrl;im.hidden=false}}b.querySelector('b').innerHTML=e(o.domain)+': <i>'+e(o.tag)+'</i>';b.querySelector('.fzb-r-t>span').innerHTML=e(o.short)+' &middot; <u>raport &#8599;</u>';b.hidden=false;dispatchEvent(new Event('resize'))}}
var p=document.getElementById('fz-old');if(!p)return;
var K={{zle:'#dc2626',uwaga:'#d97706',ok:'#16a34a'}};function kol(a){{return '<div class="fso-rings">'+a.map(function(r){{var t=String(r.text);return '<div class="fso-ring"><i style="--p:'+Math.max(4,Math.min(100,+r.p||0))+';--c:'+(K[r.level]||'#64748b')+'"><b'+(t.length>3?' class="w"':'')+'>'+e(t)+'</b></i><span>'+e(r.label)+'</span></div>'}}).join('')+'</div>'}}p.innerHTML='<div class="fso-top">'+(o.shotUrl?'<img src="'+e(o.shotUrl)+'" alt="Zrzut obecnej strony '+e(o.domain)+'" loading="lazy" width="96" height="64">':'')+'<span><small>Twoja obecna strona</small><b>'+e(o.domain)+'</b></span><em>'+e(o.grade)+'</em></div>'+kol(o.rings||[])+'<p class="fso-v">'+e(o.verdict)+'</p>'+(o.neu?'<div class="fso-neu"><div class="fso-top"><span><small>Twoja nowa strona</small><b>Wyniki z tego samego pomiaru Google</b></span><em>gotowa</em></div>'+kol(o.neu)+'</div>':'');var rp=document.getElementById('fz-rap');rp.href=o.reportUrl;rp.textContent='Pełny raport obecnej strony '+o.domain+' \u2197';rp.hidden=false;document.getElementById('fz-old-h').hidden=false;p.hidden=false}}).catch(function(){{}})}})();</script>
{KONIEC}"""


# Analiza -> główna strona dema (raport /analiza/<id> i panel Zamów pokazują pomiar Google tego dema jako "Twoja nowa strona").
dema = {}
for k, aid in ANALIZY.items():
    for kand in (f"{k}.html", f"{k}/index.html"):
        if (DEMO / kand).exists():
            dema[aid] = "/demo/" + kand
            break
(APP / "lib/dema.json").write_text(json.dumps(dema, indent=2, sort_keys=True) + "\n")

n = 0
for f in sorted(DEMO.rglob("*.html")):
    rel = f.relative_to(DEMO)
    klucz = rel.parts[0] if len(rel.parts) > 1 else re.split(r"[-.]", rel.name)[0]
    if klucz not in FIRMY:
        continue
    slug, firma = FIRMY[klucz]
    s = f.read_text()
    s = re.sub(re.escape(START) + r".*?" + re.escape(KONIEC) + r"\n?", "", s, flags=re.S)
    s = s.replace("</body>", blok(slug, firma, "/demo/" + rel.as_posix(), ANALIZY.get(klucz, "")) + "\n</body>", 1)
    f.write_text(s)
    n += 1
print("zakładka Zamów tę stronę:", n, "plików")
