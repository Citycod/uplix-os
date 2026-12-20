"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <div className="page-wrap list-state" role="alert"><h1>We couldn’t load this page.</h1><p>Check your connection and try again.</p><button className="secondary-button" type="button" onClick={reset}>Try again</button></div>;
}
