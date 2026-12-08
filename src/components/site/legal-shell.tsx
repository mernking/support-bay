import Link from "next/link";
import { Heart } from "lucide-react";
import type { ReactNode } from "react";

type LegalShellProps = {
  title: string;
  description: string;
  sections: { id: string; title: string }[];
  children: ReactNode;
};

export function LegalShell({ title, description, sections, children }: LegalShellProps) {
  return (
    <main className="legal-page">
      <header className="legal-header"><Link href="/" className="brand"><span className="brand-mark"><Heart size={15} fill="currentColor" /></span>supportbay<span className="brand-period">.</span></Link><Link href="/" className="legal-home-link">Back to SupportBay <span>↗</span></Link></header>
      <div className="legal-wrap">
        <div className="legal-intro"><p>POLICIES &amp; PRACTICES</p><h1>{title}</h1><span>{description}</span></div>
        <div className="legal-layout"><aside className="legal-toc"><p>ON THIS PAGE</p>{sections.map((section) => <a href={`#${section.id}`} key={section.id}>{section.title}</a>)}</aside><article className="legal-copy">{children}</article></div>
      </div>
      <footer className="legal-footer"><Link href="/" className="brand"><span className="brand-mark"><Heart size={13} fill="currentColor" /></span>supportbay<span className="brand-period">.</span></Link><span>For the makers, dreamers, and doers.</span><div><Link href="/legal/terms">Terms</Link><Link href="/legal/privacy">Privacy</Link></div></footer>
    </main>
  );
}
