import { ok, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { rateLimit } from "@/server/ratelimit";
import { openSurprise, surpriseState } from "@/server/surprise";

export const GET = route(async (req) => ok(await surpriseState(await requireUser(req))));

/** Opens today's surprise (a tip, fact or mini challenge). No credits or money involved. */
export const POST = route(async (req) => {
  const a = await requireUser(req);
  await rateLimit("surprise", a.username, 30, 3600);
  return ok(await openSurprise(a));
});
