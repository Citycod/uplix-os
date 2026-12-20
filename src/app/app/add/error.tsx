"use client";

export default function QuickAddError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="list-state" role="alert"><h1>Quick add unavailable</h1><p>Your workspace could not be loaded.</p><button className="secondary-button" type="button" onClick={reset}>Try again</button></section>;
}
