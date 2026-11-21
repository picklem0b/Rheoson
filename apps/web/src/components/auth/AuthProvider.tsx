"use client";

import { ClerkProvider } from "@clerk/nextjs";
import { useEffect } from "react";

import { setAuthCapability, setAuthSession } from "@/lib/authGate";
import { AuthDialog } from "./AuthDialog";
import { ClerkBridge } from "./ClerkBridge";

/**
 * Accounts are optional. With a Clerk publishable key the app gets a provider,
 * a session bridge and the sign-in dialog; without one it stays a fully
 * working guest app and the dialog explains what is missing.
 */
export function AuthProvider({
  publishableKey,
  children,
}: {
  publishableKey: string | null;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (publishableKey) {
      return;
    }

    setAuthCapability(false, null);
    setAuthSession(false);
  }, [publishableKey]);

  if (!publishableKey) {
    return (
      <>
        {children}
        <AuthDialog />
      </>
    );
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      signInUrl="/login"
      signUpUrl="/join"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
    >
      <ClerkBridge />
      {children}
      <AuthDialog />
    </ClerkProvider>
  );
}
