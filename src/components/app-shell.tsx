"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { BookOpen, CalendarDays, CalendarRange, CircleDollarSign, ClipboardList, Leaf, LayoutDashboard, Menu, MoreHorizontal, Plus, Settings, Sparkles, Target, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { primaryNav, secondaryNav, sections, type Section } from "@/lib/navigation";
import { ConnectionStatus } from "@/components/connection-status";

const navIcons: Record<Section, LucideIcon> = {
  today: CalendarDays,
  goals: Target,
  add: Plus,
  review: ClipboardList,
  more: MoreHorizontal,
  dashboard: LayoutDashboard,
  planner: CalendarRange,
  habits: Leaf,
  wins: Sparkles,
  people: Users,
  finance: CircleDollarSign,
  books: BookOpen,
  settings: Settings,
};
function NavLink({ section, mobile = false, activeSection }: { section: Section; mobile?: boolean; activeSection: string | undefined }) {
  const Icon = navIcons[section];
  const active = activeSection === section;
  return (
    <Link className={`${mobile ? "mobile-nav-link" : "side-nav-link"}${active ? " is-active" : ""}`} href={`/app/${section}`} aria-label={sections[section].title} aria-current={active ? "page" : undefined} data-nav-label={sections[section].title}>
      <span className="nav-icon-slot"><Icon className="nav-symbol" aria-hidden="true" /></span>
      <span className="nav-label">{sections[section].title}</span>
    </Link>
  );
}

export function AppShell({ children, initialCollapsed = false }: { children: ReactNode; initialCollapsed?: boolean }) {
  const pathname = usePathname();
  const activeSection = pathname?.split("/")[2];
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  function toggleNavigation() {
    const nextCollapsed = !collapsed;
    setCollapsed(nextCollapsed);
    try {
      document.cookie = `uplix-sidebar=${nextCollapsed ? "collapsed" : "expanded"}; Path=/; Max-Age=31536000; SameSite=Lax`;
    } catch {
      // The in-memory state still works when browser storage is unavailable.
    }
  }

  return (
    <div className={`app-frame${collapsed ? " sidebar-collapsed" : ""}`}>
      <aside id="workspace-sidebar" className="sidebar" aria-label="Workspace navigation">
        <Link href="/app/today" className="brand" aria-label="UPLIX OS home">
          <span className="brand-mark" aria-hidden="true">U</span>
          <span className="brand-copy"><strong>UPLIX</strong><small>PERSONAL OS</small></span>
        </Link>
        <div className="sidebar-divider" />
        <p className="nav-caption">WORKSPACE</p>
        <nav aria-label="Main">
          {primaryNav.filter((section) => section !== "add" && section !== "more").map((section) => (
            <NavLink key={section} section={section} activeSection={activeSection} />
          ))}
        </nav>
        <p className="nav-caption nav-caption-spaced">EXPLORE</p>
        <nav aria-label="Explore">
          {secondaryNav.map((section) => <NavLink key={section} section={section} activeSection={activeSection} />)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note"><span className="status-dot" />Foundation workspace</div>
        </div>
      </aside>

      <div className="content-frame">
        <header className="topbar">
          <button className="sidebar-toggle" type="button" onClick={toggleNavigation} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} aria-controls="workspace-sidebar">
            <Menu aria-hidden="true" />
          </button>
          <Link href="/app/today" className="mobile-brand" aria-label="UPLIX OS home">
            <span className="brand-mark" aria-hidden="true">U</span><strong>UPLIX</strong>
          </Link>
          <span className="topbar-label">Your growth, one day at a time.</span>
          <ConnectionStatus />
          <Link href="/app/add" className="topbar-quick-add"><span aria-hidden="true">+</span> Add task</Link>
        </header>
        <main id="main-content" className="main-content">{children}</main>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {primaryNav.map((section) => <NavLink key={section} section={section} mobile activeSection={activeSection} />)}
      </nav>
    </div>
  );
}
