import type { Metadata } from "next";
import { History } from "../../../features/history/history";

export const metadata: Metadata = { title: "Edit History", robots: { index: false, follow: false } };

export default function HistoryPage() {
  return <History />;
}
