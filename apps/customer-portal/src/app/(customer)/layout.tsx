import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { CustomerShell } from "@/components/customer-shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function SignedInLayout({ children }: { children: ReactNode }) {
  if (process.env.NEXT_PUBLIC_STUDIO_API_PENDING === "1") redirect("/login");
  return <CustomerShell>{children}</CustomerShell>;
}
