import Link from "next/link";

import { Card, Checklist, DataTable, EmptyState, Pill } from "@/components/ui/ui";
import { StageName } from "@/components/automat/StageName";
import { PortalTag } from "@/components/ui/PortalTag";
import { formatInt } from "@/lib/chart";
import { MIGRATION_0009_HINT, loadAutomatData } from "@/lib/automat-repo";
import { ageHours, formatAge, runTone, RUN_STATUS_LABEL } from "@/lib/master";
import { MIGRATION_HINT, safely } from "@/lib/master-repo";
import { buildAutomatAlerts, buildScheduleRows, buildTimeline, nowSentence, runSentence, runWhere, type AutomatInput } from "@/lib/automat-status";
import { loadRunItems, RUN_ITEM_STAGES } from "@/lib/run-items";
import { formatWhen } from "@/lib/schedule";
import { stageLabel } from "@/lib/stages";

/** Karta "Co się dzieje teraz": co trwa, kiedy ostatnio co się wydarzyło, co czeka, alerty, harmonogram i oś ostatniej doby. `scope` = slug branży albo null dla całości. */
export async function AutomatCard({ scope }: { scope: string | null }) {
  const res = await safely(() => loadAutomatData(scope));
  if (!res.ok) {
    return (
      <Card title="Co się dzieje teraz" sub="Robot, opisy i harmonogram">
        <EmptyState icon="alert" title="Brak danych robota">{MIGRATION_HINT}</EmptyState>
      </Card>
    );
  }
  const d = res.value;
  const now = new Date();
  const input: AutomatInput = { now, scope, running: d.running, lastPerStage: d.lastPerStage, recent: d.recent, failed24h: d.failed24h, queue: d.queue, domainsToProbe: d.domainsToProbe, domainsToVerify: d.domainsToVerify, lastMeasuredAt: d.lastMeasuredAt, verticalNames: d.verticalNames };
  const alerts = buildAutomatAlerts(input);
  const timeline = buildTimeline(input);
  const schedule = buildScheduleRows(input);
  const q = d.queue;
  const lastRows = [...d.lastPerStage].sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
  const itemsRes = await safely(() => loadRunItems(lastRows));
  const items = itemsRes.ok ? itemsRes.value : {};

  return (
    <Card title="Co się dzieje teraz" sub={scope ? "Robot i opisy tej branży" : "Robot i opisy wszystkich branż"}>
      <p style={{ margin: "0 0 12px" }}><strong>Teraz:</strong> {nowSentence(input)}</p>

      {alerts.length ? (
        <Checklist mode="attention" items={alerts.map((a) => ({ key: a.key, title: a.text, tone: a.tone }))} />
      ) : (
        <p className="muted small">Nic nie wymaga uwagi: robot i opisy działają na czas.</p>
      )}

      {d.running.length ? (
        <>
          <h3 className="sec">Trwa teraz</h3>
          <DataTable
            columns={[
              { header: "Krok", cell: (r: (typeof d.running)[number]) => <StageName stage={r.stage} /> },
              ...(scope === null ? [{ header: "Branża", cell: (r: (typeof d.running)[number]) => runWhere(r, d.verticalNames) }] : []),
              { header: "Od kiedy", cell: (r: (typeof d.running)[number]) => `${formatWhen(r.startedAt, now)} (${formatAge(ageHours(r.startedAt, now)).replace(" temu", "")})` },
            ]}
            rows={d.running}
            rowKey={(r) => r.id}
          />
        </>
      ) : null}

      <h3 className="sec">Co czeka</h3>
      <ul className="small" style={{ margin: "0 0 8px", paddingLeft: 18 }}>
        <li title="Domeny, których strony robot jeszcze nie otworzył.">Strony do sprawdzenia, czy to firma: <strong>{formatInt(d.domainsToProbe)}</strong></li>
        <li title="Strony firm, które czekają na sprawdzenie w rejestrach KRS i VAT.">Firmy do weryfikacji w rejestrach: <strong>{formatInt(d.domainsToVerify)}</strong></li>
        {q ? (
          <>
            <li title="Paczki danych przygotowane dla Claude, z których jeszcze nie powstał opis.">Firmy czekające na opis (przygotowane dane): <strong>{formatInt(q.describePending)}</strong>{q.describeClaimed ? `, w pracy: ${formatInt(q.describeClaimed)}` : ""}</li>
            <li>Opisy napisane w ostatniej dobie: <strong>{formatInt(q.described24h)}</strong>, łącznie: {formatInt(q.describedTotal)}. Ostatni opis: <strong>{q.lastDescribedAt ? `${formatWhen(q.lastDescribedAt, now)} (${formatAge(ageHours(q.lastDescribedAt, now))})` : "brak"}</strong></li>
          </>
        ) : null}
      </ul>
      {d.queueMissing ? <p className="muted small">{MIGRATION_0009_HINT}</p> : null}

      <h3 className="sec">Harmonogram: kiedy co się uruchamia</h3>
      <DataTable
        columns={[
          { header: "Krok i termin", cell: (s: (typeof schedule)[number]) => <span title={s.what}>{s.label}<br /><span className="muted small">{s.when}</span></span> },
          { header: "Ile na przebieg", cell: (s) => <span className="small">{s.limit}</span> },
          { header: "Ostatnio", cell: (s) => <span className="small">{s.lastText}</span> },
          { header: "Następne", cell: (s) => <strong>{s.nextText}</strong> },
        ]}
        rows={schedule}
        rowKey={(s) => s.key}
      />
      <p className="note">Godziny w czasie tajskim. Zadania robota działają na naszym serwerze, opisy pisze Claude.</p>

      <h3 className="sec">Ostatni przebieg każdego kroku</h3>
      <DataTable
        columns={[
          { header: "Krok", cell: (r: (typeof lastRows)[number]) => <strong><StageName stage={r.stage} /></strong> },
          { header: "Portal", cell: (r) => (r.stage === "claude_session" ? <PortalTag slug="inne" name="wszystkie" /> : <PortalTag slug={r.vertical ?? "nieruchomosci"} name={runWhere(r, d.verticalNames)} />) },
          { header: "Status", cell: (r) => <Pill tone={runTone(r.status)} dot>{RUN_STATUS_LABEL[r.status] ?? r.status}</Pill> },
          { header: "Kiedy", cell: (r) => formatWhen(r.startedAt, now) },
          { header: "Wynik", cell: (r) => <span className="small">{runSentence(r, now).replace(`${stageLabel(r.stage)}: `, "")}</span> },
          { header: "Domeny", cell: (r) => {
            const it = items[r.id];
            if (!it) return <span className="muted small">{RUN_ITEM_STAGES.includes(r.stage) ? "nic nowego" : "-"}</span>;
            return (
              <span className="hosts">
                {it.hosts.map((h) => <span key={h} className="host">{h}</span>)}
                {it.total > it.hosts.length ? <span className="host more">i jeszcze {formatInt(it.total - it.hosts.length)}</span> : null}
              </span>
            );
          } },
        ]}
        rows={lastRows}
        rowKey={(r) => r.stage}
        rowClass={(r) => (r.status === "failed" ? "row-bad" : r.status === "running" ? "row-warn" : undefined)}
        empty="Robot nie zapisał jeszcze żadnego przebiegu."
      />

      <h3 className="sec">Ostatnie 24 godziny</h3>
      {timeline.length ? (
        <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
          {timeline.map((t, i) => (
            <li key={i}><span className="muted">{formatWhen(t.at, now)}</span> - {t.text}</li>
          ))}
        </ul>
      ) : (
        <p className="muted small">W ostatniej dobie robot nie zapisał żadnego przebiegu.</p>
      )}
      <p className="note"><Link href="/admin/robot">Wszystkie przebiegi robota</Link></p>
    </Card>
  );
}
