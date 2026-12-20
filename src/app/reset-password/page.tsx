import { AuthFrame } from "@/features/identity/components/auth-frame";
import { ResetPasswordForm } from "@/features/identity/components/auth-forms";

export const metadata = { title: "New password" };

export default function ResetPasswordPage() {
  return <AuthFrame title="Choose a new password." description="Use at least eight characters."><ResetPasswordForm /></AuthFrame>;
}
