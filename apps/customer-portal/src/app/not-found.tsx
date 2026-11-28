import Link from "next/link";
import { Brand } from "@/components/brand";

export default function NotFound() {
  return <main className="center-screen"><Brand /><h1>Page unavailable</h1><p>Check the address or return to the studio home page.</p><Link className="button button-mint" href="/">Back to home</Link></main>;
}
