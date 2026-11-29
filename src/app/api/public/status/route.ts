import { route } from "@/server/http";
import { cdnJson } from "@/server/cdn";
import { publicStatus } from "@/server/flags";

/** Same for everyone: maintenance message and AI pause. Served from the CDN for a few seconds. */
export const GET = route(async () => cdnJson(await publicStatus(), 15, 60));
