"use client";

export default function TodayError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="list-state" role="alert"><h1>Today is unavailable</h1><p>Your tasks could not be loaded.</p><button className="secondary-button" type="button" onClick={reset}>Try again</button></section>;
}
