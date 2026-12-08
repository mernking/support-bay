import { LegalShell } from "@/components/site/legal-shell";

const sections = [
  { id: "using-supportbay", title: "Using SupportBay" },
  { id: "creator-responsibilities", title: "Creator responsibilities" },
  { id: "payments", title: "Payments" },
  { id: "availability", title: "Service availability" },
  { id: "data", title: "Your data" },
];

export default function TermsPage() {
  return (
    <LegalShell title="Terms of service" description="The shared expectations for using SupportBay as a creator or supporter." sections={sections}>
      <section id="using-supportbay"><h2>Using SupportBay</h2><p>SupportBay is an open-source platform that helps creators accept support from their communities. By using a SupportBay instance, you agree to these terms and to use the service lawfully.</p></section>
      <section id="creator-responsibilities"><h2>Creator responsibilities</h2><p>Creators are responsible for the content they publish and for complying with laws that apply to their work. Keep your account credentials secure and make sure information on your creator page is accurate.</p></section>
      <section id="payments"><h2>Payments</h2><p>Payments are processed by Whop, a third-party payment processor. SupportBay does not store card or payment instrument data. Refunds, disputes, and chargebacks are handled by Whop under its terms.</p></section>
      <section id="availability"><h2>Service availability</h2><p>SupportBay is provided as-is. We work to keep the service available, but cannot guarantee uninterrupted access or that every third-party integration will always work.</p></section>
      <section id="data"><h2>Your data</h2><p>SupportBay stores account details, donation records, and messages to provide creator pages and dashboards. See the <a href="/legal/privacy">Privacy policy</a> for more information.</p></section>
      <div className="legal-callout"><strong>Questions about these terms?</strong><span>Contact the team operating your SupportBay instance for help or clarification.</span></div>
    </LegalShell>
  );
}
