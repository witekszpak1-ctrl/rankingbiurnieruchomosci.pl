/** Start serwera: klucze API wpisane w panelu operatora trafiają do pamięci, zanim przyjdzie pierwsze zapytanie. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { loadSettings } = await import("./lib/settings");
    await loadSettings(true).catch(() => {});
    // Poczta przychodząca (odpowiedzi firm): pobieranie ze skrzynki co 5 minut, tylko do odczytu.
    const { startInboxTimer } = await import("./lib/poczta-odbior");
    startInboxTimer();
    // Analiza bazy firm nie rusza sama (decyzja Witka 7.12): tylko po kliknięciu w panelu /admin/baza.
  }
}
