import { readFile } from "node:fs/promises";
import path from "node:path";
import { siteConfig } from "@/src/config";

export const dynamic = "force-dynamic";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function guestName(url: URL): string {
  const raw = url.searchParams.get("to") || url.searchParams.get("guest") || "";
  const name = raw
    .replace(/[^\p{L}\p{M} '&.-]/gu, "")
    .trim()
    .slice(0, 40);
  return name || "Lucy";
}

export async function GET(request: Request) {
  const guest = guestName(new URL(request.url));
  const raw = await readFile(path.join(process.cwd(), "src/invitation-body.html"), "utf8");
  const body = raw
    .replaceAll("{{GUEST_NAME}}", escapeHtml(guest))
    .replaceAll("{{PONTOON_TIME}}", escapeHtml(siteConfig.pontoonTime))
    .replaceAll("{{WHERE_TO_STAY}}", escapeHtml(siteConfig.whereToStay))
    .replaceAll("{{RSVP_DEADLINE}}", escapeHtml(siteConfig.rsvpDeadline))
    .replaceAll("{{CONTACT_EMAIL}}", escapeHtml(siteConfig.contactEmail))
    .replaceAll("{{CONCIERGE_EMAIL}}", escapeHtml(siteConfig.conciergeEmail));

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ruby and Jürgen, Bali 2027</title>
<meta name="description" content="Ruby and Jürgen are getting married on Nusa Lembongan.">
<link rel="icon" href="/assets/1c2a749a0dddb8bffef23cf632ef1b0d.png">
<link rel="preload" href="/fonts/ruby-jurgen-regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/ruby-jurgen-bold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/invitation.css">
</head>
<body>
${body}
<script src="/frames.js" defer></script>
<script src="/invitation.js" defer></script>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
