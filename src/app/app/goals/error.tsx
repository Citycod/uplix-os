"use client";

export default function GoalsError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="list-state" role="alert"><h1>Goals unavailable</h1><p>Something interrupted this page.</p><button className="secondary-button" onClick={reset}>Try again</button></section>;
}
