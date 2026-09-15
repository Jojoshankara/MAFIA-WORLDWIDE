import { useId, useState } from "react";
import { EyeIcon, EyeOffIcon } from "./Icons";

/* ============================================================
   PASSWORD FIELD
   A password input with a control to read back what was typed.

   Typing a password you cannot see is how people end up locked
   out of their own shop over a missed capital. Revealing it is
   the customer's choice and nobody else's, so it starts hidden
   and stays hidden until asked — and goes back to hidden on the
   next page, because this keeps no memory of the decision.
   ============================================================ */

export default function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  help,
  invalid,
}: {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Left to the caller: a sign-in and a new password are different
      things to a password manager, and getting it wrong means it
      offers to save the old one. */
  autoComplete: "current-password" | "new-password";
  help?: string;
  invalid?: boolean;
}) {
  const generated = useId();
  const fieldId = id ?? generated;
  const [shown, setShown] = useState(false);

  return (
    <div className="form-group">
      <label htmlFor={fieldId}>{label}</label>
      <div className="password-field">
        <input
          id={fieldId}
          /* The only thing the control changes. Everything else — the
             id, the name the browser sees, the autocomplete hint —
             stays put, so a password manager still fills it either way. */
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-invalid={invalid || undefined}
          /* Nothing here should ever be captured or corrected. */
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <button
          type="button"
          className="password-reveal"
          onClick={() => setShown((v) => !v)}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          /* Reachable by keyboard like any other control, but skipped
             on the way from the field to the submit button, which is
             the path almost everyone takes. */
          tabIndex={0}
        >
          {shown ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
      {help && <div className="field-help">{help}</div>}
    </div>
  );
}
