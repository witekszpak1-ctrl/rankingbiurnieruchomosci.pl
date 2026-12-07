/** Prosty markdown artykułów: "## nagłówek", listy "- punkt" i akapity. Bez bibliotek i bez HTML z zewnątrz. */
export function Prose({ body }: { body: string }) {
  const blocks = body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const out: React.ReactNode[] = [];
  blocks.forEach((blk, i) => {
    const lines = blk.split("\n");
    if (lines[0].startsWith("## ")) {
      out.push(<h2 key={`h${i}`}>{lines[0].slice(3)}</h2>);
      const rest = lines.slice(1).join("\n").trim();
      if (rest) out.push(<p key={`hp${i}`}>{rest}</p>);
      return;
    }
    if (lines.every((l) => l.startsWith("- "))) {
      out.push(
        <ul key={`u${i}`}>
          {lines.map((l) => (
            <li key={l}>{l.slice(2)}</li>
          ))}
        </ul>,
      );
      return;
    }
    const firstList = lines.findIndex((l) => l.startsWith("- "));
    if (firstList > 0 && lines.slice(firstList).every((l) => l.startsWith("- "))) {
      out.push(<p key={`p${i}`}>{lines.slice(0, firstList).join(" ")}</p>);
      out.push(
        <ul key={`ul${i}`}>
          {lines.slice(firstList).map((l) => (
            <li key={l}>{l.slice(2)}</li>
          ))}
        </ul>,
      );
      return;
    }
    out.push(<p key={`p${i}`}>{lines.join(" ")}</p>);
  });
  return <div className="prose">{out}</div>;
}
