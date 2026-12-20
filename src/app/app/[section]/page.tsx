import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sections, type Section } from "@/lib/navigation";

type Props = { params: Promise<{ section: string }> };

function isSection(value: string): value is Section {
  return Object.prototype.hasOwnProperty.call(sections, value);
}

export function generateStaticParams() {
  return Object.keys(sections).map((section) => ({ section }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  return { title: isSection(section) ? sections[section].title : "Page unavailable" };
}

export default async function SectionPage({ params }: Props) {
  const { section } = await params;
  if (!isSection(section)) notFound();

  const item = sections[section];
  return (
    <div className="page-wrap">
      <div className="eyebrow"><span className="eyebrow-line" />YOUR WORKSPACE <span className="eyebrow-line" /></div>
      <div className="page-heading">
        <div>
          <p className="overline">A SPACE TO GROW</p>
          <h1>{item.title}<span className="accent-period">.</span></h1>
          <p className="page-subtitle">{item.description}</p>
        </div>
        <span className="page-chip">COMING IN {item.milestone.toUpperCase()}</span>
      </div>

      <section className="welcome-panel" aria-labelledby="welcome-title">
        <div className="panel-glow" aria-hidden="true" />
        <div className="welcome-copy">
          <span className="panel-kicker"><span className="status-dot" /> UPLIX OS · M0</span>
          <h2 id="welcome-title">A little progress,<br /><em>every day.</em></h2>
          <p>The foundation is in place. Your personal growth tools will arrive here, one milestone at a time.</p>
        </div>
        <div className="orbit-art" aria-hidden="true"><span className="orbit orbit-one" /><span className="orbit orbit-two" /><span className="orbit orbit-three" /><span className="orbit-core">U</span></div>
      </section>

      <div className="area-intro"><div><p className="overline">THE FOUR PILLARS</p><h2>Every part of you matters.</h2></div><p>One place to keep the whole picture in view.</p></div>
      <div className="area-grid" aria-label="Life areas">
        <div className="area-card career"><span className="area-icon" aria-hidden="true">↗</span><strong>Career</strong><span>Build what matters.</span></div>
        <div className="area-card spiritual"><span className="area-icon" aria-hidden="true">✦</span><strong>Spiritual</strong><span>Stay grounded.</span></div>
        <div className="area-card finance"><span className="area-icon" aria-hidden="true">₦</span><strong>Finance</strong><span>Grow with intention.</span></div>
        <div className="area-card social"><span className="area-icon" aria-hidden="true">♡</span><strong>Social</strong><span>Keep close connections.</span></div>
      </div>
    </div>
  );
}
