import type { Metadata } from "next";
import { Download } from "lucide-react";
import { PublicLayout } from "@/components/public-layout";

export const metadata: Metadata = { title: "Portrait Volume for Windows", alternates: { canonical: "/portrait-volume" } };
const setup = "https://github.com/Udayanzoysa/founder-studio/releases/download/portrait-volume-v1.0.0/Founders-Studio-Portrait-Volume-1.0.0-x64.exe";

export default function PortraitVolumeDownload() {
  return <PublicLayout>
    <section className="public-frame landing-hero">
      <div className="landing-copy">
        <h1>Portrait Volume<br /><em>for Windows.</em></h1>
        <p>Shape light around the eyes, cheeks and lips. Compare the result with your original, then export a full-resolution PNG. Your photos stay on your computer.</p>
        <div className="landing-actions"><a href={setup} className="button button-mint"><Download size={18} aria-hidden="true" /> Download installer</a></div>
        <p>Version 1.0.0 · Windows x64 · JPEG, PNG and WebP up to 24 MP</p>
      </div>
      <figure className="hero-figure"><div className="hero-photo" role="img" aria-label="Studio sample portrait" /></figure>
    </section>
  </PublicLayout>;
}
