import Link from "next/link";
import type { ReactNode } from "react";
import { BookOpen, CalendarDays, CalendarRange, CircleDollarSign, ClipboardList, Leaf, LayoutDashboard, MoreHorizontal, Plus, Settings, Sparkles, Target, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { primaryNav, secondaryNav, sections, type Section } from "@/lib/navigation";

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
function NavLink({ section, mobile = false }: { section: Section; mobile?: boolean }) {
  const Icon = navIcons[section];
  return (
    <Link className={mobile ? "mobile-nav-link" : "side-nav-link"} href={`/app/${section}`}>
      <Icon className="nav-symbol" aria-hidden="true" />
      <span>{sections[section].title}</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-frame">
      <aside className="sidebar" aria-label="Desktop navigation">
        <Link href="/app/today" className="brand" aria-label="UPLIX OS home">
          <span className="brand-mark" aria-hidden="true">U</span>
          <span className="brand-copy"><strong>UPLIX</strong><small>PERSONAL OS</small></span>
        </Link>
        <div className="sidebar-divider" />
        <p className="nav-caption">WORKSPACE</p>
        <nav aria-label="Main">
          {primaryNav.filter((section) => section !== "add" && section !== "more").map((section) => (
            <NavLink key={section} section={section} />
          ))}
        </nav>
        <p className="nav-caption nav-caption-spaced">EXPLORE</p>
        <nav aria-label="Explore">
          {secondaryNav.map((section) => <NavLink key={section} section={section} />)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note"><span className="status-dot" />Foundation workspace</div>
        </div>
      </aside>

      <div className="content-frame">
        <header className="topbar">
          <Link href="/app/today" className="mobile-brand" aria-label="UPLIX OS home">
            <span className="brand-mark" aria-hidden="true">U</span><strong>UPLIX</strong>
          </Link>
          <span className="topbar-label">Your growth, one day at a time.</span>
          <Link href="/app/add" className="topbar-quick-add"><span aria-hidden="true">+</span> Add task</Link>
          <span className="topbar-badge">FOUNDATION</span>
        </header>
        <main id="main-content" className="main-content">{children}</main>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {primaryNav.map((section) => <NavLink key={section} section={section} mobile />)}
      </nav>
    </div>
  );
}
