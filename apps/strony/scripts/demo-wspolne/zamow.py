#!/usr/bin/env python3
"""Zakładka "Zamów tę stronę" na KAŻDYM demie dla firm (public/demo/**/*.html). Stały element (Witek 9.12.2026).

Ta sama zakładka co na stronach z generatora (components/order/OrderPanel.tsx): boczny przycisk, wysuwany panel
z logo flyilo i linkiem do przykładów (/#przyklady), pakietami i cenami (z lib/landing.ts) i formularzem: Kupuję stronę / Mam pytanie / Chcę poprawki / Nie jestem
zainteresowany. Formularz idzie do /api/demo-zamowienie (publiczny, bez logowania), powrót z ?zamowienie=ok#zamow.

Na dole każdej strony belka flyilo (Witek 9.12): logo, "Ta strona może być Twoja", Napisz do nas (otwiera panel), Zobacz nasze portfolio (/#przyklady).

Wywołanie: python3 zamow.py  (każdy build.py dema woła go na końcu; skrypt jest idempotentny - podmienia blok między znacznikami)
"""
import html, pathlib, re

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
}
START, KONIEC = "<!-- flyilo-zamow -->", "<!-- /flyilo-zamow -->"

landing = (APP / "lib/landing.ts").read_text()
PLANY = []
for m in re.finditer(r'name: "([^"]+)",\s*lead: "([^"]+)",\s*price: (\d+),\s*monthly: (\d+),\s*features: \[([^\]]+)\]', landing):
    PLANY.append({"name": m[1], "lead": m[2], "price": int(m[3]), "monthly": int(m[4]), "features": re.findall(r'"([^"]+)"', m[5])})
assert len(PLANY) >= 2, "nie znalazłem pakietów w lib/landing.ts"
MIES = re.search(r"HOSTING_MONTHS = (\d+)", landing)[1]


def zl(n):
    return f"{n:,}".replace(",", " ") + " zł"


CSS = """<style>
.fz-tab{position:fixed;right:0;top:38%;z-index:85;writing-mode:vertical-rl;transform:rotate(180deg);display:flex;align-items:center;gap:8px;padding:18px 11px;border:0;border-radius:0 12px 12px 0;background:#0b1220;color:#fff;font:700 14.5px/1 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.02em;cursor:pointer;box-shadow:0 10px 30px -10px rgb(0 0 0/.55)}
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
.fz-cena b{font-size:30px;line-height:1.1;font-weight:800;color:#0b1220;letter-spacing:-.02em}
.fz-cena span{font-size:12.5px;color:#475569}
.fz-ex{display:flex;align-items:center;gap:14px;padding:14px 16px;border:1px solid #e2e8f0;border-radius:14px;background:#fff;color:#0b1220;text-decoration:none;box-shadow:0 8px 20px -14px rgb(11 18 32/.35);transition:box-shadow .25s,transform .25s}
.fz-ex:hover{transform:translateY(1px);box-shadow:inset 0 2px 8px rgb(11 18 32/.12)}
.fz-ex img{flex:none;height:30px;width:auto}
.fz-ex span{flex:1;display:grid;gap:2px;padding-left:14px;border-left:1px solid #e2e8f0}
.fz-ex b{font-size:15px}.fz-ex small{font-size:13px;color:#64748b}
.fz-ex i{font-style:normal;font-size:20px;color:#2563eb}
.fzb{position:relative;overflow:hidden;padding:44px 20px 120px;background:radial-gradient(70% 120% at 100% 0%,rgb(37 99 235/.45),transparent 60%),radial-gradient(60% 100% at 0% 100%,rgb(124 58 237/.35),transparent 60%),linear-gradient(135deg,#0f172a,#0b1220);color:#fff;font:400 16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left}
.fzb *{box-sizing:border-box;letter-spacing:normal;text-transform:none}
.fzb-in{max-width:1120px;margin:0 auto;display:grid;gap:22px;align-items:center}
.fzb-logo{display:inline-flex}.fzb-logo img{height:34px;width:auto}
.fzb h2{margin:10px 0 0;font:800 clamp(26px,5vw,38px)/1.12 system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;letter-spacing:-.02em}
.fzb h2 span{background:linear-gradient(90deg,#60a5fa,#a78bfa);-webkit-background-clip:text;background-clip:text;color:transparent}
.fzb p{margin:8px 0 0;max-width:560px;color:rgb(255 255 255/.75)}
.fzb-cta{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
.fzb-cta a{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 22px;border-radius:999px;font:700 15.5px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;text-decoration:none;text-align:center;transition:transform .25s,box-shadow .25s}
.fzb-a{background:#fff;color:#0b1220;box-shadow:0 14px 30px -14px rgb(96 165 250/.9)}
.fzb-b{background:rgb(255 255 255/.08);color:#fff;border:1px solid rgb(255 255 255/.28);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.fzb-cta a:hover{transform:translateY(1px);box-shadow:inset 0 3px 10px rgb(0 0 0/.25)}
.fzb small{display:block;margin-top:14px;font-size:12.5px;color:rgb(255 255 255/.5)}
@media (min-width:860px){.fzb{padding:52px 32px}.fzb-in{grid-template-columns:minmax(0,1fr) auto;gap:40px}.fzb-cta{display:flex}}
.fzb .fzb-cta a.fzb-a{color:#0b1220!important}.fzb .fzb-cta a.fzb-b{color:#fff!important}.fzb h2{font-family:system-ui,-apple-system,"Segoe UI",sans-serif!important}
.fz-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.fz-s{font-size:12.5px;color:#64748b}
@media (max-width:760px){.fz-tab{top:auto;bottom:150px;padding:12px 7px;font-size:12px;border-radius:0 10px 10px 0}.fz-tab i{width:6px;height:6px}}
@media (prefers-reduced-motion:reduce){.fz,.fz-bg{transition:none}.fz-tab i{animation:none}}
</style>"""


