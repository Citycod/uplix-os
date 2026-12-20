"use client";

export default function PeopleError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="list-state" role="alert"><h1>People unavailable</h1><p>Your people data could not be loaded.</p><button className="secondary-button" type="button" onClick={reset}>Try again</button></section>;
}
