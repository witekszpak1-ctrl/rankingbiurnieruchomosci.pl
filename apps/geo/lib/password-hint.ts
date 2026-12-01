/** Podpowiedź siły hasła w formularzach (tylko wskazówka; o poprawności decyduje validatePassword na serwerze, min. 10 znaków). */

export const PASSWORD_MIN = 10;

export type PasswordHint = { score: 0 | 1 | 2 | 3 | 4; label: string };

export function passwordHint(pw: string): PasswordHint {
  if (!pw) return { score: 0, label: `Minimum ${PASSWORD_MIN} znaków` };
  if (pw.length < PASSWORD_MIN) return { score: 1, label: `Za krótkie: jeszcze ${PASSWORD_MIN - pw.length} zn.` };
  const kinds = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/].filter((re) => re.test(pw)).length;
  if (pw.length >= 14 && kinds >= 3) return { score: 4, label: "Mocne hasło" };
  if (kinds >= 2) return { score: 3, label: "Dobre hasło" };
  return { score: 2, label: "Wystarczy, ale dodaj cyfrę lub wielką literę" };
}
