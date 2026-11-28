import type { Metadata } from "next";
import { AccountForm } from "@/components/account-form";
export const metadata: Metadata = { title: "Reset password" };
export default function ForgotPasswordPage() { return <AccountForm mode="forgot" />; }
