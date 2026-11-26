"use client";

import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="label">Heslo</span>
        <input name="password" type="password" className="input" autoComplete="current-password" autoFocus required />
      </label>
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Přihlašuji…" : "Přihlásit"}
      </button>
    </form>
  );
}
