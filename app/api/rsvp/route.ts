import { insertRsvp } from "@/src/lib/rsvp-store";
import { parseRsvp } from "@/src/lib/rsvp";
import { sendConfirmationEmail } from "@/src/lib/rsvp-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const hits = new Map<string, number[]>();

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  return forwarded.split(",")[0]?.trim() || "local";
}

function limited(key: string): boolean {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= 8) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > 10000) {
    return Response.json({ error: "That RSVP is too long." }, { status: 413 });
  }
  if (limited(clientKey(request))) {
    return Response.json({ error: "Please wait a little before sending another RSVP." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Please fill in the RSVP form." }, { status: 400 });
  }

  // Honeypot: real guests never see or fill this field.
  if (body && typeof body === "object" && "website" in body && String((body as { website?: unknown }).website ?? "").trim()) {
    return Response.json({ ok: true });
  }

  const parsed = parseRsvp(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  try {
    const saved = await insertRsvp(parsed.value);
    const email = await sendConfirmationEmail(parsed.value);
    return Response.json({
      ok: true,
      id: saved.id,
      submittedAt: saved.submittedAt,
      emailSent: email.sent,
      emailConfigured: email.configured,
    });
  } catch {
    return Response.json({ error: "We couldn't save that just now. Please try again." }, { status: 500 });
  }
}
