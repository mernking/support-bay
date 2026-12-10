import { getCurrentCreator } from "@/lib/current-creator";
import { redirect } from "next/navigation";
import { getCreatorEarnings } from "@/lib/creator-payouts";
import { PayoutRequestForm } from "@/components/dashboard/payout-request-form";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const statusLabel: Record<string, string> = { requested: "Requested", processing: "Processing in Whop", paid: "Paid out", failed: "Failed" };

export default async function PaymentsPage() {
  const creator = await getCurrentCreator();
  if (!creator) redirect("/sign-in");
  const earnings = await getCreatorEarnings(creator.profile.id);

  return (
    <div className="dash-page">
      <div className="dash-heading"><div><p className="dash-overline">Your money, clearly tracked</p><h1 className="dash-title">Payments</h1><p className="dash-summary">See everything you’ve been paid so far, what’s available, and request a payout from Whop.</p></div></div>

      <section className="dash-stat-grid" aria-label="Payment totals">
        <article className="dash-stat"><p className="dash-stat-label">Total paid to you</p><p className="dash-stat-value">{money(earnings.paidTotalCents)}</p><p className="dash-stat-note">{earnings.paid.length} completed contributions</p></article>
        <article className="dash-stat"><p className="dash-stat-label">Available to request</p><p className="dash-stat-value">{money(earnings.availableCents)}</p><p className="dash-stat-note">Ready for payout</p></article>
        <article className="dash-stat"><p className="dash-stat-label">Already paid out</p><p className="dash-stat-value">{money(earnings.paidOutTotalCents)}</p><p className="dash-stat-note">{money(earnings.requestedTotalCents)} currently in a request</p></article>
      </section>

      <div className="dash-settings-grid">
        <section className="dash-panel">
          <div className="dash-panel-head"><h2 className="dash-panel-title">Request a payment from Whop</h2></div>
          <PayoutRequestForm availableCents={earnings.availableCents} />
        </section>

        <section className="dash-panel">
          <div className="dash-panel-head"><h2 className="dash-panel-title">Your payout requests</h2><span className="dash-summary">{earnings.requests.length} total</span></div>
          {earnings.requests.length ? (
            <ul className="dash-list">
              {earnings.requests.map((request) => (
                <li className="dash-list-item" key={request.id}>
                  <span className="dash-list-copy">
                    <strong>{money(request.amountCents)}</strong>
                    <small>{new Date(request.createdAt).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}{request.note ? ` · ${request.note}` : ""}</small>
                  </span>
                  <span className={`dash-status${request.status === "paid" ? "" : request.status === "failed" ? " inactive" : ""}`}>{statusLabel[request.status] ?? request.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="dash-empty"><strong>No payout requests yet.</strong>When you’re ready, request part or all of your available balance above.</div>
          )}
        </section>
      </div>

      <section className="dash-panel mt-4">
        <div className="dash-panel-head"><h2 className="dash-panel-title">Every contribution you’ve received</h2><span className="dash-summary">{earnings.allDonations.length} records</span></div>
        {earnings.allDonations.length ? (
          <div className="overflow-x-auto">
            <table className="dash-table">
              <thead><tr><th>SUPPORTER</th><th>FOR</th><th>DATE</th><th>STATUS</th><th>AMOUNT</th></tr></thead>
              <tbody>
                {earnings.allDonations.slice(0, 20).map((donation) => {
                  const name = donation.isAnonymous ? "Anonymous" : donation.supporterName || "A supporter";
                  return (
                    <tr key={donation.id}>
                      <td><span className="dash-person"><i className="dash-person-avatar">{name.slice(0, 1).toUpperCase()}</i>{name}</span></td>
                      <td>{donation.projectId ? "Project support" : "Creator support"}</td>
                      <td>{new Date(donation.createdAt).toLocaleDateString("en", { month: "short", day: "numeric" })}</td>
                      <td><span className={`dash-status${donation.status === "completed" ? "" : " inactive"}`}>{donation.status}</span></td>
                      <td><strong>{money(donation.amountCents)}</strong></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="dash-empty"><strong>Nothing here yet.</strong>Every completed contribution — one-time and monthly renewals — will show up in this list.</div>
        )}
      </section>
    </div>
  );
}
