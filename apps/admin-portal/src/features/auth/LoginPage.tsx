import { api } from "@founders/api-client";
import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { Session, SessionUser } from "../../shared/contracts";
import { Logo, Notice } from "../../shared/ui";

export function LoginPage({ onSession, initialUser }: { onSession: (user: SessionUser) => void; initialUser?: SessionUser | null }) {
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const session = await api<Session>("/auth/admin/login/", {
        method: "POST",
        body: { email, password },
      });
      if (session.user?.role !== "administrator" || session.user.status !== "active") {
        setError("Sign in with an active staff account.");
        return;
      }
      onSession(session.user);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Sign-in failed. Try again.");
    } finally {
      setPending(false);
    }
  }

  return <main className="login-page">
    <section className="login-content">
      <Logo />
      <div className="login-card">
        <span className="auth-icon"><LockKeyhole size={21} /></span>
        <h1>Staff sign in</h1>
        <p>Enter your staff credentials to manage the studio.</p>
        {initialUser?.role === "customer" && <Notice>This console requires a staff account.</Notice>}
        {error && <Notice>{error}</Notice>}
        <form className="login-form" method="post" onSubmit={login}>
          <label htmlFor="email">Work email</label>
          <input id="email" name="email" type="email" autoComplete="username" placeholder="name@company.com" required maxLength={254}
            value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="password">Password</label>
          <div className="password-input">
            <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required maxLength={128}
              value={password} onChange={(event) => setPassword(event.target.value)} />
            <button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <button className="button button--primary login-submit" type="submit" disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}<ArrowRight size={17} />
          </button>
        </form>
      </div>
      <p className="login-footer"><ShieldCheck size={16} /> Restricted to authorised studio staff</p>
    </section>
    <aside className="login-illustration" aria-hidden="true">
      <div className="illustration-grid">
        <div className="illustration-frame">
          <div className="frame-ticks"><i /><i /><i /><i /></div>
          <div className="frame-aperture" />
          <div className="frame-cross frame-cross--first" />
          <div className="frame-cross frame-cross--last" />
        </div>
      </div>
    </aside>
  </main>;
}
