import { cookies } from "next/headers";
import { RSVP_COOKIE, cookieAllowsList, listIsOpenWithoutKey, listKey } from "@/src/lib/admin-auth";
import { dayLabel } from "@/src/lib/rsvp";
import { listRsvps } from "@/src/lib/rsvp-store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Guest RSVPs · Ruby and Jürgen", robots: { index: false, follow: false } };

function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Makassar",
  }).format(date);
}

export default async function RsvpsPage() {
  const jar = await cookies();
  const allowed = cookieAllowsList(jar.get(RSVP_COOKIE)?.value);
  const keyReady = listKey() !== "" || listIsOpenWithoutKey();

  if (!allowed) {
    return (
      <main className="admin">
        <h1>Guest RSVPs</h1>
        <p>This list is for Ruby and Jürgen. Enter the guest-list key to open it.</p>
        {keyReady ? (
          <form method="post" action="/api/rsvps/session" className="admin-form">
            <label>
              Guest-list key
              <input name="key" type="password" autoComplete="current-password" required />
            </label>
            <button type="submit">Open the list</button>
          </form>
        ) : (
          <p>The guest list stays locked until the list key is set for the published site.</p>
        )}
        <p><a href="/">Back to the invitation</a></p>
      </main>
    );
  }

  const rows = await listRsvps();
  const coming = rows.filter((row) => !row.days.includes("declined")).length;

  return (
    <main className="admin">
      <header className="admin-head">
        <div>
          <h1>Guest RSVPs</h1>
          <p>
            {rows.length} {rows.length === 1 ? "reply" : "replies"}
            {rows.length ? ` · ${coming} joining` : ""}
          </p>
        </div>
        <div className="admin-actions">
          <a className="admin-button" href="/api/rsvps/csv">Download CSV</a>
          <a href="/">Invitation</a>
        </div>
      </header>
      {listIsOpenWithoutKey() ? (
        <p className="admin-note">Local preview: the list is open on this machine. The published site asks for the guest-list key.</p>
      ) : null}
      {rows.length === 0 ? (
        <p>No RSVPs yet.</p>
      ) : (
        <div className="admin-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Days</th>
                <th>Arriving</th>
                <th>Leaving</th>
                <th>Postal address</th>
                <th>Stay</th>
                <th>Food</th>
                <th>Song</th>
                <th>Sent</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.name}</td>
                  <td>{row.email || "-"}</td>
                  <td>{row.phone || "-"}</td>
                  <td>{row.days.map(dayLabel).join(", ")}</td>
                  <td>{row.arriving || "-"}</td>
                  <td>{row.leaving || "-"}</td>
                  <td style={{ whiteSpace: "pre-wrap" }}>{row.postalAddress || "-"}</td>
                  <td>{row.accommodation || "-"}</td>
                  <td>{row.dietary || "-"}</td>
                  <td>{row.song || "-"}</td>
                  <td>{formatWhen(row.submittedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
