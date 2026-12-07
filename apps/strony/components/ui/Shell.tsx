import { BRAND } from "@/lib/landing";
import { Logo } from "../Logo";
import "./ui.css";

/** Ramka naszych stron poza landingiem: pasek z marką i miejsce na przyciski po prawej. */
export function Shell({ children, right, narrow }: { children: React.ReactNode; right?: React.ReactNode; narrow?: boolean }) {
  return (
    <div className="ui">
      <header className="ui-top">
        <div className="ui-top-in">
          <a className="ui-brand" href="/" aria-label={`${BRAND.name}, strona główna`}>
            <Logo height={28} />
          </a>
          {right && <div className="ui-top-right">{right}</div>}
        </div>
      </header>
      <main className={narrow ? "ui-narrow" : "ui-wrap"}>{children}</main>
    </div>
  );
}

/** Tekst z *gwiazdkami* jako wyróżnienie gradientem (jak na landingu). */
export function Em({ text }: { text: string }) {
  const parts = text.split(/\*([^*]+)\*/g);
  return <>{parts.map((p, i) => (i % 2 ? <em key={i}>{p}</em> : p))}</>;
}

export function LogoutButton({ back = "/logowanie" }: { back?: string }) {
  return (
    <form action="/api/wyloguj" method="post">
      <input type="hidden" name="back" value={back} />
      <button className="ui-btn-o" type="submit">
        Wyloguj
      </button>
    </form>
  );
}
