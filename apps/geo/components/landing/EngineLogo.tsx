import { useId, type ReactNode } from "react";

/**
 * Znaki asystentów AI, których odpowiedzi mierzymy (strona główna AI Stats). Rysunki uproszczone, w SVG, bez plików z zewnątrz.
 * Nazwy i znaki należą do ich właścicieli; pokazujemy je tylko po to, żeby wskazać, który asystent odpowiadał.
 */

export type EngineKey = "chatgpt" | "gemini" | "claude" | "google_ai_mode" | "google_ai_overview" | "bing_ai_mode" | "perplexity";

export type EngineInfo = { key: EngineKey; name: string; maker: string; soon?: boolean };

/** Kolejność jak w pomiarach (robot geo-ranking: ChatGPT, Claude, Gemini, Google AI Mode i AI Overview, Bing AI). */
export const ENGINE_LIST: EngineInfo[] = [
  { key: "chatgpt", name: "ChatGPT", maker: "OpenAI" },
  { key: "gemini", name: "Gemini", maker: "Google" },
  { key: "claude", name: "Claude", maker: "Anthropic" },
  { key: "google_ai_mode", name: "AI Mode", maker: "Google" },
  { key: "google_ai_overview", name: "AI Overview", maker: "Google" },
  { key: "bing_ai_mode", name: "Bing AI", maker: "Microsoft" },
  { key: "perplexity", name: "Perplexity", maker: "Perplexity", soon: true },
];

export const ENGINE_NAME: Record<string, string> = {
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  claude: "Claude",
  google_ai_mode: "Google AI Mode",
  google_ai_overview: "Google AI Overview",
  bing_ai_mode: "Bing AI",
  perplexity: "Perplexity",
  copilot: "Copilot",
};

export function isEngineKey(v: string): v is EngineKey {
  return ENGINE_LIST.some((e) => e.key === v);
}

const OPENAI =
  "M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z";

const GEMINI = "M12 24A14.3 14.3 0 0 0 0 12 14.3 14.3 0 0 0 12 0a14.3 14.3 0 0 0 12 12 14.3 14.3 0 0 0-12 12";

const PERPLEXITY =
  "M22.3977 7.0896h-2.3106V.0676l-7.5094 6.3542V.1577h-1.1554v6.1966L4.4904 0v7.0896H1.6023v10.3976h2.8882V24l6.932-6.1622v6.0045h1.1554v-6.0782l6.9318 6.1622v-6.4384h2.8882V7.0896zm-3.4657-4.531v4.531h-5.355l5.355-4.531zm-13.2862.0676 4.8691 4.4634H5.6458V2.6262zM2.7576 16.332V8.245h7.8476l-6.1149 6.1147v1.9723H2.7576zm2.8882 5.0404v-3.8852h.0001v-2.6488l5.7763-5.7764v7.0111l-5.7764 5.2993zm12.7086.0248-5.7766-5.1509V9.0618l5.7766 5.7766v6.5588zm2.8882-5.0652h-1.733v-1.9723L13.3948 8.245h7.8478v8.087z";

/** Promienie znaku Claude: kąt (stopnie) i długość od środka. */
const CLAUDE_RAYS: [number, number][] = [
  [0, 10.4], [31, 8.2], [58, 10.6], [92, 7.9], [118, 10.1], [151, 8.6],
  [180, 10.5], [208, 8.0], [241, 10.2], [271, 8.7], [299, 10.6], [331, 8.1],
];

function GoogleG() {
  return (
    <>
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </>
  );
}

export function EngineLogo({ engine, size = 24, title }: { engine: string; size?: number; title?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  let body: ReactNode;
  switch (engine) {
    case "chatgpt":
      body = <path fill="#0d0d0d" d={OPENAI} />;
      break;
    case "gemini":
      body = (
        <>
          <defs>
            <linearGradient id={`gm-${uid}`} x1="3" y1="21" x2="21" y2="3" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#4796E3" />
              <stop offset="0.55" stopColor="#9177C7" />
              <stop offset="1" stopColor="#CA6673" />
            </linearGradient>
          </defs>
          <path fill={`url(#gm-${uid})`} d={GEMINI} />
        </>
      );
      break;
    case "claude":
      body = (
        <g stroke="#D97757" strokeWidth="2.25" strokeLinecap="round">
          {CLAUDE_RAYS.map(([deg, len]) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const x = 12 + Math.cos(rad) * len;
            const y = 12 + Math.sin(rad) * len;
            return <line key={deg} x1="12" y1="12" x2={x.toFixed(2)} y2={y.toFixed(2)} />;
          })}
        </g>
      );
      break;
    case "google_ai_mode":
    case "google_ai_overview":
      body = <GoogleG />;
      break;
    case "bing_ai_mode":
    case "copilot":
      body = (
        <>
          <defs>
            <linearGradient id={`bg-${uid}`} x1="5" y1="2" x2="19" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#37BDFF" />
              <stop offset="0.5" stopColor="#2B7BF4" />
              <stop offset="1" stopColor="#3A3FD8" />
            </linearGradient>
          </defs>
          <path fill={`url(#bg-${uid})`} d="M5.6 1.6l3.9 1.37v13.8l6.06-3.5-2.97-1.39-1.87-4.66 9.08 3.19v4.88L9.53 22.4 5.6 20.2z" />
        </>
      );
      break;
    case "perplexity":
      body = <path fill="#1f7f8c" d={PERPLEXITY} />;
      break;
    default:
      body = <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />;
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      className="engine-logo"
    >
      {body}
    </svg>
  );
}
