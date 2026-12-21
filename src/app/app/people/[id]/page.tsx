import Link from "next/link";
import { notFound } from "next/navigation";
import { ArchivePersonButton, DeletePersonForm, LogContactButton, RestorePersonButton } from "@/features/people/components/people-controls";
import { PersonForm } from "@/features/people/components/person-form";
import { getPersonDetailData } from "@/features/people/queries";
import type { RelationshipTag } from "@/features/people/schemas";

export default async function PersonDetailPage({ params }: PageProps<"/app/people/[id]">) {
  const { id } = await params;
  let data: Awaited<ReturnType<typeof getPersonDetailData>>;
  try { data = await getPersonDetailData(id); } catch {
    return <section className="list-state" role="alert"><h1>Person unavailable</h1><p>This person’s details could not be loaded. Refresh to try again.</p></section>;
  }
  if (!data.person) notFound();
  const { person, interactions } = data;
  const personInput = {
    name: person.name,
    relationshipTag: person.relationship_tag as RelationshipTag,
    contactRhythmDays: person.contact_rhythm_days,
    nextFollowupAt: person.next_followup_at,
    notes: person.notes ?? "",
  };
  return <div className="page-wrap person-detail-page">
    <Link className="back-link" href="/app/people">← All people</Link>
    <div className="page-heading"><div><p className="overline">{person.relationship_tag.toUpperCase()}</p><h1>{person.name}<span className="accent-period">.</span></h1><p className="page-subtitle">{person.contact_rhythm_days ? `A check-in about every ${person.contact_rhythm_days} days.` : "No contact reminder set."}</p></div>{person.archived_at ? <span className="page-chip">Archived</span> : <LogContactButton personId={person.id} />}</div>
    <div className="person-detail-layout">
      <section className="person-profile-panel"><p className="overline">PERSON DETAILS</p><h2>Edit details</h2><PersonForm person={{ id: person.id, ...personInput }} />
        {person.archived_at ? <RestorePersonButton personId={person.id} /> : <ArchivePersonButton personId={person.id} />}
        <DeletePersonForm personId={person.id} personName={person.name} />
      </section>
      <section className="person-timeline-panel"><div className="people-list-heading"><div><p className="overline">PRIVATE HISTORY</p><h2>Contact timeline</h2></div><span className="section-count">{interactions.length} logged</span></div>
        {interactions.length ? <ol className="interaction-timeline">{interactions.map((interaction) => <li key={interaction.id}><span className="interaction-marker" aria-hidden="true" /><div><div className="interaction-heading"><strong>{interaction.kind}</strong><time dateTime={interaction.occurred_at}>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: data.timezone }).format(new Date(interaction.occurred_at))}</time></div>{interaction.note && <p>{interaction.note}</p>}</div></li>)}</ol> : <div className="people-empty"><span aria-hidden="true">◷</span><div><strong>No contact logged yet</strong><p>Log a call, message, meeting, or event to start the timeline.</p></div></div>}
      </section>
    </div>
  </div>;
}
