"use client";

export default function ReviewError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="list-state" role="alert"><h1>Review unavailable</h1><p>We could not load your review. Try again.</p><button className="auth-submit" onClick={reset}>Retry</button></section>;
}
