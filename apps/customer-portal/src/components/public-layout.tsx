import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./brand";

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="public-site">
      <header className="public-header"><div className="public-frame public-bar">
        <Brand dark />
        <nav aria-label="Main navigation"><Link href="/tools">Editing tools</Link><Link href="/help">Help</Link></nav>
        <div className="public-account"><Link href="/login">Sign in</Link><Link className="button button-mint" href="/register">Get started <ArrowUpRight size={16} /></Link></div>
      </div></header>
      <main>{children}</main>
      <footer className="public-footer"><div className="public-frame public-bar"><Brand dark /><nav aria-label="Footer navigation"><Link href="/tools">Tools</Link><Link href="/help">Help</Link></nav><small>Founders Photo Studio</small></div></footer>
    </div>
  );
}
