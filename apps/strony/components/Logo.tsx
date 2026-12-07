/**
 * Logo flyilo: ikona terminala „>_” w zaokrąglonym kwadracie i napis „flyilo” (JetBrains Mono ExtraBold, licencja OFL,
 * zamieniony na krzywe, więc nie trzeba ładować fontu). Kolor bierze z currentColor: czarne na jasnym tle, białe na ciemnym.
 * Pliki do pobrania i favicon: public/brand/.
 */

const W = 182;
const WORDMARK = "M71.08 35.1L71.08 23.64L66.3 23.64L66.3 19.22L71.08 19.22L71.08 16.77Q71.08 14.24 72.8 12.72Q74.52 11.2 77.3 11.2L82.57 11.2L82.57 15.46L77.46 15.46Q76.81 15.46 76.4 15.87Q75.99 16.27 75.99 16.93L75.99 19.22L82.57 19.22L82.57 23.64L75.99 23.64L75.99 35.1ZM97.11 35.1Q95.21 35.1 93.77 34.3Q92.33 33.5 91.53 32.06Q90.72 30.61 90.72 28.72L90.72 15.62L85.16 15.62L85.16 11.2L95.63 11.2L95.63 28.72Q95.63 29.6 96.18 30.14Q96.72 30.68 97.6 30.68L102.84 30.68L102.84 35.1ZM109.12 40.99L111.58 34.22L104.83 17.09L110.17 17.09L112.89 24.95Q113.18 25.83 113.49 27.1Q113.81 28.36 113.97 29.14Q114.13 28.36 114.44 27.1Q114.75 25.83 115.05 24.95L117.67 17.09L122.78 17.09L114.26 40.99ZM125.92 35.1L125.92 30.65L132.14 30.65L132.14 21.51L126.74 21.51L126.74 17.09L136.72 17.09L136.72 30.65L141.96 30.65L141.96 35.1ZM134.1 14.24Q132.76 14.24 131.96 13.56Q131.16 12.87 131.16 11.69Q131.16 10.51 131.96 9.82Q132.76 9.14 134.1 9.14Q135.45 9.14 136.25 9.82Q137.05 10.51 137.05 11.69Q137.05 12.87 136.25 13.56Q135.45 14.24 134.1 14.24ZM156.04 35.1Q154.14 35.1 152.7 34.3Q151.26 33.5 150.46 32.06Q149.66 30.61 149.66 28.72L149.66 15.62L144.09 15.62L144.09 11.2L154.57 11.2L154.57 28.72Q154.57 29.6 155.11 30.14Q155.65 30.68 156.53 30.68L161.77 30.68L161.77 35.1ZM172.74 35.43Q170.35 35.43 168.58 34.53Q166.81 33.63 165.85 32.01Q164.88 30.39 164.88 28.22L164.88 23.97Q164.88 21.81 165.85 20.19Q166.81 18.57 168.58 17.67Q170.35 16.77 172.74 16.77Q175.16 16.77 176.91 17.67Q178.66 18.57 179.63 20.19Q180.59 21.81 180.59 23.97L180.59 28.22Q180.59 30.39 179.63 32.01Q178.66 33.63 176.91 34.53Q175.16 35.43 172.74 35.43ZM172.74 31.17Q174.18 31.17 174.93 30.4Q175.68 29.63 175.68 28.22L175.68 23.97Q175.68 22.53 174.93 21.77Q174.18 21.02 172.74 21.02Q171.33 21.02 170.56 21.77Q169.79 22.53 169.79 23.97L169.79 28.22Q169.79 29.63 170.56 30.4Q171.33 31.17 172.74 31.17Z";

/** Sama ikona (kwadrat). Rozmiar w pikselach. */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect x="1.9" y="1.9" width="44.2" height="44.2" rx="11" fill="none" stroke="currentColor" strokeWidth="3.8" />
      <path d="M13 16.5 21 24l-8 7.5M26 31.5h9" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Pełne logo: ikona i napis. Wysokość w pikselach, szerokość dopasowuje się sama. */
export function Logo({ height = 30, className, title = "flyilo" }: { height?: number; className?: string; title?: string }) {
  return (
    <svg className={className} height={height} width={Math.round((height * W) / 48)} viewBox={`0 0 ${W} 48`} role="img" aria-label={title}>
      <rect x="1.9" y="1.9" width="44.2" height="44.2" rx="11" fill="none" stroke="currentColor" strokeWidth="3.8" />
      <path d="M13 16.5 21 24l-8 7.5M26 31.5h9" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d={WORDMARK} fill="currentColor" />
    </svg>
  );
}
