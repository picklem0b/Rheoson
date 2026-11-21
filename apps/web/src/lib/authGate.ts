import { captureEvent } from "./analytics";

/**
 * Guest-first auth gate.
 *
 * The app never blocks browsing or playback. The few actions whose whole value
 * is "it is still there on my other device" ask for an account instead of
 * quietly writing to this browser's storage.
 */
export type AuthPrompt = { action: string } | null;

export type AuthSnapshot = {
  prompt: AuthPrompt;
  signedIn: boolean;
  /** False when the deployment has no Clerk keys: guests only. */
  configured: boolean;
};

export const idleAuthSnapshot: AuthSnapshot = {
  prompt: null,
  signedIn: false,
  configured: false,
};

let snapshot: AuthSnapshot = idleAuthSnapshot;
let openSignIn: (() => void) | null = null;
const listeners = new Set<() => void>();

function emit(patch: Partial<AuthSnapshot>): void {
  snapshot = { ...snapshot, ...patch };

  for (const listener of listeners) {
    listener();
  }
}

export function subscribeToAuth(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function getAuthSnapshot(): AuthSnapshot {
  return snapshot;
}

/** Called once by the Clerk bridge: what this deployment can do. */
export function setAuthCapability(configured: boolean, opener: (() => void) | null): void {
  openSignIn = opener;

  if (snapshot.configured !== configured) {
    emit({ configured });
  }
}

export function setAuthSession(signedIn: boolean): void {
  if (snapshot.signedIn === signedIn) {
    return;
  }

  emit({ signedIn, prompt: signedIn ? null : snapshot.prompt });
}

/**
 * Gate an account-owned action. Returns true when the listener may continue;
 * a guest gets the sign-in dialog and their action is not performed.
 */
export function requireAuth(action: string): boolean {
  if (snapshot.signedIn) {
    return true;
  }

  captureEvent("auth_prompt_shown", { action });
  emit({ prompt: { action } });

  return false;
}

export function dismissAuthPrompt(): void {
  if (snapshot.prompt) {
    emit({ prompt: null });
  }
}

export function confirmAuthPrompt(): void {
  if (!snapshot.prompt) {
    return;
  }

  emit({ prompt: null });
  openSignIn?.();
}

/** The profile tab's explicit sign-in control, with no action behind it. */
export function requestSignIn(): void {
  if (snapshot.signedIn) {
    return;
  }

  if (snapshot.configured && openSignIn) {
    openSignIn();

    return;
  }

  emit({ prompt: { action: "create an account" } });
}
