import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ImageIcon } from "lucide-react";
import { Brand } from "@/components/brand";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AccountLayout({ children }: { children: ReactNode }) {
  return <main className="auth-layout"><section className="auth-section"><Brand />{children}</section><aside className="auth-visual" aria-label="Studio photograph"><div><span><ImageIcon size={15} /> Studio sample</span><strong>Make the edit yours.</strong></div></aside></main>;
}
