import Link from "next/link";
import { AuthFrame } from "@/features/identity/components/auth-frame";

export const metadata = { title: "Check email" };

export default async function CheckEmailPage({ searchParams }: { searchParams: Promise<{ purpose?: string }> }) {
  const { purpose } = await searchParams;
  const description = purpose === "reset"
    ? "If an account exists for that address, you'll receive a password reset link."
    : "Open the verification link we sent to your email address, then sign in.";
  return <AuthFrame title="Check your email." description={description}><Link className="auth-submit auth-link-button" href="/login">Return to sign in</Link></AuthFrame>;
}
