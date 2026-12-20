import { AuthFrame } from "@/features/identity/components/auth-frame";
import { ForgotPasswordForm } from "@/features/identity/components/auth-forms";

export const metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return <AuthFrame title="Reset your password." description="We'll email you a link to choose a new password."><ForgotPasswordForm /></AuthFrame>;
}
