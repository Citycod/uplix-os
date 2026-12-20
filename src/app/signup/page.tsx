import { AuthFrame } from "@/features/identity/components/auth-frame";
import { SignUpForm } from "@/features/identity/components/auth-forms";

export const metadata = { title: "Create account" };

export default function SignUpPage() {
  return <AuthFrame title="Start growing." description="Create an account, then verify your email to enter your workspace."><SignUpForm /></AuthFrame>;
}
