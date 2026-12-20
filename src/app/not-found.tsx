import Link from "next/link";

export default function NotFound() {
  return <main className="not-found"><h1>Page not found</h1><p>That page is not part of this workspace.</p><Link href="/app/today">Go to Today</Link></main>;
}
