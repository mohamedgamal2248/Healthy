import { ok, readJson, route, E } from "@/server/http";
import { requireVerified } from "@/server/auth";
import { rateLimit } from "@/server/ratelimit";
import { setAutoRenew } from "@/server/duo";

export const POST = route(async (req) => {
  const a = await requireVerified(req);
  await rateLimit("duo-renew", a.username, 30, 3600);
  const { id, enabled } = await readJson<{ id?: string; enabled?: boolean }>(req);
  if (typeof id !== "string" || !/^[0-9a-f-]{32,40}$/i.test(id) || typeof enabled !== "boolean") throw E.bad();
  await setAutoRenew(a, id, enabled);
  return ok({ ok: true });
});
