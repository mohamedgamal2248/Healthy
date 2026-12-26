import { ok, readJson, route, E } from "@/server/http";
import { requireVerified } from "@/server/auth";
import { rateLimit } from "@/server/ratelimit";
import { joinDuo } from "@/server/duo";

/** Accept a friend's invite. A link works for 30 days and up to five friends, never for yourself. */
export const POST = route(async (req) => {
  const a = await requireVerified(req);
  await rateLimit("duo-join", a.username, 20, 3600); // slows down code guessing
  const { code } = await readJson<{ code?: string }>(req);
  if (typeof code !== "string") throw E.bad();
  return ok(await joinDuo(a, code));
});
