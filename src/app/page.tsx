import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, ChevronRight, Heart, Play, Sparkles } from "lucide-react";

const features = [
  { icon: Heart, title: "One-time support", text: "A simple way for your audience to say thanks, whenever inspiration strikes." },
  { icon: Sparkles, title: "Monthly memberships", text: "Turn your closest supporters into a steady, reliable community." },
  { icon: ArrowUpRight, title: "Goals that move you", text: "Make the next big idea tangible with a live progress bar." },
];

export default function Home() {
  return (
    <main className="site-shell">
      <nav className="topbar">
        <Link href="/" className="brand" aria-label="SupportBay home"><span className="brand-mark"><Heart size={16} fill="currentColor" /></span>supportbay<span className="brand-period">.</span></Link>
        <div className="nav-links"><a href="#how-it-works">How it works</a><a href="#features">Features</a></div>
        <div className="nav-actions"><Link href="/sign-in" className="login-link">Log in</Link><Link href="/sign-up" className="button button-dark button-small">Create your page <ArrowRight size={15} /></Link></div>
        <Link href="/sign-up" className="mobile-cta" aria-label="Create your page"><ArrowRight size={18} /></Link>
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot" /> A little love goes a long way</div>
          <h1>Your work deserves<br />a <em>support system.</em></h1>
          <p className="hero-description">Give your audience a beautiful way to back what you do. Collect tips, build a membership, and make your next idea happen.</p>
          <div className="hero-actions"><Link href="/sign-up" className="button button-dark">Start your page <ArrowRight size={17} /></Link><Link href="/u/demo" className="text-link"><span className="play-icon"><Play size={12} fill="currentColor" /></span> See a creator page</Link></div>
          <div className="hero-note"><span className="avatar-stack"><i>M</i><i>J</i><i>A</i><i>+</i></span><span>Made for independent creators<br /><strong>and the people who believe in them.</strong></span></div>
        </div>
        <div className="hero-art" aria-label="Preview of a creator support page">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="float-note"><span className="note-heart"><Heart size={15} fill="currentColor" /></span><span><strong>You’ve got this!</strong><small>— from Jamie</small></span><b>$12</b></div>
          <div className="creator-card">
            <div className="creator-cover"><span className="cover-sun" /><span className="cover-hill hill-back" /><span className="cover-hill hill-front" /><span className="cover-label">STUDIO NOTES <span>✳</span></span></div>
            <div className="creator-body"><div className="creator-avatar">S</div><div className="creator-title"><div><h3>Sam Rivera</h3><span>Illustrator &amp; daydreamer</span></div><span className="verified">✦</span></div><p>Making colorful things for a more colorful world.</p>
              <div className="goal-head"><strong>New studio, new stories</strong><span>68%</span></div><div className="progress-track"><i /></div><div className="goal-foot"><span>$1,360 raised</span><span>of $2,000</span></div>
              <button className="support-button" type="button"><Heart size={15} fill="currentColor" /> Support Sam <ArrowRight size={15} /></button>
              <div className="supporters"><span className="tiny-avatars"><i>J</i><i>K</i><i>L</i></span><span><b>48 kind humans</b> made this possible</span><ArrowUpRight size={14} /></div>
            </div>
          </div>
          <div className="sticker sticker-star">✳</div><div className="sticker sticker-arrow"><ArrowDownRight size={22} /></div>
          <div className="float-member"><span className="member-icon"><Sparkles size={14} /></span><span><strong>Studio friend</strong><small>Monthly membership</small></span><Check size={16} /></div>
          <div className="art-caption">A home for the work you love making.</div>
        </div>
      </section>

      <section className="proof-strip"><span className="proof-label">GOOD THINGS HAPPEN WHEN<br />CREATORS GET SUPPORTED</span><span className="proof-divider" /><span className="proof-item"><b>01</b> Your own creator page</span><span className="proof-item"><b>02</b> Tips and memberships</span><span className="proof-item"><b>03</b> Payments powered by Whop</span><span className="proof-arrow"><ArrowDownRight size={19} /></span></section>

      <section className="feature-section" id="features">
        <div className="section-intro"><span className="section-kicker">EVERYTHING IN YOUR CORNER</span><h2>More making.<br /><em>Less figuring it out.</em></h2><p>SupportBay gives your community the tools to show up for you—so you can stay focused on the work.</p><Link href="/sign-up" className="underlined-link">Explore your creator page <ArrowRight size={16} /></Link></div>
        <div className="feature-list">{features.map(({ icon: Icon, title, text }, index) => <article className="feature-card" key={title}><span className={`feature-icon feature-icon-${index}`}><Icon size={20} /></span><div><h3>{title}</h3><p>{text}</p></div><ChevronRight size={18} className="feature-chevron" /></article>)}</div>
      </section>

      <section className="bottom-cta" id="how-it-works"><div className="cta-spark">✳</div><div><span className="section-kicker">YOUR PEOPLE ARE OUT THERE</span><h2>Let them show up for you.</h2><p>Set up your page in minutes. Your next idea is closer than you think.</p></div><Link href="/sign-up" className="button button-light">Make your page <ArrowRight size={17} /></Link></section>

      <footer className="footer"><Link href="/" className="brand"><span className="brand-mark"><Heart size={14} fill="currentColor" /></span>supportbay<span className="brand-period">.</span></Link><span>For the makers, dreamers, and doers.</span><div><Link href="/legal/terms">Terms</Link><Link href="/legal/privacy">Privacy</Link><span>Open source · Powered by Whop</span></div></footer>
    </main>
  );
}
