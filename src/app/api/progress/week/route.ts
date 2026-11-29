import { ok, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { weekSummary } from "@/server/weekly";
import { addDays } from "@/lib/dates";

/** My last 7 days (ending yesterday): the same numbers as the Sunday notice. */
export const GET = route(async (req) => {
  const a = await requireUser(req);
  return ok(await weekSummary(a.username, addDays(a.today, -1), a.profile.goal, a.today));
});
