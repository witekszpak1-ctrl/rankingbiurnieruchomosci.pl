/** Start serwera: klucze API wpisane w panelu operatora trafiają do pamięci, zanim przyjdzie pierwsze zapytanie. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { loadSettings } = await import("./lib/settings");
    await loadSettings(true).catch(() => {});
  }
}
