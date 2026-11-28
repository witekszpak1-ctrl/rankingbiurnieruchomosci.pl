import { isKnownStage, stageHint, stageLabel } from "@/lib/stages";

/** Etap robota po ludzku: czytelna nazwa, a po najechaniu (i w tekście dla czytników) jednozdaniowe wyjaśnienie. Nieznany etap = surowa nazwa. */
export function StageName({ stage, showRaw = false }: { stage: string; showRaw?: boolean }) {
  const hint = stageHint(stage);
  return (
    <span title={hint || undefined}>
      {stageLabel(stage)}
      {hint ? <span className="t-hint" tabIndex={0} role="note" aria-label={`${stageLabel(stage)}: ${hint}`} title={hint} style={{ marginLeft: 6 }}>?</span> : null}
      {showRaw && isKnownStage(stage) ? <span className="muted small"> ({stage})</span> : null}
    </span>
  );
}
