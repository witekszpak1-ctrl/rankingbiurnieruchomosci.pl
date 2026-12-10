"use client";

import { useState } from "react";
import type { Work, WorkGroup } from "@/lib/realizacje";

/** Siatka realizacji z filtrem (aplikacje, strony 3D, strony). Bez JavaScriptu widać wszystkie karty. */
export function WorkGrid({ works, groups, all, label }: { works: Work[]; groups: { key: WorkGroup; label: string }[]; all: string; label: string }) {
  const [group, setGroup] = useState<WorkGroup | null>(null);
  const shown = groups.filter((g) => works.some((w) => w.group === g.key));
  return (
    <>
      <div className="fl-ap-filter" role="group" aria-label={label}>
        <button type="button" aria-pressed={group === null} onClick={() => setGroup(null)}>
          {all} <small>{works.length}</small>
        </button>
        {shown.map((g) => (
          <button key={g.key} type="button" aria-pressed={group === g.key} onClick={() => setGroup(g.key)}>
            {g.label} <small>{works.filter((w) => w.group === g.key).length}</small>
          </button>
        ))}
      </div>
      <div className="fl-ap-works">
        {works.map((w) => (
          <article key={w.key} className="fl-card fl-card--white fl-card--hover fl-ap-work" hidden={group !== null && w.group !== group}>
            <div className="fl-ap-work-img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {w.single ? (
                <img src={w.img} alt={w.alt} width={w.single.width} height={w.single.height} loading="lazy" decoding="async" />
              ) : (
                <img src={w.img.replace(".webp", "-1280.webp")} srcSet={`${w.img.replace(".webp", "-1280.webp")} 1280w, ${w.img} 2560w`} sizes="(max-width: 760px) 94vw, 400px" alt={w.alt} width={2560} height={1600} loading="lazy" decoding="async" />
              )}
              {w.badge && <span className="fl-tag">{w.badge}</span>}
            </div>
            <div className="fl-ap-work-txt">
              <span className="fl-eyebrow">{groups.find((g) => g.key === w.group)?.label}</span>
              <h2 className="fl-h3">{w.name}</h2>
              <p>{w.text}</p>
              {w.link && (
                <a className="fl-link" href={w.link.href} {...(w.link.external ? { target: "_blank", rel: "noopener" } : {})}>
                  {w.link.label}
                  <span aria-hidden="true"> →</span>
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
