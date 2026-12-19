import Link from "next/link";
import { ArrowLeft, ArrowRight, Heart, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

type AuthShellProps = {
  children: ReactNode;
  mode: "login" | "signup";
  ads?: ReactNode;
};

export function AuthShell({ children, mode, ads }: AuthShellProps) {
  const isSignup = mode === "signup";

  return (
    <main className="auth-page">
      <header className="auth-header">
        <Link href="/" className="brand" aria-label="SupportBay home">
          <span className="brand-mark"><Heart size={15} fill="currentColor" /></span>
          supportbay<span className="brand-period">.</span>
        </Link>
        <Link href="/" className="auth-home-link"><ArrowLeft size={14} /> Back to home</Link>
      </header>

      <div className="auth-layout">
        <section className="auth-main">
          <div className="auth-form-wrap">
            <div className="auth-form-mark"><Sparkles size={19} /></div>
            <p className="auth-kicker">A good place to begin</p>
            <h1>{isSignup ? "Make room for your supporters." : "Welcome back."}</h1>
            <p className="auth-lede">
              {isSignup
                ? "Create your page and give your people a simple way to support what you make."
                : "Your creative corner is right where you left it."}
            </p>
            {children}
            <p className="auth-privacy">Your account is yours. Your payment details are handled securely by Whop.</p>
          </div>
        </section>

        <aside className="auth-aside">
          <div className="auth-aside-copy">
            <span className="auth-aside-symbol">✳</span>
            <h2>Good work grows<br />with good people.</h2>
            <p>Make a home for your work. Let the people who love it help you make more.</p>
          </div>
          {ads && <div className="auth-aside-ads">{ads}</div>}
          <div className="auth-preview" aria-label="Preview of a creator receiving support">
            <div className="auth-preview-card">
              <div className="auth-preview-cover"><span /><i>STUDIO NOTES</i></div>
              <div className="auth-preview-profile"><div className="auth-preview-avatar">S</div><div><strong>Sam Rivera</strong><small>Illustrator &amp; daydreamer</small></div><span className="auth-check">✦</span></div>
              <div className="auth-preview-goal"><div><strong>New studio, new stories</strong><span>68%</span></div><i><b /></i><small>$1,360 of $2,000 raised</small></div>
            </div>
            <div className="auth-thanks"><span><Heart size={14} fill="currentColor" /></span><div><strong>A little love from Jamie</strong><small>“Keep making what you make.”</small></div><b>$12</b></div>
          </div>
          <div className="auth-aside-foot"><span className="auth-avatar-row"><i>M</i><i>J</i><i>A</i></span><span>For the makers, dreamers, and doers.</span><ArrowRight size={15} /></div>
        </aside>
      </div>

      <footer className="auth-footer"><span>© SupportBay</span><div><Link href="/legal/terms">Terms</Link><Link href="/legal/privacy">Privacy</Link></div></footer>
    </main>
  );
}
