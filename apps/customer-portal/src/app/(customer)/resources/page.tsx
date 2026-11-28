import type { Metadata } from "next";
import { Resources } from "@/features/resources/resources";
export const metadata: Metadata = { title: "Resources" };
export default function ResourcesPage() { return <Resources />; }
