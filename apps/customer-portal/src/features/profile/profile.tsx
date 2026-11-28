"use client";

import { api } from "@founders/api-client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, LockKeyhole } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { Profile as CustomerProfile } from "@/components/customer-data";
import { useCustomerSession } from "@/components/customer-shell";
import { ErrorNotice, Loading, PageIntro, Panel } from "@/components/customer-ui";

function mutation(kind: "details" | "password", form: HTMLFormElement) {
  const body = Object.fromEntries(new FormData(form));
  if (kind === "details") return api("/me/profile/", { method: "PATCH", body });
  if (body.newPassword !== body.confirmPassword) throw new Error("The new passwords must match.");
  return api("/auth/password/change/", { method: "POST", body: { currentPassword: body.currentPassword, newPassword: body.newPassword } });
}

function AccountFields({ kind, profile }: { kind: "details" | "password"; profile?: CustomerProfile }) {
  const queryClient = useQueryClient();
  const { refresh } = useCustomerSession();
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(false);
  const [error, setError] = useState<unknown>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setFeedback(false);
    setError(undefined);
    try {
      await mutation(kind, form);
      if (kind === "password") form.reset();
      else await Promise.all([queryClient.invalidateQueries({ queryKey: ["customer-profile"] }), refresh()]);
      setFeedback(true);
    } catch (failure) {
      setError(failure);
    } finally {
      setPending(false);
    }
  }

  return <form className="form-stack" onSubmit={submit}>
    {kind === "details" && <><label className="form-field">Full name<input name="fullName" autoComplete="name" maxLength={150} defaultValue={profile?.fullName} required /></label><label className="form-field">Email address<input name="email" autoComplete="email" type="email" maxLength={254} defaultValue={profile?.email} required /></label><label className="form-field">WhatsApp number<input name="whatsappNumber" autoComplete="tel" type="tel" maxLength={20} defaultValue={profile?.whatsappNumber} required /></label></>}
    {kind === "password" && <><label className="form-field">Current password<input name="currentPassword" type="password" autoComplete="current-password" required /></label><label className="form-field">New password<input name="newPassword" type="password" minLength={8} maxLength={128} autoComplete="new-password" required /></label><label className="form-field">Confirm new password<input name="confirmPassword" type="password" minLength={8} maxLength={128} autoComplete="new-password" required /></label></>}
    {Boolean(error) && <ErrorNotice error={error} />}
    {feedback && <div className="feedback" role="status"><Check size={15} /> {kind === "details" ? "Profile updated." : "Password changed."}</div>}
    <button className="button button-mint" disabled={pending}>{pending ? "Saving…" : kind === "details" ? "Save profile" : "Change password"}</button>
  </form>;
}

export function Profile() {
  const query = useQuery({ queryKey: ["customer-profile"], queryFn: ({ signal }) => api<CustomerProfile>("/me/profile/", { signal }) });
  return <><PageIntro title="Profile" description="Manage your account details and sign-in password." /><div className="two-pane">
    <Panel title="Account details">{query.isPending && <Loading label="Loading profile…" />}{query.isError && <ErrorNotice error={query.error} onRetry={query.refetch} />}{query.isSuccess && <AccountFields kind="details" profile={query.data} />}</Panel>
    <Panel title="Change password" action={<LockKeyhole size={17} />}><AccountFields kind="password" /></Panel>
  </div></>;
}
