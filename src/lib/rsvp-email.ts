import { siteConfig } from "@/src/config";
import type { RsvpInput } from "./rsvp";

const DEFAULT_FROM = `Island Concierge <${siteConfig.conciergeEmail}>`;

export type ConfirmationEmailResult = {
  sent: boolean;
  configured: boolean;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function mailConfig(): { apiKey: string; from: string; replyTo: string } {
  const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM;
  const replyMatch = from.match(/<([^>]+)>/);
  return {
    apiKey: process.env.RESEND_API_KEY?.trim() ?? "",
    from,
    replyTo: replyMatch?.[1] || siteConfig.conciergeEmail,
  };
}

export function confirmationMailConfigured(): boolean {
  return mailConfig().apiKey !== "";
}

function attendingCopy(name: string): { subject: string; text: string; html: string } {
  const safeName = escapeHtml(name);
  const text = [
    `Dear ${name},`,
    "",
    "We've got your RSVP, and we can't wait to celebrate with you on Nusa Lembongan.",
    "",
    "The wedding weekend is 23 to 25 July 2027 on Nusa Lembongan, Bali.",
    "",
    "Friday 23 July: the ceremony on the parents' land near Sandy Bay. Please arrive at 4:15pm. Dress: elevated island cocktail.",
    "Saturday 24 July: long lunch from 3pm, then a party into the night. Dress: all white and tonal neutrals, no champagne.",
    "Sunday 25 July: Lago's pontoon, with swimming, drinks and one more dance. Dress: swimwear, cover-ups, and sunnies.",
    "",
    "Getting there: fly into Bali (Denpasar), then take the fast boat from Sanur to Nusa Lembongan. We'd love you to stay the whole weekend, arriving by Friday morning and leaving on Monday 26 July.",
    "",
    `Island Concierge can help with travel, stays, boat times, and any Lembongan questions. Write to ${siteConfig.conciergeEmail}.`,
    "",
    `If you need Ruby or Jürgen, write to ${siteConfig.contactEmail}.`,
    "",
    "See you in Bali,",
    "Ruby and Jürgen",
  ].join("\n");

  const html = `
    <div style="font-family: Georgia, serif; color: #2a2926; line-height: 1.55; max-width: 560px;">
      <p>Dear ${safeName},</p>
      <p>We've got your RSVP, and we can't wait to celebrate with you on Nusa Lembongan.</p>
      <p>The wedding weekend is <strong>23 to 25 July 2027</strong> on Nusa Lembongan, Bali.</p>
      <p><strong>Friday 23 July:</strong> the ceremony on the parents' land near Sandy Bay. Please arrive at 4:15pm. Dress: elevated island cocktail.</p>
      <p><strong>Saturday 24 July:</strong> long lunch from 3pm, then a party into the night. Dress: all white and tonal neutrals, no champagne.</p>
      <p><strong>Sunday 25 July:</strong> Lago's pontoon, with swimming, drinks and one more dance. Dress: swimwear, cover-ups, and sunnies.</p>
      <p><strong>Getting there:</strong> fly into Bali (Denpasar), then take the fast boat from Sanur to Nusa Lembongan. We'd love you to stay the whole weekend, arriving by Friday morning and leaving on Monday 26 July.</p>
      <p><strong>Island Concierge</strong> can help with travel, stays, boat times, and any Lembongan questions. Write to <a href="mailto:${escapeHtml(siteConfig.conciergeEmail)}">${escapeHtml(siteConfig.conciergeEmail)}</a>.</p>
      <p>If you need Ruby or Jürgen, write to ${escapeHtml(siteConfig.contactEmail)}.</p>
      <p>See you in Bali,<br>Ruby and Jürgen</p>
    </div>
  `;

  return {
    subject: "Your RSVP for Ruby and Jürgen on Nusa Lembongan",
    text,
    html,
  };
}

function declinedCopy(name: string): { subject: string; text: string; html: string } {
  const safeName = escapeHtml(name);
  const text = [
    `Dear ${name},`,
    "",
    "Thank you for letting us know. We'll miss you, and we're glad you wrote.",
    "",
    `If anything changes, Island Concierge can still help with travel, stays, and island questions. Write to ${siteConfig.conciergeEmail}.`,
    "",
    `You can also write to Ruby or Jürgen at ${siteConfig.contactEmail}.`,
    "",
    "With love,",
    "Ruby and Jürgen",
  ].join("\n");

  const html = `
    <div style="font-family: Georgia, serif; color: #2a2926; line-height: 1.55; max-width: 560px;">
      <p>Dear ${safeName},</p>
      <p>Thank you for letting us know. We'll miss you, and we're glad you wrote.</p>
      <p>If anything changes, <strong>Island Concierge</strong> can still help with travel, stays, and island questions. Write to <a href="mailto:${escapeHtml(siteConfig.conciergeEmail)}">${escapeHtml(siteConfig.conciergeEmail)}</a>.</p>
      <p>You can also write to Ruby or Jürgen at ${escapeHtml(siteConfig.contactEmail)}.</p>
      <p>With love,<br>Ruby and Jürgen</p>
    </div>
  `;

  return {
    subject: "Thank you for your reply to Ruby and Jürgen",
    text,
    html,
  };
}

export async function sendConfirmationEmail(input: RsvpInput): Promise<ConfirmationEmailResult> {
  const { apiKey, from, replyTo } = mailConfig();
  if (!apiKey) return { sent: false, configured: false };

  const copy = input.days.includes("declined") ? declinedCopy(input.name) : attendingCopy(input.name);

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        reply_to: replyTo,
        to: [input.email],
        subject: copy.subject,
        text: copy.text,
        html: copy.html,
      }),
    });
    if (!response.ok) return { sent: false, configured: true };
    return { sent: true, configured: true };
  } catch {
    return { sent: false, configured: true };
  }
}
