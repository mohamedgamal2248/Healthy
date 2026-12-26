import { PINET_URL } from "./pi";

/** How long an invite link works, and how many friends can use the same link. Shared by the server and the screens. */
export const INVITE_VALID_DAYS = 30;
export const INVITE_MAX_FRIENDS = 5;

const CODE = /^[A-Z0-9]{6,24}$/;
/** The code is part of the path: PiNet documents the path of a link, not what follows a "?". */
export const invitePath = (code: string) => `/i/${code}`;
export const inviteUrl = (code: string) => `${PINET_URL}${invitePath(code)}`;

/** Reads an invite code out of whatever a friend pasted: the code itself, a new link (/i/CODE) or an old one (?duo=CODE). */
export function readInviteCode(raw: string): string | null {
  const s = raw.trim();
  const m = /\/i\/([A-Za-z0-9]+)/.exec(s) ?? /[?&]duo=([A-Za-z0-9]+)/.exec(s);
  const code = (m ? m[1] : s).toUpperCase();
  return CODE.test(code) ? code : null;
}
