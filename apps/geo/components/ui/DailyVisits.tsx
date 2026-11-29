import { LineChart } from "@/components/ui/LineChart";
import { Card, DataTable, EmptyState } from "@/components/ui/ui";
import { formatInt, shortDate } from "@/lib/chart";

type Point = { day: string; human: number; bot: number; visitors: number };

/** Ludzie po dniach (czas tajski): unikalni i odsłony osobno, na wykresach i w tabeli (od najnowszego dnia). */
export function DailyVisits({ series }: { series: Point[] }) {
  const views = series.reduce((s, p) => s + p.human, 0);
  const unique = series.reduce((s, p) => s + p.visitors, 0);
  if (!views) return <Card className="mt-16" title="Ludzie po dniach"><EmptyState icon="eye" title="Brak wejść ludzi w ostatnich 30 dniach" /></Card>;
  return (
    <>
      <div className="g2 mt-16">
        <Card title="Unikalni odwiedzający na dzień" sub={`Ostatnie 30 dni, suma dziennych ${formatInt(unique)}`}>
          <LineChart ariaLabel="Unikalni odwiedzający na dzień w ostatnich 30 dniach" format="int" yLabel="Unikalni" points={series.map((p) => ({ date: p.day, value: p.visitors, title: `${shortDate(p.day)}: ${p.visitors}` }))} />
        </Card>
        <Card title="Odsłony na dzień" sub={`Ostatnie 30 dni, razem ${formatInt(views)}`}>
          <LineChart ariaLabel="Odsłony ludzi na dzień w ostatnich 30 dniach" format="int" yLabel="Odsłony" points={series.map((p) => ({ date: p.day, value: p.human, title: `${shortDate(p.day)}: ${p.human}` }))} />
        </Card>
      </div>
      <Card flush className="mt-16" title="Dzień po dniu" sub="Unikalni i odsłony ludzi, daty w czasie tajskim">
        <DataTable
          columns={[
            { header: "Dzień", cell: (p: Point) => shortDate(p.day) },
            { header: "Unikalni", num: true, cell: (p) => formatInt(p.visitors) },
            { header: "Odsłony", num: true, cell: (p) => formatInt(p.human) },
            { header: "Odsłon na osobę", num: true, cell: (p) => (p.visitors ? (p.human / p.visitors).toFixed(1).replace(".", ",") : "-") },
          ]}
          rows={[...series].reverse()}
          rowKey={(p) => p.day}
          empty="Brak danych."
        />
      </Card>
      <p className="note">Unikalny to osoba liczona raz w danym dniu. Skrót odwiedzającego zmienia się co dobę, więc ta sama osoba w dwa dni liczy się dwa razy.</p>
    </>
  );
}
