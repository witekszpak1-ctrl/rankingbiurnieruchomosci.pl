import ChatBox from "@/components/chat/ChatBox";
import { aiEnabled, CHAT_MODEL } from "@/lib/chat";
import { panelCtx } from "@/lib/panel";

export default async function Asystent({ params }: { params: Promise<{ slug: string }> }) {
  const { site, base } = await panelCtx(params);
  return (
    <>
      <h1>Asystent AI</h1>
      <p className="desc">
        Wewnętrzny czat dla Ciebie i pracowników. Zna treść strony, artykuły i pliki z bazy wiedzy. Pomoże odpowiedzieć klientowi, napisać opis usługi albo wpis na bloga.
      </p>
      <div className="status-line">
        <span className={`status-dot${aiEnabled() ? " on" : ""}`} />
        {aiEnabled() ? `Model: ${CHAT_MODEL}` : "Tryb bez AI: brak klucza API na serwerze, asystent pokazuje pasujące fragmenty bazy wiedzy"}
      </div>
      <div className="pn-chat">
        <ChatBox
          slug={site.slug}
          base={base}
          mode="internal"
          intro="Cześć! O co chcesz zapytać? Mogę sprawdzić, co jest na stronie, albo przygotować szkic tekstu."
          placeholder="Np. napisz odpowiedź na zapytanie o wycenę mieszkania"
          suggestions={[
            "Jakie usługi mamy opisane na stronie?",
            "Napisz odpowiedź na zapytanie o wycenę mieszkania",
            "Czego brakuje na stronie, żeby łapała więcej zapytań?",
            "Zaproponuj trzy tematy na kolejne wpisy na bloga",
          ]}
        />
      </div>
    </>
  );
}
