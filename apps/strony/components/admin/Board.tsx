"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

export type BoardCol = { id: string; label: string; hint?: string; color: string };
export type BoardCard = { id: string; col: string; node: React.ReactNode };

/**
 * Tablica Kanban panelu operatora. Kartę przeciąga się między kolumnami; zmiana zapisuje się od razu
 * (POST JSON na endpoint), a w razie błędu karta wraca na miejsce. Bez myszy etap zmienia się na karcie klienta.
 */
export function Board({ cols, cards, endpoint, field, empty, fill }: { cols: BoardCol[]; cards: BoardCard[]; endpoint: string; field: string; empty?: string; fill?: boolean }) {
  const router = useRouter();
  const sig = cards.map((c) => `${c.id}:${c.col}`).join("|");
  const initial = useMemo(() => Object.fromEntries(cards.map((c) => [c.id, c.col])), [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const [place, setPlace] = useState<Record<string, string>>(initial);
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => setPlace(initial), [initial]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  async function move(id: string, col: string) {
    const from = place[id];
    if (!from || from === col) return;
    setPlace((p) => ({ ...p, [id]: col }));
    setSaving(id);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ id, [field]: col }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setToast({ ok: true, text: `Przeniesiono do: ${cols.find((c) => c.id === col)?.label ?? col}` });
      router.refresh();
    } catch {
      setPlace((p) => ({ ...p, [id]: from }));
      setToast({ ok: false, text: "Nie udało się zapisać. Spróbuj jeszcze raz." });
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className={`kb${fill ? " kb-fill" : ""}`} onDragEnd={() => (setDrag(null), setOver(null))}>
      {cols.map((col) => {
        const list = cards.filter((c) => place[c.id] === col.id);
        return (
          <section
            key={col.id}
            className={`kb-col${over === col.id && drag && place[drag] !== col.id ? " over" : ""}`}
            style={{ "--tc": col.color } as React.CSSProperties}
            onDragOver={(e) => {
              if (!drag) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (over !== col.id) setOver(col.id);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              const id = drag ?? e.dataTransfer.getData("text/plain");
              setDrag(null);
              setOver(null);
              if (id) void move(id, col.id);
            }}
            aria-label={`${col.label}: ${list.length}`}
          >
            <header className="kb-head" title={col.hint}>
              <i />
              <b>{col.label}</b>
              <span>{list.length}</span>
            </header>
            {col.hint && <p className="kb-hint">{col.hint}</p>}
            <div className="kb-list">
              {list.map((c) => (
                <article
                  key={c.id}
                  className={`kb-card${drag === c.id ? " dragging" : ""}${saving === c.id ? " saving" : ""}`}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", c.id);
                    setDrag(c.id);
                  }}
                >
                  {c.node}
                </article>
              ))}
              {!list.length && <div className="kb-empty">{drag ? "Upuść tutaj" : (empty ?? "Pusto")}</div>}
            </div>
          </section>
        );
      })}
      {toast && (
        <div className={`kb-toast${toast.ok ? "" : " bad"}`} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
}
