import { LegalShell } from "@/components/site/legal-shell";

const sections = [
  { id: "information", title: "Information we store" },
  { id: "payments", title: "Payment information" },
  { id: "storage", title: "Storage and retention" },
  { id: "your-rights", title: "Your requests" },
];

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy policy" description="A straightforward explanation of the information SupportBay stores to run creator pages and support." sections={sections}>
      <section id="information"><h2>Information we store</h2><p>SupportBay stores account details, donation records, and supporter messages that you provide while using the service. Creators can see the support activity associated with their page.</p></section>
      <section id="payments"><h2>Payment information</h2><p>Payments are processed by Whop. SupportBay does not store card numbers or other payment instrument details. Whop’s privacy policy applies to information handled during payment processing.</p></section>
      <section id="storage"><h2>Storage and retention</h2><p>Account and support records are stored in a PostgreSQL database so SupportBay can provide creator pages, dashboards, and support history. We retain these records while they are needed to provide the service.</p></section>
      <section id="your-rights"><h2>Your requests</h2><p>You can request deletion of your account and associated data by contacting the SupportBay team.</p><p>For questions about this policy, contact the team that operates your SupportBay instance.</p></section>
      <div className="legal-callout"><strong>In short</strong><span>Your payment details stay with the payment processor. SupportBay keeps the account and support history needed to run the service.</span></div>
    </LegalShell>
  );
}
