"use client";

import { useEffect, useRef, useState } from "react";

const MAX = 5;
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_W = 1400;
const MAX_H = 4200;

/** Zmniejsza zrzut do rozsądnej wielkości (JPG), żeby szybko się wysłał. Gdy się nie da, zostawia oryginał. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || typeof createImageBitmap !== "function") return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, MAX_W / bmp.width, MAX_H / bmp.height);
    if (k === 1 && file.size < 700_000 && /^image\/(jpeg|png|webp)$/.test(file.type)) {
      bmp.close();
      return file;
    }
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * k));
    c.height = Math.max(1, Math.round(bmp.height * k));
    const ctx = c.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.82));
    if (!blob || (blob.size >= file.size && /^image\/(jpeg|png|webp)$/.test(file.type))) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "zrzut"}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

type Item = { file: File; url: string };

/**
 * Pole "Strony, które Ci się podobają": do 5 zrzutów ekranu (wybór z dysku, przeciągnięcie albo wklejenie Ctrl+V / Cmd+V).
 * Pliki trafiają do zwykłego pola formularza o nazwie "wzory", więc formularz działa też bez JavaScriptu (wtedy bez podglądu).
 */
export default function ShotsPicker({ name = "wzory", saved = 0 }: { name?: string; saved?: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [over, setOver] = useState(false);
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;

  // Pliki w polu formularza zawsze takie jak na liście podglądu.
  const sync = (list: Item[]) => {
    const el = input.current;
    if (!el || typeof DataTransfer === "undefined") return;
    const dt = new DataTransfer();
    for (const x of list) dt.items.add(x.file);
    el.files = dt.files;
  };

  const add = async (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length < files.length) setNote("Dodaj obrazki (zrzuty ekranu), inne pliki pomijamy.");
    else setNote("");
    const room = MAX - itemsRef.current.length;
    if (room <= 0) return setNote(`Możesz dodać najwyżej ${MAX} zrzutów.`);
    if (images.length > room) setNote(`Dodaliśmy ${room} z ${images.length}, bo limit to ${MAX} zrzutów.`);
    setBusy(true);
    const ready = await Promise.all(images.slice(0, room).map(shrink));
    setBusy(false);
    const ok = ready.filter((f) => f.size <= MAX_BYTES);
    if (ok.length < ready.length) setNote("Któryś plik jest za duży (najwyżej 4 MB), pominęliśmy go.");
    const next = [...itemsRef.current, ...ok.map((file) => ({ file, url: URL.createObjectURL(file) }))];
    setItems(next);
    sync(next);
  };

  const remove = (i: number) => {
    const next = items.filter((_, j) => j !== i);
    URL.revokeObjectURL(items[i].url);
    setItems(next);
    sync(next);
    setNote("");
  };

  // Wklejenie zrzutu ze schowka w dowolnym miejscu formularza.
  useEffect(() => {
    const form = input.current?.closest("form");
    if (!form) return;
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
      if (!files.length) return;
      e.preventDefault();
      void add(files);
    };
    form.addEventListener("paste", onPaste);
    return () => form.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => itemsRef.current.forEach((x) => URL.revokeObjectURL(x.url)), []);

  return (
    <div className="ui-shots">
      <div
        className={`ui-shots-drop${over ? " is-over" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void add(Array.from(e.dataTransfer.files));
        }}
      >
        <input
          ref={input}
          id="ui-shots-input"
          className="ui-shots-input"
          type="file"
          name={name}
          accept="image/png,image/jpeg,image/webp,image/*"
          multiple
          onChange={(e) => {
            const picked = Array.from(e.currentTarget.files ?? []);
            // Wybór z okna zastępuje pliki w polu, więc dokładamy je do listy i odtwarzamy pole z całej listy.
            sync(itemsRef.current);
            void add(picked);
          }}
        />
        <label htmlFor="ui-shots-input" className="ui-shots-btn">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>
            <b>Dodaj zrzuty ekranu</b>
            <small>Przeciągnij tutaj, wybierz z dysku albo wklej (Ctrl+V). Do {MAX} obrazków.</small>
          </span>
        </label>
      </div>
      {busy && <p className="ui-small">Przygotowujemy zrzuty...</p>}
      {note && <p className="ui-small ui-shots-note">{note}</p>}
      {items.length > 0 && (
        <ul className="ui-shots-list">
          {items.map((x, i) => (
            <li key={x.url}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.url} alt={`Zrzut ${i + 1}`} />
              <button type="button" onClick={() => remove(i)} aria-label={`Usuń zrzut ${i + 1}`}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {saved > 0 && items.length === 0 && <p className="ui-small">Masz już dodane zrzuty ({saved}). Nowe zastąpią poprzednie.</p>}
    </div>
  );
}
