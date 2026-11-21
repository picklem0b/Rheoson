"use client";

import {
  IconArrowLeft,
  IconArrowRight,
  IconBrandApple,
  IconBrandGithub,
  IconBrandGoogle,
  IconCheck,
  IconMail,
} from "@tabler/icons-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";

type Step = "email" | "code" | "done";

const providers = [
  { id: "Google", icon: IconBrandGoogle },
  { id: "GitHub", icon: IconBrandGithub },
  { id: "Apple", icon: IconBrandApple },
];

const field =
  "mt-1 w-full border-b border-foreground/40 bg-transparent py-1.5 font-display text-[18px] leading-tight tracking-[-0.01em] outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-primary";

/**
 * A working preview of the sign-in form: email, then a six-digit code. It
 * never talks to a server, so the shell can be reviewed before the auth keys
 * land. Nothing is sent and no account is created.
 */
export function AuthForm({ mode }: { mode: "in" | "up" }) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [provider, setProvider] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const signingIn = mode === "in";

  function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("That does not look like an email address yet.");
      return;
    }

    setError(null);
    setStep("code");
  }

  function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (code.replace(/\D/g, "").length < 6) {
      setError("The code is six digits.");
      return;
    }

    setError(null);
    setStep("done");
  }

  if (step === "done") {
    return (
      <div className="flex flex-col gap-3 py-2">
        <span className="grid size-10 place-items-center rounded-full border border-foreground/30 text-primary">
          <IconCheck aria-hidden stroke={2} className="size-5" />
        </span>
        <p className="font-display text-[21px] leading-tight">You are through the preview.</p>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          No account was created and nothing was sent. This form is a demonstration of the entrance
          until the auth keys are added.
        </p>
        <Link
          href="/"
          className="mt-1 inline-flex items-center justify-center gap-2 rounded-[2px] bg-primary px-3 py-2 text-[11px] font-semibold text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          Start listening
          <IconArrowRight aria-hidden stroke={2} className="size-3.5" />
        </Link>
      </div>
    );
  }

  if (step === "code") {
    return (
      <form onSubmit={submitCode} className="flex flex-col gap-3 py-1">
        <div className="flex items-start gap-2">
          <IconMail aria-hidden stroke={1.7} className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            A six-digit code would go to{" "}
            <span className="font-medium text-foreground">{email.trim()}</span>. Enter it below.
          </p>
        </div>

        <label className="eyebrow mt-1 block text-[8px] text-muted-foreground">
          Code
          <input
            // biome-ignore lint/a11y/noAutofocus: the code field is the only thing left to do
            autoFocus
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            aria-label="Six-digit sign-in code"
            className={`${field} font-mono text-[22px] tracking-[0.4em]`}
          />
        </label>

        {error ? (
          <p
            role="alert"
            className="border-l-2 border-destructive pl-2 text-[11px] text-destructive"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          className="mt-1 flex w-full items-center justify-center gap-2 rounded-[2px] bg-primary px-3 py-2 text-[11px] font-semibold text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          Verify and continue
          <IconArrowRight aria-hidden stroke={2} className="size-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            setStep("email");
            setCode("");
            setError(null);
          }}
          className="eyebrow flex items-center justify-center gap-1.5 text-[8px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <IconArrowLeft aria-hidden stroke={1.8} className="size-3" />
          Use another email
        </button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-3 py-1">
      <form onSubmit={submitEmail} className="flex flex-col gap-3">
        <label className="eyebrow block text-[8px] text-muted-foreground">
          Email
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-label="Email address"
            className={field}
          />
        </label>

        {error ? (
          <p
            role="alert"
            className="border-l-2 border-destructive pl-2 text-[11px] text-destructive"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-[2px] bg-primary px-3 py-2 text-[11px] font-semibold text-primary-foreground outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          {signingIn ? "Email me a code" : "Create with a code"}
          <IconArrowRight aria-hidden stroke={2} className="size-3.5" />
        </button>
      </form>

      <div className="flex items-center gap-2 py-0.5">
        <span className="h-px flex-1 bg-foreground/20" />
        <span className="eyebrow text-[8px] text-muted-foreground">or</span>
        <span className="h-px flex-1 bg-foreground/20" />
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {providers.map(({ id, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setProvider(id)}
            aria-label={`Continue with ${id}`}
            className="flex items-center justify-center gap-1.5 rounded-[2px] border border-foreground/30 px-2 py-2 text-[10px] font-medium outline-none transition-colors hover:border-foreground/60 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <Icon aria-hidden stroke={1.8} className="size-4" />
            {id === "GitHub" ? "GitHub" : id}
          </button>
        ))}
      </div>

      {provider ? (
        <p
          role="status"
          className="border-l-2 border-primary pl-2 text-[10px] leading-relaxed text-muted-foreground"
        >
          Preview only — {provider} sign-in opens here once the auth keys are added.
        </p>
      ) : null}

      <p className="border-t border-foreground/20 pt-2 text-[10px] leading-relaxed text-muted-foreground">
        Demo form: nothing is sent and no account is created.{" "}
        <Link
          href="/"
          className="text-foreground underline decoration-foreground/40 underline-offset-4 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          Listen as a guest
        </Link>{" "}
        instead.
      </p>
    </div>
  );
}
