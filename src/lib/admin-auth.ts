import { createHmac, timingSafeEqual } from "node:crypto";

export const RSVP_COOKIE = "rsvp_list";

export function publishedApp(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

export function listKey(): string {
  return process.env.RSVP_LIST_KEY?.trim() ?? "";
}

/** Local preview can open the list. A published app never serves guest details without the key. */
export function listIsOpenWithoutKey(): boolean {
  return !publishedApp() && listKey() === "";
}

export function sessionToken(key: string): string {
  return createHmac("sha256", key).update("ruby-jurgen-rsvp-list").digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) {
    timingSafeEqual(left, left);
    return false;
  }
  return timingSafeEqual(left, right);
}

export function cookieAllowsList(cookieValue: string | undefined): boolean {
  if (listIsOpenWithoutKey()) return true;
  const key = listKey();
  if (!key || !cookieValue) return false;
  return safeEqual(cookieValue, sessionToken(key));
}

export function requestIsSameOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin" || site === "none";
  const origin = request.headers.get("origin");
  return Boolean(origin);
}
