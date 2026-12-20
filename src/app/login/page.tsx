import { AuthFrame } from "@/features/identity/components/auth-frame";
import { LoginForm } from "@/features/identity/components/auth-forms";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return <AuthFrame title="Welcome back." description="Sign in to your private growth workspace."><LoginForm /></AuthFrame>;
}
