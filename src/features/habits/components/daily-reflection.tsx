"use client";

import { useState } from "react";
import { saveDailyEntry } from "../actions";

type Entry = { did: string; carries_over: string; win: string } | null;

export function DailyReflection({ day, entry, availableByTime }: { day: string; entry: Entry; availableByTime: boolean }) {
  const [open, setOpen] = useState(availableByTime || !!entry);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [did, setDid] = useState(entry?.did ?? "");
  const [carriesOver, setCarriesOver] = useState(entry?.carries_over ?? "");
  const [win, setWin] = useState(entry?.win ?? "");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const result = await saveDailyEntry({ entryDate: day, did, carriesOver, win });
    setMessage(result.ok ? "Reflection saved." : result.error);
    setBusy(false);
  }
  return <section className="reflection-card" aria-labelledby="reflection-title">
    <div className="reflection-heading"><span className="reflection-mark" aria-hidden="true">✦</span><div><p className="overline">CLOSE THE LOOP</p><h2 id="reflection-title">A quick reflection</h2><p>One minute to notice what moved and what comes next.</p></div></div>
    {!open ? <button className="secondary-button reflection-open" type="button" onClick={() => setOpen(true)}>Reflect now</button> : <form className="reflection-form" onSubmit={submit}>
      <div className="field"><label htmlFor="reflection-did">What did I do today?</label><textarea id="reflection-did" rows={2} value={did} onChange={(event) => setDid(event.target.value)} maxLength={4000} /></div>
      <div className="field"><label htmlFor="reflection-carries">What carries over?</label><textarea id="reflection-carries" rows={2} value={carriesOver} onChange={(event) => setCarriesOver(event.target.value)} maxLength={4000} /><small>Notes for tomorrow; this won’t create tasks.</small></div>
      <div className="field"><label htmlFor="reflection-win">One win</label><input id="reflection-win" value={win} onChange={(event) => setWin(event.target.value)} maxLength={2000} /></div>
      {message && <p className={message === "Reflection saved." ? "form-success" : "form-error"} role="status">{message}</p>}
      <button className="secondary-button" type="submit" disabled={busy}>{busy ? "Saving…" : entry ? "Update reflection" : "Save reflection"}</button>
    </form>}
  </section>;
}
