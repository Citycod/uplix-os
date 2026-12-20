"use client";

export default function HabitsError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="list-state" role="alert"><h1>Habits unavailable</h1><p>We couldn’t load your habits.</p><button className="secondary-button" type="button" onClick={reset}>Try again</button></section>;
}
