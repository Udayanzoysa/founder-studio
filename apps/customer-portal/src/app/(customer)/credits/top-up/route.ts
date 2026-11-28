import { redirect } from "next/navigation";

export function GET() {
  redirect("/credits#add-tokens");
}