def blok(slug, firma, back):
    # Na razie jedna oferta, kwoty wyróżnione (Witek 9.12.2026): 1 999 zł jednorazowo albo 249 zł miesięcznie, ceny brutto.
    p0 = PLANY[0]
    plany = (f'<div class="fz-ceny" role="radiogroup" aria-label="Wariant"><label class="fz-cena"><input type="radio" name="billing" form="fz-form" value="jednorazowo" checked><small>Jednorazowo</small><b>{zl(p0["price"])}</b><span>brutto, w tym {MIES} mies. utrzymania</span></label>'
             f'<label class="fz-cena"><input type="radio" name="billing" form="fz-form" value="abonament"><small>Abonament</small><b>{zl(p0["monthly"])}</b><span>brutto miesięcznie</span></label></div>')
    cechy = "".join(f"<li>{html.escape(c)}</li>" for c in PLANY[0]["features"])
    rodzaje = [("kupuje", "Kupuję stronę"), ("pytanie", "Mam pytanie"), ("poprawki", "Chcę poprawki"), ("rezygnacja", "Nie jestem zainteresowany")]
    radia = "".join(f'<label><input type="radio" name="kind" value="{k}"{" checked" if i == 0 else ""}><span>{t}</span></label>' for i, (k, t) in enumerate(rodzaje))
    return f"""{START}
{CSS}
<section class="fzb" aria-label="Strona przygotowana przez flyilo"><div class="fzb-in">
  <div><a class="fzb-logo" href="/" aria-label="flyilo - strona główna"><img src="/brand/flyilo-logo-white.svg" alt="flyilo" width="130" height="34"></a>
  <h2>Ta strona może być <span>Twoja</span></h2>
  <p>Przygotowaliśmy ją z treści i ofert z Twojej obecnej strony. Poprawimy ją według Twoich uwag i opublikujemy na Twojej domenie.</p></div>
  <div><div class="fzb-cta"><a class="fzb-a" href="#zamow">Napisz do nas</a><a class="fzb-b" href="/#przyklady" target="_blank" rel="noopener">Zobacz nasze portfolio</a></div>
  <small>Płacisz, gdy strona Ci się spodoba.</small></div>
</div></section>
<button class="fz-tab" type="button" id="fz-tab" aria-expanded="false" aria-controls="zamow"><i aria-hidden="true"></i>Zamów tę stronę</button>
<div class="fz-bg" id="fz-bg"></div>
<aside class="fz" id="zamow" role="dialog" aria-modal="true" aria-label="Zamów tę stronę">
  <div class="fz-h"><b>Zamów tę stronę</b><button class="fz-x" type="button" id="fz-x" aria-label="Zamknij panel">&times;</button></div>
  <div class="fz-b">
    <div class="fz-m fz-ok" id="fz-ok" role="status" hidden>Dziękujemy, wiadomość dotarła. Odezwiemy się na podany telefon albo e-mail.</div>
    <div class="fz-m fz-err" id="fz-err" role="alert" hidden>Podaj telefon albo poprawny e-mail. Przy pytaniu i poprawkach napisz kilka słów.</div>
    <div class="fz-m fz-err" id="fz-limit" role="alert" hidden>Wysłano już kilka wiadomości. Spróbuj za kilka minut.</div>
    <div><p class="fz-k">Twoja nowa strona</p><h3 style="margin-top:6px">Ta strona może być Twoja</h3>
    <p style="margin-top:8px">Przygotowaliśmy ją z treści i ofert z Twojej obecnej strony. Wprowadzimy poprawki według Twoich uwag i opublikujemy na Twojej domenie. Płacisz, gdy strona Ci się spodoba.</p></div>
    {plany}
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
  </div>
</aside>
<script>(function(){{var d=document.documentElement,t=document.getElementById('fz-tab'),f=document.getElementById('zamow');
function o(v){{d.classList.toggle('fz-on',v);t.setAttribute('aria-expanded',v);document.body.style.overflow=v?'hidden':'';if(v)setTimeout(function(){{document.getElementById('fz-x').focus()}},50)}}
t.onclick=function(){{o(true)}};document.getElementById('fz-x').onclick=function(){{o(false)}};document.getElementById('fz-bg').onclick=function(){{o(false)}};
addEventListener('keydown',function(e){{if(e.key==='Escape'&&d.classList.contains('fz-on'))o(false)}});
document.querySelectorAll('a[href="#zamow"]').forEach(function(a){{a.addEventListener('click',function(e){{e.preventDefault();e.stopPropagation();o(true)}},true)}});
var q=new URLSearchParams(location.search).get('zamowienie');if(q||location.hash==='#zamow'){{var m={{ok:'fz-ok',blad:'fz-err',limit:'fz-limit'}}[q];if(m)document.getElementById(m).hidden=false;o(true)}}}})();</script>
{KONIEC}"""


n = 0
for f in sorted(DEMO.rglob("*.html")):
    rel = f.relative_to(DEMO)
    klucz = rel.parts[0] if len(rel.parts) > 1 else re.split(r"[-.]", rel.name)[0]
    if klucz not in FIRMY:
        continue
    slug, firma = FIRMY[klucz]
    s = f.read_text()
    s = re.sub(re.escape(START) + r".*?" + re.escape(KONIEC) + r"\n?", "", s, flags=re.S)
    s = s.replace("</body>", blok(slug, firma, "/demo/" + rel.as_posix()) + "\n</body>", 1)
    f.write_text(s)
    n += 1
print("zakładka Zamów tę stronę:", n, "plików")
