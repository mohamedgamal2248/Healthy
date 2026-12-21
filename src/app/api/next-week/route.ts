import { z } from "zod";
import { ok, readJson, route, E } from "@/server/http";
import { requireUser } from "@/server/auth";
import { answerOffer, markSeen, offerDetails } from "@/server/next-week";
import { FOCUSES } from "@/lib/next-week";

/** The week that just ended and the next seven days for each focus. Opening it counts as "seen". */
export const GET = route(async (req) => {
  const a = await requireUser(req);
  const d = await offerDetails(a);
  await markSeen(a, d.offer.completed_on);
  return ok(d);
});

const Body = z.object({ completed_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), action: z.enum(["seen", "accept", "decline"]), focus: z.enum(FOCUSES).optional() });
export const POST = route(async (req) => {
  const a = await requireUser(req);
  const p = Body.safeParse(await readJson(req));
  if (!p.success) throw E.bad();
  if (p.data.action === "seen") { await markSeen(a, p.data.completed_on); return ok({ ok: true }); }
  return ok(await answerOffer(a, p.data.completed_on, p.data.action === "accept", p.data.focus ?? null));
});
