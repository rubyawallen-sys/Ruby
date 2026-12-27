create table if not exists rsvps (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null default '',
  days text[] not null default '{}',
  arriving date,
  leaving date,
  accommodation text not null default '',
  dietary text not null default '',
  song text not null default '',
  submitted_at timestamptz not null default now()
);

create index if not exists rsvps_submitted_at_idx on rsvps (submitted_at desc);
