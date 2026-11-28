import type { Metadata } from "next";
import { AccountForm } from "@/components/account-form";
export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };
export default async function ResetPasswordPage({ params }: { params: Promise<{ uid: string; token: string }> }) {
  const { uid, token } = await params;
  return <AccountForm mode="reset" uid={uid} token={token} />;
}
