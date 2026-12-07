import type { AnalysisStatus, GenStatus, PaymentStatus } from "@/lib/store";

const A: Record<AnalysisStatus, [string, string]> = { czeka: ["czeka", ""], trwa: ["w toku", "ui-pill-info"], gotowa: ["gotowa", "ui-pill-ok"], blad: ["błąd", "ui-pill-bad"] };
const G: Record<GenStatus, [string, string]> = {
  brak: ["bez strony", ""],
  czeka: ["strona: start", "ui-pill-info"],
  trwa: ["strona: w toku", "ui-pill-info"],
  gotowa: ["strona gotowa", "ui-pill-ok"],
  blad: ["strona: błąd", "ui-pill-bad"],
};
const P: Record<PaymentStatus, [string, string]> = { oczekuje: ["czeka na zapłatę", "ui-pill-warn"], oplacona: ["opłacona", "ui-pill-ok"], anulowana: ["anulowana", ""] };

const pill = ([label, cls]: [string, string]) => <span className={`ui-pill ${cls}`}>{label}</span>;
export const statusPill = (s: AnalysisStatus) => pill(A[s]);
export const genPill = (s: GenStatus) => pill(G[s]);
export const payPill = (s: PaymentStatus) => pill(P[s]);
