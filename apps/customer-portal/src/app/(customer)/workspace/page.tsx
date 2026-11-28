import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isStudioJobId, studioJobPath } from "@/features/studio/api";
import { StudioGallery } from "@/features/studio/gallery";

export const metadata: Metadata = { title: "Photo Studio", robots: { index: false, follow: false } };

type StudioRoute = { searchParams: Promise<{ job?: string | string[] }> };

export default async function WorkspacePage({ searchParams }: StudioRoute) {
  const { job } = await searchParams;
  if (isStudioJobId(job)) redirect(studioJobPath(job));
  return <StudioGallery />;
}
