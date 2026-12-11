import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Download, Images, SlidersHorizontal, Sparkles } from "lucide-react";
import { PublicLayout } from "@/components/public-layout";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    title: "Founders Photo Studio",
    description: "Adjust color and light, retouch portraits, and compare edits before downloading.",
    images: ["/studio-preview.webp"],
  },
};

export default function HomePage() {
  return (
    <PublicLayout>
      <section className="public-frame landing-hero">
        <div className="landing-copy">
          <h1>Edit photos<br /> <em>in your browser.</em></h1>
          <p>Adjust light and color, retouch portraits, and compare each edit with your original before downloading.</p>
          <div className="landing-actions">
            <Link href="/register" className="button button-mint">Create account <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link href="/login" className="button button-public-outline">Sign in</Link>
            <Link href="/portrait-volume" className="button button-public-outline">Windows app</Link>
          </div>
        </div>
        <figure className="hero-figure">
          <div className="hero-photo" role="img" aria-label="Sample portrait outdoors" />
          <figcaption><Images size={16} aria-hidden="true" /> Studio sample</figcaption>
        </figure>
      </section>
      <section className="public-frame public-features" aria-label="Studio capabilities">
        <article>
          <SlidersHorizontal size={23} aria-hidden="true" />
          <h2>Fine-tune light and color</h2>
          <p>Preview changes as you adjust exposure, shadows, saturation, and more.</p>
        </article>
        <article>
          <Sparkles size={23} aria-hidden="true" />
          <h2>Retouch portraits</h2>
          <p>Use Retouch4me Cloud for skin tone and blemish edits. Studio asks before sending your photo.</p>
        </article>
        <article>
          <Download size={23} aria-hidden="true" />
          <h2>Compare and download</h2>
          <p>Review the original and edited versions side by side, then download the result.</p>
        </article>
      </section>
    </PublicLayout>
  );
}
