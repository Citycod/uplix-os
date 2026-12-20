"use client";

export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="list-state" role="alert"><h1>Dashboard unavailable</h1><p>We could not load your workspace overview. Try again.</p><button className="auth-submit" onClick={reset}>Retry</button></section>;
}
