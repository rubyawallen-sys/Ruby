export const DAY_OPTIONS = [
  { id: "friday", label: "Friday · The ceremony" },
  { id: "saturday", label: "Saturday · Long lunch and party" },
  { id: "sunday", label: "Sunday · Pontoon day" },
  { id: "declined", label: "Sadly, I can't make it" },
] as const;

export type DayId = (typeof DAY_OPTIONS)[number]["id"];

export type RsvpInput = {
  name: string;
  email: string;
  phone: string;
  days: DayId[];
  arriving: string | null;
  leaving: string | null;
  postalAddress: string;
  accommodation: string;
  dietary: string;
  song: string;
};

export type RsvpRecord = RsvpInput & {
  id: string;
  submittedAt: string;
};

const DAY_IDS = new Set<string>(DAY_OPTIONS.map((d) => d.id));

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function cleanAddress(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[^\S\n]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

function cleanDate(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return value;
}

export function parseRsvp(body: unknown): { ok: true; value: RsvpInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Please fill in the RSVP form." };
  const raw = body as Record<string, unknown>;
  const name = cleanText(raw.name, 80);
  if (!name) return { ok: false, error: "Please add your name." };

  const email = cleanText(raw.email, 120).toLowerCase();
  if (!email) return { ok: false, error: "Please add your email." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Please check your email address." };
  }

  const daysRaw = Array.isArray(raw.days) ? raw.days : [];
  const days = [...new Set(daysRaw.filter((d): d is DayId => typeof d === "string" && DAY_IDS.has(d)))];
  if (days.length === 0) return { ok: false, error: "Please tell us which days you can join, or that you can't make it." };
  if (days.includes("declined") && days.length > 1) {
    return { ok: false, error: "If you can't make it, leave the other days unticked." };
  }

  const arriving = cleanDate(raw.arriving);
  const leaving = cleanDate(raw.leaving);
  if (raw.arriving && !arriving) return { ok: false, error: "Please check the arrival date." };
  if (raw.leaving && !leaving) return { ok: false, error: "Please check the leaving date." };
  if (arriving && leaving && leaving < arriving) {
    return { ok: false, error: "The leaving date is before the arrival date." };
  }

  return {
    ok: true,
    value: {
      name,
      email,
      phone: cleanText(raw.phone, 40),
      days,
      arriving,
      leaving,
      postalAddress: cleanAddress(raw.postalAddress, 400),
      accommodation: cleanText(raw.accommodation, 300),
      dietary: cleanText(raw.dietary, 300),
      song: cleanText(raw.song, 200),
    },
  };
}

export function dayLabel(id: string): string {
  return DAY_OPTIONS.find((d) => d.id === id)?.label ?? id;
}

export function csvEscape(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`;
  return safe;
}
