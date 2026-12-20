import Link from "next/link";
import { PersonForm } from "@/features/people/components/person-form";
import { LogContactButton } from "@/features/people/components/people-controls";
import { getPeoplePageData } from "@/features/people/queries";
import { relativeContactDate } from "@/features/people/date-logic";
import { relationshipTags } from "@/features/people/schemas";

export default async function PeoplePage({ searchParams }: PageProps<"/app/people">) {
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q : "";
  const tag = typeof params.tag === "string" ? params.tag : undefined;
  const archived = params.archived === "true";
  let data: Awaited<ReturnType<typeof getPeoplePageData>>;
  try { data = await getPeoplePageData({ search, tag, archived }); } catch {
    return <section className="list-state" role="alert"><h1>People unavailable</h1><p>Your people list could not be loaded. Refresh to try again.</p></section>;
  }
  return <div className="page-wrap people-page">
    <div className="page-heading"><div><p className="overline">KEEP THE PEOPLE WHO MATTER CLOSE</p><h1>People<span className="accent-period">.</span></h1><p className="page-subtitle">A small memory aid for relationships you want to invest in.</p></div><span className="page-chip">{data.people.length} {data.people.length === 1 ? "person" : "people"}</span></div>
    <div className="people-layout">
      <aside className="people-create-panel"><p className="overline">ADD SOMEONE IMPORTANT</p><h2>Add a person</h2><p className="muted-copy">Keep the details you need to stay thoughtful.</p><PersonForm /></aside>
      <section className="people-list-panel" id="people-list">
        <div className="people-list-heading"><div><p className="overline">YOUR PEOPLE</p><h2>{archived ? "Archived" : "Follow-up list"}</h2></div><Link className="people-archive-toggle" href={archived ? "/app/people" : "/app/people?archived=true"}>{archived ? "Show active" : "Show archived"}</Link></div>
        <form className="people-filters" action="/app/people" method="get">
          <div className="field"><label htmlFor="people-search">Search by name</label><input id="people-search" type="search" name="q" defaultValue={search} placeholder="Find a person" /></div>
          <div className="field"><label htmlFor="people-tag">Relationship</label><select id="people-tag" name="tag" defaultValue={tag ?? ""}><option value="">All relationships</option>{relationshipTags.map((item) => <option value={item} key={item}>{item[0]?.toUpperCase()}{item.slice(1)}</option>)}</select></div>
          {archived && <input type="hidden" name="archived" value="true" />}
          <button className="secondary-button" type="submit">Filter people</button>
        </form>
        {data.people.length ? <ul className="people-list">{data.people.map((person) => <li className={person.dueOn ? "person-list-card is-due" : "person-list-card"} key={person.id}>
          <div className="person-list-main"><Link className="person-list-title" href={`/app/people/${person.id}`}>{person.name}</Link><span className="person-tag">{person.relationship_tag}</span>{person.dueOn && <span className="person-due-badge">Due {person.dueOn === data.today ? "today" : person.dueOn}</span>}<small>Last contact: {relativeContactDate(person.last_contact_at, data.today, data.timezone)}</small>{person.contact_rhythm_days && <small>Every {person.contact_rhythm_days} days</small>}</div>
          {!archived && <LogContactButton personId={person.id} compact />}
        </li>)}</ul> : <div className="people-empty"><span aria-hidden="true">♧</span><div><strong>{archived ? "No archived people" : search || tag ? "No people match those filters" : "Your list is still open"}</strong><p>{archived ? "People you archive will stay available here with their contact history." : "Add someone you want to remember to check in with."}</p></div></div>}
      </section>
    </div>
  </div>;
}
