import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";

/**
 * The entrance, drawn by the app rather than a provider widget: the same
 * printed form on every device, ready to hand over to real keys later.
 */
export default function LoginPage() {
  return (
    <AuthShell mode="in">
      <AuthForm mode="in" />
    </AuthShell>
  );
}
