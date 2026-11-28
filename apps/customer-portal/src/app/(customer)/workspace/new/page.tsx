import type { Metadata } from "next";
import { Workspace } from "@/features/studio/workspace";

export const metadata: Metadata = { title: "New Studio Job" };

export default function NewStudioJobPage() {
  return <Workspace />;
}
