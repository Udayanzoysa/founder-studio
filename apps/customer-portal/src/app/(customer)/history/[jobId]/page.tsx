import { notFound, redirect } from "next/navigation";
import { isStudioJobId, studioJobPath } from "@/features/studio/api";

type HistoryRoute = { params: Promise<{ jobId: string }> };

export default async function JobHistoryPage({ params }: HistoryRoute) {
  const { jobId } = await params;
  if (!isStudioJobId(jobId)) notFound();
  redirect(studioJobPath(jobId));
}
