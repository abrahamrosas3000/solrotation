import { redirect } from "next/navigation";
import { todayReport } from "@/lib/today";
export const dynamic = "force-dynamic";
export default async function Latest() {
  const r = await todayReport();
  redirect(`/report/${r.date}`);
}
