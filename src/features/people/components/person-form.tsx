"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createPerson, updatePerson } from "../actions";
import { personSchema, relationshipTags, type PersonInput } from "../schemas";

type ExistingPerson = PersonInput & { id: string };

export function PersonForm({ person }: { person?: ExistingPerson }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<PersonInput>({
    resolver: zodResolver(personSchema),
    defaultValues: person ?? { name: "", relationshipTag: "friend", contactRhythmDays: null, nextFollowupAt: null, notes: "" },
  });

  function submit(value: PersonInput) {
    setMessage("");
    startTransition(async () => {
      const result = person ? await updatePerson({ ...value, personId: person.id }) : await createPerson(value);
      if (!result.ok) { setMessage(result.error); return; }
      if (!person && result.personId) router.push(`/app/people/${result.personId}`);
      else { setMessage("Person updated."); router.refresh(); }
    });
  }

  return <form className="person-form" onSubmit={handleSubmit(submit)} noValidate>
    <div className="field"><label htmlFor={`person-name-${person?.id ?? "new"}`}>Name</label><input id={`person-name-${person?.id ?? "new"}`} autoComplete="name" maxLength={160} {...register("name")} aria-invalid={!!errors.name} />{errors.name && <p className="field-error">{errors.name.message}</p>}</div>
    <div className="person-form-row">
      <div className="field"><label htmlFor={`person-tag-${person?.id ?? "new"}`}>Relationship</label><select id={`person-tag-${person?.id ?? "new"}`} {...register("relationshipTag")}>{relationshipTags.map((tag) => <option value={tag} key={tag}>{tag[0]?.toUpperCase()}{tag.slice(1)}</option>)}</select></div>
      <div className="field"><label htmlFor={`person-rhythm-${person?.id ?? "new"}`}>Contact rhythm <span className="field-hint">Days, 7 to 365</span></label><input id={`person-rhythm-${person?.id ?? "new"}`} type="number" min="7" max="365" placeholder="No reminder" {...register("contactRhythmDays", { setValueAs: (value) => value === "" ? null : Number(value) })} aria-invalid={!!errors.contactRhythmDays} />{errors.contactRhythmDays && <p className="field-error">{errors.contactRhythmDays.message}</p>}</div>
    </div>
    <div className="field"><label htmlFor={`person-followup-${person?.id ?? "new"}`}>Next follow-up date <span className="field-hint">Optional</span></label><input id={`person-followup-${person?.id ?? "new"}`} type="date" {...register("nextFollowupAt", { setValueAs: (value) => value || null })} aria-invalid={!!errors.nextFollowupAt} />{errors.nextFollowupAt && <p className="field-error">{errors.nextFollowupAt.message}</p>}</div>
    <div className="field"><label htmlFor={`person-notes-${person?.id ?? "new"}`}>Private notes <span className="field-hint">Only in this workspace</span></label><textarea id={`person-notes-${person?.id ?? "new"}`} rows={4} maxLength={4000} {...register("notes")} /></div>
    {message && <p className="form-success" role="status">{message}</p>}
    <button className="secondary-button" type="submit" disabled={isSubmitting || pending}>{isSubmitting || pending ? "Saving…" : person ? "Save changes" : "Add person"}</button>
  </form>;
}
