"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BookOpen, CalendarDays, CalendarRange, CircleDollarSign, ClipboardList, Leaf, LayoutDashboard, Menu, MoreHorizontal, Plus, Settings, Sparkles, Target, Users } from "lucide-react";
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
function NavLink({ section, mobile = false, activeSection, onNavigate }: { section: Section; mobile?: boolean; activeSection: string | undefined; onNavigate?: () => void }) {
  const Icon = navIcons[section];
  const active = activeSection === section;
  return (
    <Link className={`${mobile ? "mobile-nav-link" : "side-nav-link"}${active ? " is-active" : ""}`} href={`/app/${section}`} aria-current={active ? "page" : undefined} onClick={onNavigate}>
      <Icon className="nav-symbol" aria-hidden="true" />
      <span>{sections[section].title}</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const activeSection = pathname?.split("/")[2];
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 760px)");
    const updateViewport = () => setIsMobile(media.matches);
    updateViewport();
    media.addEventListener("change", updateViewport);
    return () => media.removeEventListener("change", updateViewport);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [drawerOpen]);

  function toggleNavigation() {
    if (window.matchMedia("(max-width: 760px)").matches) {
      setDrawerOpen((open) => !open);
      return;
    }
    setCollapsed((isCollapsed) => !isCollapsed);
  }

  return (
    <div className={`app-frame${collapsed ? " sidebar-collapsed" : ""}`}>
      {drawerOpen && <button className="sidebar-backdrop" type="button" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} />}
      <aside id="workspace-sidebar" className={`sidebar${drawerOpen ? " is-open" : ""}`} aria-label="Workspace navigation">
        <Link href="/app/today" className="brand" aria-label="UPLIX OS home">
          <span className="brand-mark" aria-hidden="true">U</span>
          <span className="brand-copy"><strong>UPLIX</strong><small>PERSONAL OS</small></span>
        </Link>
        <div className="sidebar-divider" />
        <p className="nav-caption">WORKSPACE</p>
        <nav aria-label="Main">
          {primaryNav.filter((section) => section !== "add" && section !== "more").map((section) => (
            <NavLink key={section} section={section} activeSection={activeSection} onNavigate={() => setDrawerOpen(false)} />
          ))}
        </nav>
        <p className="nav-caption nav-caption-spaced">EXPLORE</p>
        <nav aria-label="Explore">
          {secondaryNav.map((section) => <NavLink key={section} section={section} activeSection={activeSection} onNavigate={() => setDrawerOpen(false)} />)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note"><span className="status-dot" />Foundation workspace</div>
        </div>
      </aside>

      <div className="content-frame">
        <header className="topbar">
          <button className="sidebar-toggle" type="button" onClick={toggleNavigation} aria-label={isMobile ? drawerOpen ? "Close navigation" : "Open navigation" : collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={isMobile ? drawerOpen : !collapsed} aria-controls="workspace-sidebar">
            <Menu aria-hidden="true" />
          </button>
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
        {primaryNav.map((section) => <NavLink key={section} section={section} mobile activeSection={activeSection} />)}
      </nav>
    </div>
  );
}
