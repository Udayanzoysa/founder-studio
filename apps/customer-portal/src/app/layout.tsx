import type { Metadata } from "next";
import type { ReactNode } from "react";
import { publicOrigin } from "./public-origin";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(publicOrigin),
  title: { default: "Founders Photo Studio", template: "%s | Founders Photo Studio" },
  description: "A browser photo studio for color correction, reference matching, and retouching. Keep your originals, compare the result, and download the edit.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
