"use client";

export default function PersonError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="list-state" role="alert"><h1>Person unavailable</h1><p>This person’s details could not be loaded.</p><button className="secondary-button" type="button" onClick={reset}>Try again</button></section>;
}
