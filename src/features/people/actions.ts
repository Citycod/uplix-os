"use server";

import { revalidatePath } from "next/cache";
import { getCurrentWorkspace } from "@/features/identity/queries";
import { addCalendarDays, dateInTimezone } from "@/features/planning/date-logic";
import { logInteractionSchema, personDeleteSchema, personIdSchema, personSchema, snoozePersonSchema, type PersonInput } from "./schemas";

type ActionResult = { ok: true; personId?: string } | { ok: false; error: string };
const invalid = (error: string): ActionResult => ({ ok: false, error });

function refreshPeople(personId?: string) {
  revalidatePath("/app/people");
  revalidatePath("/app/today");
  revalidatePath("/app/add");
  revalidatePath("/app/review");
  revalidatePath("/app/dashboard");
  if (personId) revalidatePath(`/app/people/${personId}`);
}

export async function createPerson(input: PersonInput): Promise<ActionResult> {
  const parsed = personSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check the person details.");
  const { client, workspace } = await getCurrentWorkspace();
  const { data, error } = await client.from("people").insert({
    workspace_id: workspace.id,
    name: parsed.data.name,
    relationship_tag: parsed.data.relationshipTag,
    contact_rhythm_days: parsed.data.contactRhythmDays,
    next_followup_at: parsed.data.nextFollowupAt,
    notes: parsed.data.notes || null,
  }).select("id").single();
  if (error || !data) return invalid("Person could not be added. Check the details and try again.");
  refreshPeople(data.id);
  return { ok: true, personId: data.id };
}

export async function updatePerson(input: PersonInput & { personId: string }): Promise<ActionResult> {
  const parsed = personSchema.extend({ personId: personIdSchema.shape.personId }).safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Check the person details.");
  const { client, workspace } = await getCurrentWorkspace();
  const { personId, ...value } = parsed.data;
  const { data, error } = await client.from("people").update({
    name: value.name,
    relationship_tag: value.relationshipTag,
    contact_rhythm_days: value.contactRhythmDays,
    next_followup_at: value.nextFollowupAt,
    notes: value.notes || null,
  }).eq("workspace_id", workspace.id).eq("id", personId).select("id").maybeSingle();
  if (error || !data) return invalid("Person could not be updated. Refresh and try again.");
  refreshPeople(personId);
  return { ok: true, personId };
}

export async function archivePerson(input: { personId: string }): Promise<ActionResult> {
  const parsed = personIdSchema.safeParse(input);
  if (!parsed.success) return invalid("Person could not be archived.");
  const { client, workspace } = await getCurrentWorkspace();
  const { data, error } = await client.from("people").update({ archived_at: new Date().toISOString() })
    .eq("workspace_id", workspace.id).eq("id", parsed.data.personId).select("id").maybeSingle();
  if (error || !data) return invalid("Person could not be archived.");
  refreshPeople(data.id);
  return { ok: true, personId: data.id };
}

export async function restorePerson(input: { personId: string }): Promise<ActionResult> {
  const parsed = personIdSchema.safeParse(input);
  if (!parsed.success) return invalid("Person could not be restored.");
  const { client, workspace } = await getCurrentWorkspace();
  const { data, error } = await client.from("people").update({ archived_at: null })
    .eq("workspace_id", workspace.id).eq("id", parsed.data.personId).not("archived_at", "is", null).select("id").maybeSingle();
  if (error || !data) return invalid("Person could not be restored.");
  refreshPeople(data.id);
  return { ok: true, personId: data.id };
}

export async function deletePerson(input: { personId: string; confirmationName: string }): Promise<ActionResult> {
  const parsed = personDeleteSchema.safeParse(input);
  if (!parsed.success) return invalid("Type the person’s name to confirm deletion.");
  const { client, workspace } = await getCurrentWorkspace();
  const { data: person, error: personError } = await client.from("people").select("id,name")
    .eq("workspace_id", workspace.id).eq("id", parsed.data.personId).maybeSingle();
  if (personError || !person) return invalid("Person could not be found.");
  if (parsed.data.confirmationName !== person.name) return invalid("The name does not match. Nothing was deleted.");
  const { error } = await client.from("people").delete().eq("workspace_id", workspace.id).eq("id", person.id);
  if (error) return invalid("Person could not be deleted.");
  refreshPeople(person.id);
  return { ok: true, personId: person.id };
}

export async function logPersonInteraction(input: { personId: string; kind: "call" | "message" | "meeting" | "event" | "other"; note: string }): Promise<ActionResult> {
  const parsed = logInteractionSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Contact could not be logged.");
  const { client, workspace } = await getCurrentWorkspace();
  const { data: person, error: personError } = await client.from("people").select("id")
    .eq("workspace_id", workspace.id).eq("id", parsed.data.personId).is("archived_at", null).maybeSingle();
  if (personError || !person) return invalid("This person is no longer available.");
  const { error } = await client.rpc("log_interaction", {
    p_person_id: person.id,
    p_kind: parsed.data.kind,
    p_note: parsed.data.note,
    p_occurred_at: new Date().toISOString(),
  });
  if (error) return invalid("Contact could not be logged. Try again.");
  refreshPeople(person.id);
  return { ok: true, personId: person.id };
}

export async function snoozePerson(input: { personId: string; days: 1 | 3 | 7 }): Promise<ActionResult> {
  const parsed = snoozePersonSchema.safeParse(input);
  if (!parsed.success) return invalid("Follow-up could not be snoozed.");
  const { client, workspace } = await getCurrentWorkspace();
  const until = addCalendarDays(dateInTimezone(new Date(), workspace.timezone), parsed.data.days);
  const { data, error } = await client.from("people").update({ snoozed_until: until })
    .eq("workspace_id", workspace.id).eq("id", parsed.data.personId).is("archived_at", null).select("id").maybeSingle();
  if (error || !data) return invalid("Follow-up could not be snoozed.");
  refreshPeople(data.id);
  return { ok: true, personId: data.id };
}
