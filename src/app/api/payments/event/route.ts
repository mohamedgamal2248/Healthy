import { z } from "zod";
import { ok, readJson, route, E } from "@/server/http";
import { requireUser } from "@/server/auth";
import { rateLimit } from "@/server/ratelimit";
import { logPaymentProblem, PAY_STAGES } from "@/server/purchases";

const Body = z.object({ stage: z.enum(PAY_STAGES), purchaseId: z.string().max(40).optional(), item: z.string().max(20).optional(), message: z.string().max(500).optional() });

/** The browser tells us where a payment stopped. It only writes a diagnostic row: it can never change a purchase. */
export const POST = route(async (req) => {
  const a = await requireUser(req);
  await rateLimit("pay-event", a.username, 30, 3600);
  const b = Body.safeParse(await readJson(req));
  if (!b.success) throw E.bad();
  await logPaymentProblem(a, b.data, req.headers.get("user-agent") ?? "");
  return ok({ ok: true });
});
