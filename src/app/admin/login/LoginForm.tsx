"use client";

import { useActionState, useState, type FormEvent } from "react";
import { login, type LoginState } from "./actions";
import { loginSchema } from "@/lib/authSchema";

const initialState: LoginState = { error: null };

type FieldErrors = { email?: string; password?: string };

export default function LoginForm() {
  const [state, formAction, isPending] = useActionState(login, initialState);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const result = loginSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!result.success) {
      event.preventDefault();
      const errors: FieldErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if (field === "email" || field === "password") {
          errors[field] = issue.message;
        }
      }
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
  }

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-5"
    >
      <div>
        <label
          htmlFor="email"
          className="text-xs tracking-wide text-sand uppercase"
        >
          Correo
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          className="mt-2 h-11 w-full rounded-soft border border-line bg-surface px-4 text-sm text-cream transition-colors duration-300 focus:border-gold/40 focus:outline-none"
        />
        {fieldErrors.email && (
          <p className="mt-1 text-xs text-gold">{fieldErrors.email}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="password"
          className="text-xs tracking-wide text-sand uppercase"
        >
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          className="mt-2 h-11 w-full rounded-soft border border-line bg-surface px-4 text-sm text-cream transition-colors duration-300 focus:border-gold/40 focus:outline-none"
        />
        {fieldErrors.password && (
          <p className="mt-1 text-xs text-gold">{fieldErrors.password}</p>
        )}
      </div>

      {state.error && (
        <p className="rounded-soft border border-gold/30 bg-surface px-4 py-3 text-sm text-gold">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="mt-1 w-full rounded-soft bg-parchment py-3 text-sm text-ink transition-shadow duration-300 hover:shadow-[0_0_16px_var(--color-gold)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
