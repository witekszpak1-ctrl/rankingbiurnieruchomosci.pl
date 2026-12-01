import type { ReactNode } from "react";

import { ENGINE_LIST, EngineLogo } from "@/components/landing/EngineLogo";
import { Icon, LogoMark, type IconName } from "@/components/ui/Icon";

/** Elementy formularzy stron publicznych AI Stats: pole z ikoną, zgoda, układ stron logowania i rejestracji. */

export function Field({ label, icon, hint, optional, children }: { label: string; icon?: IconName; hint?: ReactNode; optional?: boolean; children: ReactNode }) {
  return (
    <label className="fx">
      <span className="fx-l">
        {label}
        {optional ? <em>opcjonalnie</em> : null}
      </span>
      <span className={`fx-in${icon ? "" : " no-ico"}`}>
        {icon ? <Icon name={icon} size={18} /> : null}
        {children}
      </span>
      {hint ? <span className="fx-h">{hint}</span> : null}
    </label>
  );
}

export function CheckField({ name, required, children }: { name: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="fx-check">
      <input name={name} type="checkbox" required={required} />
      <span className="fx-box" aria-hidden="true">
        <Icon name="check" size={13} strokeWidth={3} />
      </span>
      <span className="fx-ct">{children}</span>
    </label>
  );
}

export type AuthPoint = { icon: IconName; title: string; text: string };

/** Strona z formularzem: po lewej opis i korzyści na pastelowym tle, po prawej karta z formularzem. */
export function AuthShell({
  eyebrow,
  grad,
  title,
  lead,
  points,
  extra,
  children,
}: {
  eyebrow: string;
  grad: string;
  title: string;
  lead: ReactNode;
  points: AuthPoint[];
  extra?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="au">
      <div className="au-bg" aria-hidden="true">
        <svg className="au-lines" viewBox="0 0 600 600" fill="none">
          <circle cx="430" cy="250" r="210" />
          <rect x="250" y="70" width="300" height="300" />
          <line x1="180" y1="20" x2="600" y2="440" />
        </svg>
      </div>
      <div className="wrap au-grid">
        <div className="au-copy">
          <span className="lp-eyebrow">{eyebrow}</span>
          <h1 className="au-h1">
            <span className="grad">{grad}</span>
            <span>{title}</span>
          </h1>
          <p className="au-lead">{lead}</p>
          <ul className="au-points">
            {points.map((p) => (
              <li key={p.title} className="hv">
                <span className="au-ico">
                  <Icon name={p.icon} size={20} />
                </span>
                <span>
                  <b>{p.title}</b>
                  <span>{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
          {extra}
        </div>
        <div className="au-card">{children}</div>
      </div>
    </main>
  );
}

/** Pasek ze znakami asystentów AI pod listą korzyści. */
export function EngineStrip({ label = "Mierzymy odpowiedzi" }: { label?: string }) {
  return (
    <div className="au-engines">
      <LogoMark size={34} />
      <span className="au-engines-t">{label}</span>
      <span className="au-engines-row">
        {ENGINE_LIST.filter((e) => !e.soon).map((e) => (
          <span key={e.key} title={e.name}>
            <EngineLogo engine={e.key} size={18} title={e.name} />
          </span>
        ))}
      </span>
    </div>
  );
}

export function CardHead({ title, sub }: { title: string; sub: ReactNode }) {
  return (
    <div className="au-card-h">
      <h2>{title}</h2>
      <p>{sub}</p>
    </div>
  );
}
