"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ExternalLink, FolderKanban, Heart, Wallet, House, LogOut, Menu, Settings, Users, X } from "lucide-react";
import { useState } from "react";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: House },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/projects", label: "Projects", icon: FolderKanban },
  { href: "/dashboard/memberships", label: "Memberships", icon: Users },
  { href: "/dashboard/payments", label: "Payments", icon: Wallet },
  { href: "/dashboard/settings", label: "Page settings", icon: Settings },
];

type DashboardShellProps = {
  children: React.ReactNode;
  name: string;
  username: string;
};

export function DashboardShell({ children, name, username }: DashboardShellProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/sign-in";
  }

  return (
    <div className="dashboard-root">
      {isOpen && <button className="dashboard-scrim" onClick={() => setIsOpen(false)} aria-label="Close navigation" />}
      <aside className={`dashboard-sidebar${isOpen ? " dashboard-sidebar-open" : ""}`}>
        <div className="dashboard-brand-row">
          <Link href="/" className="brand" onClick={() => setIsOpen(false)}><span className="brand-mark"><Heart size={15} fill="currentColor" /></span>supportbay<span className="brand-period">.</span></Link>
          <button className="dashboard-close" onClick={() => setIsOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <div className="dashboard-space-label">CREATOR SPACE</div>
        <nav className="dashboard-nav" aria-label="Dashboard navigation">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
            return <Link key={href} href={href} onClick={() => setIsOpen(false)} className={`dashboard-nav-link${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{active && <i />}</Link>;
          })}
        </nav>
        <div className="dashboard-side-spacer" />
        <Link href={`/u/${username}`} target="_blank" className="dashboard-public-link" onClick={() => setIsOpen(false)}><span><ExternalLink size={15} /></span><span><b>View your page</b><small>supportbay.com/u/{username}</small></span></Link>
        <div className="dashboard-user">
          <span className="dashboard-user-avatar">{name.slice(0, 1).toUpperCase()}</span>
          <span className="dashboard-user-info"><b>{name}</b><small>Creator account</small></span>
          <button onClick={handleLogout} aria-label="Log out" title="Log out"><LogOut size={16} /></button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <button className="dashboard-menu-toggle" onClick={() => setIsOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <div className="dashboard-topbar-label"><span className="dashboard-live-dot" /> Creator workspace</div>
          <Link href={`/u/${username}`} target="_blank" className="dashboard-topbar-preview">Preview page <ExternalLink size={14} /></Link>
        </header>
        <div className="dashboard-content">{children}</div>
      </main>
    </div>
  );
}
