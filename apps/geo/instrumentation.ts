export async function register() {
  // Warunek wokół importów, nie wcześniejszy return: inaczej `next dev` próbuje złożyć moduły Node (poczta) dla edge i pada.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startZgloszeniaMail } = await import("./lib/zgloszenia-mail");
    startZgloszeniaMail();
    const { startPoczta } = await import("./lib/poczta-serwer");
    startPoczta();
  }
}
