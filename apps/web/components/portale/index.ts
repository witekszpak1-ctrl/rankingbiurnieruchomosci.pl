/** Układ strony głównej portalu według motywu. Portal biur nieruchomości nie ma tu wpisu: ma własny układ w app/page.tsx. */
import type { ReactElement } from "react";

import { BudowlaneHome } from "./budowlane";
import { EstetykaHome } from "./estetyka";
import { OzeHome } from "./oze";
import { PrzeprowadzkiHome } from "./przeprowadzki";
import { RachunkoweHome } from "./rachunkowe";
import { RemontyHome } from "./remonty";
import { WarsztatyHome } from "./warsztaty";
import { WeterynarzeHome } from "./weterynarze";
import type { HomeProps } from "./wspolne";

export const PORTAL_HOMES: Record<string, (props: HomeProps) => ReactElement> = {
  rachunkowe: RachunkoweHome,
  oze: OzeHome,
  remonty: RemontyHome,
  budowlane: BudowlaneHome,
  warsztaty: WarsztatyHome,
  przeprowadzki: PrzeprowadzkiHome,
  weterynarze: WeterynarzeHome,
  estetyka: EstetykaHome,
};
