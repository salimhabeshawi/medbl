const JUST_NOW_MS = 10 * 60 * 1000;

/**
 * True right after someone joined: they confirmed their address or came from Google
 * minutes ago, so telling them that they signed in says nothing new.
 */
export function justJoined(
  user: { email_confirmed_at?: string; created_at?: string },
  now = Date.now(),
): boolean {
  const joined = Date.parse(user.email_confirmed_at ?? user.created_at ?? "");
  return Number.isFinite(joined) && now - joined < JUST_NOW_MS;
}
