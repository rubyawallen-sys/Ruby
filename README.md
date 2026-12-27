# Ruby and Jürgen, Bali wedding invitation

Interactive invitation for Ruby and Jürgen's wedding on Nusa Lembongan, 23 July 2027.

## Update the draft details

Edit `src/config.ts`:

- `pontoonTime`: Sunday pontoon time
- `whereToStay`: where-to-stay paragraph
- `rsvpDeadline`: line under the RSVP heading
- `contactEmail`: footer email
- `conciergeEmail`: Island Concierge email

## Guest links

- `/`: invitation
- `/?to=Alex` or `/?guest=Alex`: postcard addressed to that guest
- `/rsvps`: guest list for Ruby and Jürgen. On the published site this page asks for the guest-list key, because it holds phone numbers and other private replies.
- `/api/rsvps/csv`: CSV download of every RSVP, using the same key.

## Local development

```bash
npm install
env -u DATABASE_URL npm run dev
```

Local RSVPs are stored in `.pglite/`. The published app uses its own Postgres database.

## RSVP fields

Each reply stores name, email, phone, days, arriving, leaving, postal address, accommodation, dietary notes, song, and the time it was sent.
