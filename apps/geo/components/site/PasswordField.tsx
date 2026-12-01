"use client";

import { useId, useState } from "react";

import { Icon } from "@/components/ui/Icon";
import { PASSWORD_MIN, passwordHint } from "@/lib/password-hint";

/** Pole hasła z przyciskiem "pokaż" i (opcjonalnie) paskiem siły hasła. Bez JavaScriptu działa jak zwykłe pole. */
export function PasswordField({
  name = "password",
  label = "Hasło",
  autoComplete = "current-password",
  meter = false,
}: {
  name?: string;
  label?: string;
  autoComplete?: string;
  meter?: boolean;
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  const [value, setValue] = useState("");
  const hint = passwordHint(value);
  return (
    <div className="fx">
      <label className="fx-l" htmlFor={id}>
        {label}
      </label>
      <span className="fx-in">
        <Icon name="lock" size={18} />
        <input
          id={id}
          name={name}
          type={show ? "text" : "password"}
          required
          minLength={meter ? PASSWORD_MIN : undefined}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-describedby={meter ? `${id}-hint` : undefined}
        />
        <button type="button" className="fx-eye" onClick={() => setShow((s) => !s)} aria-label={show ? "Ukryj hasło" : "Pokaż hasło"} aria-pressed={show}>
          <Icon name={show ? "eyeoff" : "eye"} size={18} />
        </button>
      </span>
      {meter ? (
        <span className="fx-meter" data-s={hint.score} id={`${id}-hint`} aria-live="polite">
          <span className="fx-bars" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          {hint.label}
        </span>
      ) : null}
    </div>
  );
}
