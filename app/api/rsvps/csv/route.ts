import { cookies } from "next/headers";
import { RSVP_COOKIE, cookieAllowsList } from "@/src/lib/admin-auth";
import { csvEscape, dayLabel } from "@/src/lib/rsvp";
import { listRsvps } from "@/src/lib/rsvp-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const jar = await cookies();
  if (!cookieAllowsList(jar.get(RSVP_COOKIE)?.value)) {
    return new Response("The guest list is locked.", { status: 401 });
  }

  const rows = await listRsvps();
  const header = [
    "name",
    "email",
    "phone",
    "days",
    "arriving",
    "leaving",
    "postalAddress",
    "accommodation",
    "dietary",
    "song",
    "submittedAt",
  ];
  const lines = [
    header.join(","),
    ...rows.map((row) =>
      [
        row.name,
        row.email,
        row.phone,
        row.days.map(dayLabel).join("; "),
        row.arriving ?? "",
        row.leaving ?? "",
        row.postalAddress,
        row.accommodation,
        row.dietary,
        row.song,
        row.submittedAt,
      ]
        .map((value) => csvEscape(value))
        .join(","),
    ),
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="ruby-jurgen-rsvps.csv"',
      "cache-control": "private, no-store",
    },
  });
}
