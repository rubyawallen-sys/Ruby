import { sql } from "./db";
import type { RsvpInput, RsvpRecord } from "./rsvp";

type Row = {
  id: string;
  name: string;
  phone: string;
  days: string[] | string;
  arriving: string | Date | null;
  leaving: string | Date | null;
  accommodation: string;
  dietary: string;
  song: string;
  submitted_at: string | Date;
};

function asDate(value: string | Date | null): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function asDays(value: string[] | string): RsvpRecord["days"] {
  if (Array.isArray(value)) return value as RsvpRecord["days"];
  if (typeof value === "string") {
    const trimmed = value.replace(/^{|}$/g, "");
    if (!trimmed) return [];
    return trimmed.split(",").map((part) => part.replace(/^"|"$/g, "")) as RsvpRecord["days"];
  }
  return [];
}

function mapRow(row: Row): RsvpRecord {
  const submitted = row.submitted_at instanceof Date ? row.submitted_at.toISOString() : String(row.submitted_at);
  return {
    id: row.id,
    name: row.name,
    phone: row.phone ?? "",
    days: asDays(row.days),
    arriving: asDate(row.arriving),
    leaving: asDate(row.leaving),
    accommodation: row.accommodation ?? "",
    dietary: row.dietary ?? "",
    song: row.song ?? "",
    submittedAt: submitted,
  };
}

export async function insertRsvp(input: RsvpInput): Promise<RsvpRecord> {
  const rows = await sql<Row>(
    `insert into rsvps (name, phone, days, arriving, leaving, accommodation, dietary, song)
     values ($1, $2, $3::text[], $4::date, $5::date, $6, $7, $8)
     returning id, name, phone, days, arriving, leaving, accommodation, dietary, song, submitted_at`,
    [
      input.name,
      input.phone,
      input.days,
      input.arriving,
      input.leaving,
      input.accommodation,
      input.dietary,
      input.song,
    ],
  );
  return mapRow(rows[0]);
}

export async function listRsvps(): Promise<RsvpRecord[]> {
  const rows = await sql<Row>(
    `select id, name, phone, days, arriving, leaving, accommodation, dietary, song, submitted_at
     from rsvps
     order by submitted_at desc`,
  );
  return rows.map(mapRow);
}
