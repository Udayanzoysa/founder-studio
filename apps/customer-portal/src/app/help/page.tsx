import type { Metadata } from "next";
import Link from "next/link";
import { PublicLayout } from "@/components/public-layout";

export const metadata: Metadata = { title: "Studio help", alternates: { canonical: "/help" } };

export default function HelpPage() {
  return <PublicLayout><section className="public-frame public-inner public-faq"><h1>Studio help</h1><p>Get answers about uploads, credits, and editing results.</p>
    <details open><summary>Which files can I upload?</summary><p>Choose a JPEG, PNG, or WebP photograph up to 10 MB. The studio keeps the original file beside your editing results.</p></details>
    <details><summary>What does a simulated tool do?</summary><p>It demonstrates job submission, processing, and credit tracking. The editing panel labels these tools as simulated.</p></details>
    <details><summary>Where is my photo processed?</summary><p>Studio processing and simulations run through Founders Photo Studio. For an edit labeled Retouch4me Cloud, the studio sends your source photo to Retouch4me for processing after you confirm.</p></details>
    <details><summary>When do I pay for an edit?</summary><p>Check editing rates in Usage &amp; Plans. A job reserves tokens while it runs. Failed jobs release those tokens back to your balance.</p></details>
    <details><summary>How do top-ups work?</summary><p>Choose a package in Usage &amp; Plans and submit a synthetic receipt for staff review. The current transfer flow is a demo.</p></details>
    <details><summary>Where can I find an earlier result?</summary><p>Go to History after signing in. Open a completed job to compare the original and download the output.</p></details>
    <Link href="/login" className="button button-mint">Sign in</Link>
  </section></PublicLayout>;
}
