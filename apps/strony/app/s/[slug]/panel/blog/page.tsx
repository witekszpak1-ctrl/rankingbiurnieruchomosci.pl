import { postsFor } from "@/lib/knowledge";
import { panelCtx } from "@/lib/panel";

export default async function PanelBlog({ params }: { params: Promise<{ slug: string }> }) {
  const { site, base } = await panelCtx(params);
  const posts = postsFor(site);
  return (
    <>
      <h1>Blog</h1>
      <p className="desc">
        Na start strona ma 3 przykładowe artykuły dla Twojej branży. Są ukryte przed Google, dopóki nie podmienisz ich na własne albo nie zatwierdzisz. Pisanie i edycja przez czat
        dojdą po zakupie.
      </p>
      <div className="box">
        <table className="tbl">
          <thead>
            <tr>
              <th>Artykuł</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {posts.map((p) => (
              <tr key={p.slug}>
                <td>
                  <b>{p.title}</b>
                  <div className="muted">
                    {p.minutes} min czytania · /blog/{p.slug}
                  </div>
                </td>
                <td>
                  <span className="chip chip-amber">Przykładowy</span> <span className="chip">ukryty przed Google</span>
                </td>
                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  <a className="btn-o" href={`${base}/blog/${p.slug}`} target="_blank" rel="noopener">
                    Podgląd
                  </a>{" "}
                  <button className="btn-o" type="button" disabled>
                    Edytuj
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="box">
        <h2>Nowy wpis</h2>
        <p className="hint">Wybierz frazę z zakładki Frazy, a asystent przygotuje szkic wpisu na podstawie Twojej bazy wiedzy. Ty sprawdzasz i publikujesz.</p>
        <button className="btn-p" type="button" disabled>
          Napisz wpis z asystentem
        </button>
      </div>
    </>
  );
}
