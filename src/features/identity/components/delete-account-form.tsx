"use client";

import { useState, useTransition } from "react";
import { deleteOwnAccount } from "../actions";

export function DeleteAccountForm({ email }: { email: string }) {
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    startTransition(async () => {
      const result = await deleteOwnAccount({ confirmationEmail });
      if (!result.ok) setMessage(result.error);
    });
  }

  return <form className="settings-delete-form" onSubmit={submit}>
    <p>This permanently deletes your sign-in and personal workspace, including its goals, reflections, people, finance records, and books. This cannot be undone.</p>
    <label htmlFor="delete-own-account-email">Type {email} to confirm</label>
    <input id="delete-own-account-email" type="email" autoComplete="off" value={confirmationEmail} onChange={(event) => setConfirmationEmail(event.target.value)} required />
    {message && <p className="form-error" role="alert">{message}</p>}
    <button className="danger-button" type="submit" disabled={pending || confirmationEmail.trim().toLowerCase() !== email.toLowerCase()}>{pending ? "Deleting account…" : "Delete my account and data"}</button>
  </form>;
}
