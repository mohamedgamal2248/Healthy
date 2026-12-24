import { z } from "zod";
import { ok, readJson, route, E } from "@/server/http";
import { requireVerified } from "@/server/auth";
import { rateLimit } from "@/server/ratelimit";
import { swapPlanMeal } from "@/server/plan";

const Body = z.object({ week: z.enum(["current", "next"]), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), index: z.number().int().min(0).max(12) });

/** One-tap swap of a meal in the weekly plan. */
export const POST = route(async (req) => {
  const a = await requireVerified(req);
  await rateLimit("plan-swap", a.username, 60, 3600);
  const b = Body.safeParse(await readJson(req));
  if (!b.success) throw E.bad();
  return ok({ plan: await swapPlanMeal(a, b.data.week, b.data.date, b.data.index) });
});
