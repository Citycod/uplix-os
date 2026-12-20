"use client";

export default function PlannerError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="list-state" role="alert"><h1>Planner unavailable</h1><p>We couldn’t load this schedule.</p><button className="secondary-button" type="button" onClick={reset}>Try again</button></section>;
}
