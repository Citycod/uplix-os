"use client";

export default function WinsError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="list-state" role="alert"><h1>Wins unavailable</h1><p>We couldn’t load your wins.</p><button className="secondary-button" type="button" onClick={reset}>Try again</button></section>;
}
