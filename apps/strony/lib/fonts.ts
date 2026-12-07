import { Cormorant_Garamond, Fraunces, Inter_Tight, Manrope, Marcellus } from "next/font/google";

/**
 * Fonty z Google, ale pobierane przy budowaniu i serwowane z naszego serwera (next/font): bez zapytań do Google u odwiedzających,
 * bez przesunięć układu. Przeglądarka pobiera tylko te, których strona naprawdę używa.
 */
export const marcellus = Marcellus({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--ff-marcellus", display: "swap", preload: false });
export const cormorant = Cormorant_Garamond({ weight: ["400", "500"], style: ["italic"], subsets: ["latin", "latin-ext"], variable: "--ff-cormorant", display: "swap", preload: false });
export const manrope = Manrope({ subsets: ["latin", "latin-ext"], variable: "--ff-manrope", display: "swap", preload: false });
export const interTight = Inter_Tight({ subsets: ["latin", "latin-ext"], variable: "--ff-intertight", display: "swap", preload: false });
export const fraunces = Fraunces({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], variable: "--ff-fraunces", display: "swap", preload: false });

export const fontVars = [marcellus, cormorant, manrope, interTight, fraunces].map((f) => f.variable).join(" ");
