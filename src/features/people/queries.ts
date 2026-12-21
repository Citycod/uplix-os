import { getCurrentWorkspace } from "@/features/identity/queries";
import { dateInTimezone } from "@/features/planning/date-logic";
import { relationshipTagSchema } from "./schemas";

export async function getPeoplePageData(options: { search?: string; tag?: string; archived?: boolean } = {}) {
  const { client, workspace } = await getCurrentWorkspace();
  const search = options.search?.trim().slice(0, 80) ?? "";
  const tag = relationshipTagSchema.safeParse(options.tag);
  let peopleQuery = client.from("people")
    .select("id,name,relationship_tag,contact_rhythm_days,last_contact_at,next_followup_at,snoozed_until,archived_at,created_at")
    .eq("workspace_id", workspace.id)
    .order("name");
  if (options.archived) peopleQuery = peopleQuery.not("archived_at", "is", null);
  else peopleQuery = peopleQuery.is("archived_at", null);
  if (search) peopleQuery = peopleQuery.ilike("name", `%${search}%`);
  if (tag.success) peopleQuery = peopleQuery.eq("relationship_tag", tag.data);
  const [{ data: people, error }, { data: due, error: dueError }] = await Promise.all([
    peopleQuery,
    options.archived
      ? Promise.resolve({ data: [], error: null })
      : client.from("people_due").select("id,due_on").eq("workspace_id", workspace.id),
  ]);
  if (error || dueError) throw new Error("People could not be loaded.");
  const dueById = new Map((due ?? []).map((person) => [person.id, person.due_on]));
  const entries = (people ?? []).map((person) => ({ ...person, dueOn: dueById.get(person.id) ?? null }));
  entries.sort((a, b) => Number(!!b.dueOn) - Number(!!a.dueOn)
    || (a.dueOn ?? "9999-12-31").localeCompare(b.dueOn ?? "9999-12-31")
    || a.name.localeCompare(b.name));
  return { today: dateInTimezone(new Date(), workspace.timezone), timezone: workspace.timezone, people: entries, archived: !!options.archived };
}

export async function getPersonDetailData(personId: string) {
  const { client, workspace } = await getCurrentWorkspace();
  const [{ data: person, error }, { data: interactions, error: interactionError }] = await Promise.all([
    client.from("people").select("*").eq("workspace_id", workspace.id).eq("id", personId).maybeSingle(),
    client.from("interactions").select("id,occurred_at,kind,note,created_at").eq("workspace_id", workspace.id).eq("person_id", personId).order("occurred_at", { ascending: false }),
  ]);
  if (error || interactionError) throw new Error("Person details could not be loaded.");
  return { person, interactions: interactions ?? [], today: dateInTimezone(new Date(), workspace.timezone), timezone: workspace.timezone };
}

export async function getTodayPeopleData() {
  const { client, workspace } = await getCurrentWorkspace();
  const { data, error } = await client.from("people_due")
    .select("id,name,relationship_tag,last_contact_at,contact_rhythm_days,next_followup_at,due_on")
    .eq("workspace_id", workspace.id).order("due_on").order("name").limit(6);
  if (error) throw new Error("Today’s follow-ups could not be loaded.");
  const people = (data ?? []).filter((person): person is typeof person & {
    id: string; name: string; relationship_tag: string;
  } => person.id !== null && person.name !== null && person.relationship_tag !== null);
  return { people: people.slice(0, 5), hasMore: people.length > 5, today: dateInTimezone(new Date(), workspace.timezone), timezone: workspace.timezone };
}
