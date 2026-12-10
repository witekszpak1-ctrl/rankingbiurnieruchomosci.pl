/** Tekst z bazy wiedzy: linki Markdown [opis](https://...) i pogrubienia **tekst** jako HTML, reszta zwykłym tekstem. */
export function Md({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) => {
        const link = p.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
        if (link)
          return (
            <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer nofollow">
              {link[1]}
            </a>
          );
        const bold = p.match(/^\*\*([^*]+)\*\*$/);
        if (bold) return <b key={i}>{bold[1]}</b>;
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

