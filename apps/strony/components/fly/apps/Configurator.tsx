"use client";

import { useState } from "react";
import { APPS_CONFIG, CONFIG_INDUSTRIES, CONFIG_MODULES, SIZE_LABEL, chosenLabel, pickPackage, type PackageKey } from "@/lib/aplikacje-moduly";
import { Arrow, Check } from "@/components/Icons";
import { ChatCarry } from "@/components/landing/AppsChat";

export type ConfigPackage = { name: string; price: string; alt: string };
export type ConfigForm = { name: string; company: string; email: string; phone: string; phonePlaceholder: string; optional: string; trap: string; limit: string; noteStart: string; noteEnd: string; privacy: string };

/**
 * Konfigurator "Zbuduj swoją aplikację": klient zaznacza moduły, a karta obok pokazuje pakiet i cenę.
 * Wysyła na /api/aplikacja (pola "konfigurator" i "modul"), tak jak zwykły formularz zapytania.
 */
export function Configurator({ lang, back, status, packages, form }: { lang: string; back: string; status: string | null; packages: Record<PackageKey, ConfigPackage>; form: ConfigForm }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [industry, setIndustry] = useState("");
  const suggest = CONFIG_INDUSTRIES.find((i) => i.key === industry)?.suggest ?? [];
  /** Polecane dla branży idą na początek listy, reszta w stałej kolejności. */
  const modules = [...CONFIG_MODULES.filter((m) => suggest.includes(m.key)), ...CONFIG_MODULES.filter((m) => !suggest.includes(m.key))];
  const t = APPS_CONFIG;
  const pack = packages[pickPackage(picked)];
  const toggle = (key: string) => setPicked((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));

  return (
    <form className="fl-ap-cfg" action="/api/aplikacja" method="post">
      <div className="hp" aria-hidden="true">
        <label>
          {form.trap}
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <input type="hidden" name="back" value={back} />
      <input type="hidden" name="jezyk" value={lang} />
      <input type="hidden" name="produkt" value="aplikacja" />
      <input type="hidden" name="konfigurator" value="1" />

      <div className="fl-ap-cfg-list">
        <fieldset>
          <legend>
            <i>1</i>
            {t.steps.industry}
          </legend>
          <div className="fl-pick">
            {CONFIG_INDUSTRIES.map((i) => (
              <label key={i.key}>
                <input type="radio" name="branza" value={i.key} checked={industry === i.key} onChange={() => setIndustry(i.key)} />
                {i.name}
              </label>
            ))}
          </div>
          {industry === "inna" && (
            <label className="fl-ap-cfg-other">
              {t.otherIndustry}
              <input name="branza_inna" maxLength={80} autoComplete="off" />
            </label>
          )}
        </fieldset>
        <fieldset>
          <legend>
            <i>2</i>
            {t.steps.modules}
          </legend>
          <div className="fl-ap-cfg-base">
            <Check />
            <span>
              <b>{t.base.title}</b>
              <small>{t.base.text}</small>
            </span>
            <em>{t.base.tag}</em>
          </div>
          {suggest.length > 0 && <p className="fl-ap-cfg-hint">{t.suggestedNote}</p>}
          <div className="fl-ap-cfg-mods">
            {modules.map((m) => (
              <label key={m.key} className={`fl-ap-cfg-mod${suggest.includes(m.key) ? " fl-ap-cfg-mod--sug" : ""}`}>
                <input type="checkbox" name="modul" value={m.key} checked={picked.includes(m.key)} onChange={() => toggle(m.key)} />
                <i aria-hidden="true">
                  <Check />
                </i>
                <span>
                  {m.name}
                  {suggest.includes(m.key) && <small>{t.suggested}</small>}
                </span>
                <em>{SIZE_LABEL[m.size]}</em>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="fl-ap-cfg-sum">
        <div className="fl-ap-cfg-pack" aria-live="polite">
          <span className="fl-ap-cfg-count">{chosenLabel(picked.length)}</span>
          <b className="fl-ap-cfg-name">{pack.name}</b>
          <b className="fl-ap-cfg-price">{pack.price}</b>
          <span className="fl-ap-cfg-alt">{pack.alt}</span>
          <span className="fl-ap-cfg-zero">{t.noDeposit}</span>
        </div>
        <div className="fl-ap-cfg-fields">
          {status === "blad" && (
            <div className="fl-form-err" role="alert">
              {t.error}
            </div>
          )}
          {status === "limit" && (
            <div className="fl-form-err" role="alert">
              {form.limit}
            </div>
          )}
          <b className="fl-ap-cfg-step">
            <i>3</i>
            {t.steps.contact}
          </b>
          <label>
            {form.name}
            <input name="name" required maxLength={120} autoComplete="given-name" />
          </label>
          <label>
            {form.email}
            <input name="email" type="email" required maxLength={160} autoComplete="email" />
          </label>
          <label>
            <span>
              {form.phone} <small>({form.optional})</small>
            </span>
            <input name="phone" type="tel" inputMode="tel" maxLength={40} autoComplete="tel" placeholder={form.phonePlaceholder} />
          </label>
          <label>
            <span>
              {form.company} <small>({form.optional})</small>
            </span>
            <input name="company" maxLength={160} autoComplete="organization" />
          </label>
          <label>
            <span>
              {t.more} <small>({form.optional})</small>
            </span>
            <textarea name="message" maxLength={4000} rows={3} />
          </label>
          <ChatCarry className="fl-form-note" />
          <button className="fl-btn fl-btn--lime fl-btn--lg" type="submit">
            {t.submit}
            <Arrow />
          </button>
          <p className="fl-form-note">{t.note}</p>
          <p className="fl-form-note">
            {form.noteStart}
            {form.noteEnd} <a href="/polityka-prywatnosci">{form.privacy}</a>.
          </p>
        </div>
      </div>
    </form>
  );
}
