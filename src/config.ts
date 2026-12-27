/**
 * Wedding invitation copy that is still being finalised.
 * Update the values below and republish. Nothing else needs to change.
 *
 * Draft placeholders from the original invitation, and the defaults used now:
 * - Sunday pontoon time          was [TIME]                         → "Time to follow"
 * - Where to stay                was [Where to stay: ...]           → the sentence below
 * - RSVP deadline                was [RSVP DATE]                    → "Please RSVP when you can"
 * - Contact email                was [YOUR EMAIL]                   → ruby.a.wallen@gmail.com
 */

export const siteConfig = {
  /** Shown on the Sunday pontoon card, before "· Lago pontoon". */
  pontoonTime: "Time to follow",

  /** Paragraph under "Where to stay". */
  whereToStay:
    "We're putting together our favourite nearby villas and hotels and will share booking details soon.",

  /** Line under the RSVP heading. */
  rsvpDeadline: "Please RSVP when you can",

  /** Footer contact address. */
  contactEmail: "ruby.a.wallen@gmail.com",

  /** Wedding concierge contact address. */
  conciergeEmail: "concierge@rubyandjuergen.com",
} as const;

export type SiteConfig = typeof siteConfig;
