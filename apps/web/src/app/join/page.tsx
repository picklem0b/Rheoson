import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";

export default function JoinPage() {
  return (
    <AuthShell mode="up">
      <AuthForm mode="up" />
    </AuthShell>
  );
}
