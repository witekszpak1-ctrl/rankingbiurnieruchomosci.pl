/** Start serwera: klucze API wpisane w panelu operatora trafiają do pamięci, zanim przyjdzie pierwsze zapytanie, i rusza analiza bazy firm. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { loadSettings } = await import("./lib/settings");
    await loadSettings(true).catch(() => {});
    // Analiza hurtowa bazy firm wznawia się po restarcie sama (po chwili, żeby serwer zdążył wstać).
    const { ensureBulkRunning } = await import("./lib/baza-analiza");
    setTimeout(() => ensureBulkRunning(), 20_000).unref?.();
  }
}
