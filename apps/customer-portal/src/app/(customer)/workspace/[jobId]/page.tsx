import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isStudioJobId } from "@/features/studio/api";
import { Workspace } from "@/features/studio/workspace";

export const metadata: Metadata = { title: "Studio Edit" };

type StudioJobRoute = { params: Promise<{ jobId: string }> };

export default async function StudioJobPage({ params }: StudioJobRoute) {
  const { jobId } = await params;
  if (!isStudioJobId(jobId)) notFound();
  return <Workspace key={jobId} initialJobId={jobId} />;
}
