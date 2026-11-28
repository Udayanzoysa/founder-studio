"use client";

import { api } from "@founders/api-client";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle, MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "./customer-data";
import { ErrorNotice } from "./customer-ui";

type Mode = "login" | "register" | "forgot" | "reset";
const apiPending = process.env.NEXT_PUBLIC_STUDIO_API_PENDING === "1";
const settings = {
  login: { title: "Welcome back", subtitle: "Sign in to your photo studio.", action: "Sign in", path: "/auth/login/" },
  register: { title: "Create your account", subtitle: "Set up your studio to start editing photos.", action: "Create account", path: "/auth/register/" },
  forgot: { title: "Reset your password", subtitle: "Enter the email address you use for your studio.", action: "Send reset link", path: "/auth/password/reset-request/" },
  reset: { title: "Choose a new password", subtitle: "Use a password of at least eight characters.", action: "Save password", path: "/auth/password/reset-confirm/" },
};

function nextLocation() {
  const requested = new URLSearchParams(window.location.search).get("next");
  if (!requested || !requested.startsWith("/") || requested.startsWith("//") || requested.includes("\\")) return "/dashboard";
  const url = new URL(requested, window.location.origin);
  const allowed = /^\/(dashboard|workspace|history|credits|profile|downloads|resources)(?:\/|$)/;
  return url.origin === window.location.origin && allowed.test(url.pathname) ? url.pathname + url.search : "/dashboard";
}

function Field({
  name, label, type = "text", autoComplete, placeholder, error, minLength,
}: { name: string; label: string; type?: string; autoComplete?: string; placeholder?: string; error?: string; minLength?: number }) {
  const [show, setShow] = useState(false);
  return <label className="form-field"><span>{label}</span><span className={`field-input ${type === "password" ? "password-input" : ""}`}>
    <input id={name} name={name} type={show ? "text" : type} autoComplete={autoComplete} placeholder={placeholder} minLength={minLength} required aria-invalid={Boolean(error)} aria-describedby={error ? `${name}-error` : undefined} />
    {type === "password" && <button type="button" className="icon-button password-toggle" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>}
  </span>{error && <small id={`${name}-error`} className="field-error">{error}</small>}</label>;
}

function readFields(error: unknown): Record<string, string> {
  if (typeof error !== "object" || !error || !("fieldErrors" in error) || typeof error.fieldErrors !== "object" || !error.fieldErrors) return {};
  return Object.fromEntries(Object.entries(error.fieldErrors).map(([field, detail]) => [field, Array.isArray(detail) ? detail.join(" ") : String(detail)]));
}

export function AccountForm({ mode, uid, token }: { mode: Mode; uid?: string; token?: string }) {
  const router = useRouter();
  const [error, setError] = useState<unknown>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [complete, setComplete] = useState(false);
  const [strength, setStrength] = useState(0);
  const current = settings[mode];

  useEffect(() => {
    if (apiPending || (mode !== "login" && mode !== "register")) return;
    const request = new AbortController();
    void api<Session>("/auth/session/", { signal: request.signal }).then(({ user }) => {
      if (user?.role === "customer" && user.status === "active") router.replace(nextLocation());
    }).catch(() => {});
    return () => request.abort();
  }, [mode, router]);

  if (apiPending) return <div className="account-form">
    <Link className="auth-back" href="/"><ArrowLeft size={16} /> Back to Studio</Link>
    <h1>{current.title}</h1>
    <p>Customer accounts will be available when the Studio API is connected.</p>
  </div>;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setError(undefined);
    setFieldErrors({});
    if (mode === "register" && body.password !== body.passwordConfirmation) {
      setFieldErrors({ passwordConfirmation: "The passwords must match." });
      return;
    }
    if (mode === "reset") Object.assign(body, { uid, token });
    setPending(true);
    try {
      await api(current.path, { method: "POST", body });
      if (mode === "login" || mode === "register") router.replace(nextLocation());
      else setComplete(true);
    } catch (failure) {
      setFieldErrors(readFields(failure));
      setError(failure);
    } finally {
      setPending(false);
    }
  }

  if (complete) return <div className="account-form"><div className="auth-complete-icon"><MailCheck size={25} /></div><h1>{mode === "forgot" ? "Check your inbox" : "Password changed"}</h1><p>{mode === "forgot" ? "If this email belongs to a studio account, a reset link will arrive shortly." : "You can now sign in with your new password."}</p><Link className="button button-mint auth-submit" href="/login">Back to sign in <ArrowRight size={17} /></Link></div>;

  return (
    <div className="account-form">
      {(mode === "forgot" || mode === "reset") && <Link className="auth-back" href="/login"><ArrowLeft size={16} /> Back to sign in</Link>}
      <h1>{current.title}</h1><p>{current.subtitle}</p>
      {Boolean(error) && <ErrorNotice error={error} />}
      <form method="post" onSubmit={submit} onChange={(event) => {
        if (mode !== "register" || !(event.target instanceof HTMLInputElement) || event.target.name !== "password") return;
        const value = event.target.value;
        setStrength(Number(value.length >= 8) + Number(value.length >= 12) + Number(/[A-Za-z]/.test(value) && /\d/.test(value)) + Number(/[^a-zA-Z0-9]/.test(value)));
      }}>
        {mode === "register" && <Field name="fullName" label="Full name" autoComplete="name" placeholder="Your full name" error={fieldErrors.fullName} />}
        {mode !== "reset" && <Field name="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" error={fieldErrors.email} />}
        {mode === "register" && <Field name="whatsappNumber" label="WhatsApp number" type="tel" autoComplete="tel" placeholder="+94…" error={fieldErrors.whatsappNumber} />}
        {mode !== "forgot" && <Field name={mode === "reset" ? "newPassword" : "password"} label={mode === "reset" ? "New password" : "Password"} type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "login" ? undefined : 8} error={fieldErrors.password || fieldErrors.newPassword || fieldErrors.token} />}
        {mode === "register" && <div className="strength" aria-label={`Password strength ${strength} out of 4`}><div>{[1, 2, 3, 4].map((step) => <i className={step <= strength ? "strength-on" : ""} key={step} />)}</div><small>{strength >= 3 ? "Strong password" : "Use at least 8 characters. Add a number or symbol for strength."}</small></div>}
        {mode === "register" && <Field name="passwordConfirmation" label="Confirm password" type="password" autoComplete="new-password" error={fieldErrors.passwordConfirmation} />}
        {mode === "login" && <div className="auth-forgot"><Link href="/forgot-password">Forgot password?</Link></div>}
        <button className="button button-mint auth-submit" disabled={pending}>{pending ? "Please wait…" : current.action}{pending ? <LoaderCircle size={17} className="spin" /> : <ArrowRight size={17} />}</button>
      </form>
      {mode === "login" && <p className="auth-alternate">New to Founders Studio? <Link href="/register">Create an account</Link></p>}
      {mode === "register" && <p className="auth-alternate">Already have an account? <Link href="/login">Sign in</Link></p>}
    </div>
  );
}
