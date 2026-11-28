import { Aperture } from "lucide-react";
import Link from "next/link";

export function Brand({ href = "/", dark = false }: { href?: string; dark?: boolean }) {
  return (
    <Link href={href} className={`brand ${dark ? "brand-inverse" : ""}`}>
      <span className="brand-icon"><Aperture size={22} strokeWidth={1.8} /></span>
      <span>Founders<span className="brand-suffix"> Studio</span></span>
    </Link>
  );
}
