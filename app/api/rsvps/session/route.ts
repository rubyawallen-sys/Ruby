import { cookies } from "next/headers";
import {
  RSVP_COOKIE,
  listKey,
  requestIsSameOrigin,
  safeEqual,
  sessionToken,
} from "@/src/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!requestIsSameOrigin(request)) {
    return Response.json({ error: "Please open the guest list from this site." }, { status: 403 });
  }
  const key = listKey();
  if (!key) {
    return Response.json({ error: "The guest list key is not set yet." }, { status: 503 });
  }

  let offered = "";
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    const body = (await request.json().catch(() => null)) as { key?: unknown } | null;
    offered = typeof body?.key === "string" ? body.key : "";
  } else {
    const form = await request.formData().catch(() => null);
    offered = String(form?.get("key") ?? "");
  }

  if (!safeEqual(offered.trim(), key)) {
    return Response.json({ error: "That key doesn't match." }, { status: 401 });
  }

  const jar = await cookies();
  jar.set(RSVP_COOKIE, sessionToken(key), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  if (type.includes("application/json")) return Response.json({ ok: true });
  return Response.redirect(new URL("/rsvps", request.url), 303);
}

export async function DELETE(request: Request) {
  if (!requestIsSameOrigin(request)) {
    return Response.json({ error: "Please sign out from this site." }, { status: 403 });
  }
  const jar = await cookies();
  jar.delete(RSVP_COOKIE);
  return Response.json({ ok: true });
}
