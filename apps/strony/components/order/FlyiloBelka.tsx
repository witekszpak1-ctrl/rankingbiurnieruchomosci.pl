/** Belka flyilo na dole strony przygotowanej dla firmy (Witek 9.12.2026): logo, "Ta strona może być Twoja", Napisz do nas, portfolio. */
export function FlyiloBelka() {
  return (
    <section className="fzb" aria-label="Strona przygotowana przez flyilo">
      <div className="fzb-in">
        <div>
          <a className="fzb-logo" href="/" aria-label="flyilo - strona główna">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/flyilo-logo-white.svg" alt="flyilo" width={130} height={34} />
          </a>
          <h2>
            Ta strona może być <span>Twoja</span>
          </h2>
          <p>Przygotowaliśmy ją z treści i ofert z Twojej obecnej strony. Poprawimy ją według Twoich uwag i opublikujemy na Twojej domenie.</p>
        </div>
        <div>
          <div className="fzb-cta">
            <a className="fzb-a" href="#zamow">
              Napisz do nas
            </a>
            <a className="fzb-b" href="/#przyklady" target="_blank" rel="noopener">
              Zobacz nasze portfolio
            </a>
          </div>
          <small>Płacisz, gdy strona Ci się spodoba.</small>
        </div>
      </div>
    </section>
  );
}
