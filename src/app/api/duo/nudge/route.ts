import { ok, readJson, route, E } from "@/server/http";
import { requireVerified } from "@/server/auth";
import { rateLimit } from "@/server/ratelimit";
import { nudgePartner } from "@/server/duo";

/** A friendly reminder to my duo partner (they get a notice; at most one per duo per day). */
export const POST = route(async (req) => {
  const a = await requireVerified(req);
  await rateLimit("duo-nudge", a.username, 20, 3600);
  const { id } = await readJson<{ id?: string }>(req);
  if (typeof id !== "string" || !/^[0-9a-f-]{32,40}$/i.test(id)) throw E.bad();
  await nudgePartner(a, id);
  return ok({ ok: true });
});
