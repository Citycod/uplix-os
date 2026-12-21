"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { archivePerson, deletePerson, logPersonInteraction, restorePerson, snoozePerson } from "../actions";
import type { InteractionKind } from "../schemas";

const interactionKinds: { value: InteractionKind; label: string }[] = [
  { value: "message", label: "Message" }, { value: "call", label: "Call" },
  { value: "meeting", label: "Meeting" }, { value: "event", label: "Event" }, { value: "other", label: "Other" },
];

export function LogContactButton({ personId, compact = false }: { personId: string; compact?: boolean }) {
  const router = useRouter();
  const [kind, setKind] = useState<InteractionKind>("message");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  function log() {
    setMessage("");
    startTransition(async () => {
      const result = await logPersonInteraction({ personId, kind, note });
      setMessage(result.ok ? "Contact logged." : result.error);
      if (result.ok) { setNote(""); router.refresh(); }
    });
  }
  return <div className={compact ? "person-contact-control is-compact" : "person-contact-control"}>
    <details className="person-contact-options"><summary>Optional note</summary>
      <label htmlFor={`contact-kind-${personId}`}>Contact type</label>
      <select id={`contact-kind-${personId}`} value={kind} onChange={(event) => setKind(event.target.value as InteractionKind)}>{interactionKinds.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
      <label htmlFor={`contact-note-${personId}`}>Private note</label>
      <textarea id={`contact-note-${personId}`} rows={2} maxLength={2000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="What would you like to remember?" />
    </details>
    <button className="secondary-button" type="button" onClick={log} disabled={pending}>{pending ? "Logging…" : "Log contact"}</button>
    {message && <span className="person-action-message" role="status">{message}</span>}
  </div>;
}

function SnoozeButton({ personId, days, label }: { personId: string; days: 1 | 3 | 7; label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  function snooze() {
    setMessage("");
    startTransition(async () => {
      const result = await snoozePerson({ personId, days });
      setMessage(result.ok ? `${label}.` : result.error);
      if (result.ok) router.refresh();
    });
  }
  return <span className="person-snooze-wrap"><button className="text-button person-snooze-button" type="button" onClick={snooze} disabled={pending} aria-label={`${label} follow-up`}>{pending ? "Saving…" : label}</button>{message && <small className="person-action-message" role="status">{message}</small>}</span>;
}

export function FollowupActions({ personId }: { personId: string }) {
  return <div className="followup-actions"><LogContactButton personId={personId} compact /><SnoozeButton personId={personId} days={3} label="Snooze 3 days" /><SnoozeButton personId={personId} days={7} label="Snooze 7 days" /><SnoozeButton personId={personId} days={1} label="Not now" /></div>;
}

export function ArchivePersonButton({ personId }: { personId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  function archive() {
    if (!window.confirm("Archive this person? Their contact history will be kept.")) return;
    startTransition(async () => {
      const result = await archivePerson({ personId });
      setMessage(result.ok ? "Person archived. Contact history is kept." : result.error);
      if (result.ok) router.push("/app/people");
    });
  }
  return <div className="person-danger-action"><button className="text-button" type="button" onClick={archive} disabled={pending}>{pending ? "Archiving…" : "Archive person"}</button>{message && <span role="status">{message}</span>}</div>;
}

export function RestorePersonButton({ personId }: { personId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  function restore() {
    startTransition(async () => {
      const result = await restorePerson({ personId });
      setMessage(result.ok ? "Person restored." : result.error);
      if (result.ok) { router.push(`/app/people/${personId}`); router.refresh(); }
    });
  }
  return <div className="person-danger-action"><button className="secondary-button" type="button" onClick={restore} disabled={pending}>{pending ? "Restoring…" : "Restore person"}</button>{message && <span role="status">{message}</span>}</div>;
}

export function DeletePersonForm({ personId, personName }: { personId: string; personName: string }) {
  const router = useRouter();
  const [confirmationName, setConfirmationName] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  function remove() {
    setMessage("");
    startTransition(async () => {
      const result = await deletePerson({ personId, confirmationName });
      if (!result.ok) { setMessage(result.error); return; }
      router.push("/app/people");
      router.refresh();
    });
  }
  return <details className="person-delete-panel"><summary>Delete person and contact history</summary>
    <p>This permanently deletes the person and their interactions. Type <strong>{personName}</strong> to confirm.</p>
    <label htmlFor={`delete-person-${personId}`}>Person name</label>
    <input id={`delete-person-${personId}`} value={confirmationName} onChange={(event) => setConfirmationName(event.target.value)} autoComplete="off" />
    <button className="danger-button" type="button" onClick={remove} disabled={pending || confirmationName !== personName}>{pending ? "Deleting…" : "Delete person"}</button>
    {message && <p role="alert">{message}</p>}
  </details>;
}
