"use client";

import { useState, type CSSProperties } from "react";

import { Icon } from "@/components/ui/Icon";

export type CalcPlan = { id: string; name: string; priceGrosze: number; pricePrefix: string };

/** "59,80 zł" albo "1 794 zł" (grosze tylko, gdy są). */
function zl(grosze: number): string {
  const whole = Math.floor(grosze / 100);
  const rest = grosze % 100;
  const txt = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${txt}${rest ? `,${String(rest).padStart(2, "0")}` : ""} zł`;
}

/**
 * Kalkulator prowizji partnera: liczba poleconych firm x cena pakietu x stawka. Ceny i stawka przychodzą z bazy
 * (pakiety i warunki programu), tu jest tylko mnożenie. Kwoty netto, przy założeniu, że klienci płacą co miesiąc.
 */
export function EarningsCalc({ plans, pct }: { plans: CalcPlan[]; pct: number }) {
  const [n, setN] = useState(10);
  const [planId, setPlanId] = useState(plans.find((p) => p.id === "growth")?.id ?? plans[0]?.id ?? "");
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  if (!plan) return null;
  const perClient = Math.round((plan.priceGrosze * pct) / 100);
  const monthly = perClient * n;
  return (
    <div className="calc">
      <div className="calc-h">
        <span className="calc-ico">
          <Icon name="wallet" size={20} />
        </span>
        <span>
          <b>Policz swoją prowizję</b>
          <small>Kwoty netto, gdy poleceni klienci płacą co miesiąc</small>
        </span>
      </div>
      <div className="calc-plans" role="radiogroup" aria-label="Pakiet poleconych firm">
        {plans.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={p.id === plan.id}
            className={`calc-plan${p.id === plan.id ? " on" : ""}`}
            onClick={() => setPlanId(p.id)}
          >
            <b>{p.name}</b>
            <small>
              {p.pricePrefix}
              {zl(p.priceGrosze)} / mies.
            </small>
          </button>
        ))}
      </div>
      <label className="calc-range">
        <span>
          Liczba poleconych firm <b>{n}</b>
        </span>
        <input
          type="range"
          min={1}
          max={50}
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          style={{ "--p": `${((n - 1) / 49) * 100}%` } as CSSProperties}
        />
      </label>
      <div className="calc-out">
        <div>
          <span>Miesięcznie</span>
          <b>{zl(monthly)}</b>
        </div>
        <div className="dark">
          <span>W rok</span>
          <b>{zl(monthly * 12)}</b>
        </div>
      </div>
      <p className="calc-note">
        {n} x {zl(perClient)} ({pct}% z {plan.pricePrefix ? "co najmniej " : ""}
        {zl(plan.priceGrosze)}). Prowizja trwa, dopóki klient płaci.
      </p>
    </div>
  );
}
