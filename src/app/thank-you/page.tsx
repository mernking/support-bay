import Link from "next/link";
import { ArrowRight, Heart, Sparkles } from "lucide-react";

export default function ThankYouPage() {
  return (
    <main className="thank-you-page">
      <header className="thank-you-header"><Link href="/" className="brand"><span className="brand-mark"><Heart size={14} fill="currentColor" /></span>supportbay<span className="brand-period">.</span></Link></header>
      <section className="thank-you-card"><span className="thank-you-icon"><Sparkles size={22} /></span><p className="project-detail-kicker">A LITTLE LOVE GOES A LONG WAY</p><h1>You’re part of what comes next.</h1><p>Thanks for backing a creator. Your support helps good work keep moving.</p><Link href="/" className="dash-action">Back to SupportBay <ArrowRight size={14} /></Link><p className="subscription-help" style={{marginTop:14}}>Monthly supporter? <Link href="/subscription" style={{color:"#637b39",fontWeight:650,textDecoration:"underline"}}>Manage or cancel your subscription</Link></p></section>
      <footer className="thank-you-foot">Payments securely processed by Whop.</footer>
    </main>
  );
}
