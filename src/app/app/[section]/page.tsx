import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { secondaryNav, sections, type Section } from "@/lib/navigation";
import { getCurrentLifeAreas } from "@/features/identity/queries";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ section: string }> };

function isSection(value: string): value is Section {
  return Object.prototype.hasOwnProperty.call(sections, value);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  return { title: isSection(section) ? sections[section].title : "Page unavailable" };
}

export default async function SectionPage({ params }: Props) {
  const { section } = await params;
  if (!isSection(section)) notFound();

  const item = sections[section];
  const today = section === "today" ? await getCurrentLifeAreas() : null;
  return (
    <div className="page-wrap">
      <div className="eyebrow"><span className="eyebrow-line" />YOUR WORKSPACE <span className="eyebrow-line" /></div>
      <div className="page-heading">
        <div>
          <p className="overline">A SPACE TO GROW</p>
          <h1>{item.title}<span className="accent-period">.</span></h1>
          <p className="page-subtitle">{item.description}</p>
        </div>
        {section !== "more" && <span className="page-chip">Coming soon</span>}
      </div>

      {section !== "more" && <section className="welcome-panel" aria-labelledby="welcome-title">
        <div className="panel-glow" aria-hidden="true" />
        <div className="welcome-copy">
          <span className="panel-kicker"><span className="status-dot" /> UPLIX OS</span>
          <h2 id="welcome-title">A little progress,<br /><em>every day.</em></h2>
          <p>Your personal growth tools will arrive here as they are ready.</p>
        </div>
        <div className="orbit-art" aria-hidden="true"><span className="orbit orbit-one" /><span className="orbit orbit-two" /><span className="orbit orbit-three" /><span className="orbit-core">U</span></div>
      </section>}

      {today && <>
        <div className="area-intro"><div><p className="overline">THE FOUR PILLARS</p><h2>Every part of you matters.</h2></div><p>One place to keep the whole picture in view.</p></div>
        {today.areas.length === 0
          ? <div className="list-state"><p>No life areas are set up yet.</p><Link href="/app/settings">Open settings</Link></div>
          : <div className="area-grid" aria-label="Life areas">
              {today.areas.map((area) => <div className={`area-card ${area.key}`} key={area.id}><span className="area-icon" aria-hidden="true">{area.key === "career" ? "↗" : area.key === "spiritual" ? "✦" : area.key === "finance" ? "₦" : "♡"}</span><strong>{area.name}</strong><span>{area.is_private ? "Private area" : "Your growth area"}</span></div>)}
            </div>}
      </>}
      {section === "more" && <section className="more-links" aria-labelledby="more-links-title">
        <div className="more-links-heading"><p className="overline">EXPLORE YOUR WORKSPACE</p><h2 id="more-links-title">More tools</h2><p>Everything else in UPLIX OS, gathered in one place.</p></div>
        <nav aria-label="More workspace sections">
          {secondaryNav.map((item) => <Link href={`/app/${item}`} key={item}><span>{sections[item].title}</span><span aria-hidden="true">→</span></Link>)}
        </nav>
      </section>}
    </div>
  );
}
