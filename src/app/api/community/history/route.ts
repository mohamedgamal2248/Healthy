import { ok, route } from "@/server/http";
import { requireVerified } from "@/server/auth";
import { myHistory } from "@/server/community";

/** My weekly record (past weeks only). Per user, never cached. */
export const GET = route(async (req) => ok({ weeks: await myHistory(await requireVerified(req)) }));
