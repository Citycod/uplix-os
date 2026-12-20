import Link from "next/link";
import type { ReactNode } from "react";

export function AuthFrame({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <main className="auth-screen">
      <div className="auth-card">
        <Link className="auth-brand" href="/login" aria-label="UPLIX OS home">
          <span className="brand-mark" aria-hidden="true">U</span><span>UPLIX OS</span>
        </Link>
        <p className="overline">YOUR PRIVATE WORKSPACE</p>
        <h1>{title}</h1>
        <p className="auth-description">{description}</p>
        {children}
      </div>
    </main>
  );
}
