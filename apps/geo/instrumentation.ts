export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startZgloszeniaMail } = await import("./lib/zgloszenia-mail");
  startZgloszeniaMail();
  const { startPoczta } = await import("./lib/poczta-serwer");
  startPoczta();
}
