import { audiusProvider } from "./audius.provider";
import type { MusicProvider, ProviderId } from "./types";

const providers: Record<ProviderId, MusicProvider> = {
  audius: audiusProvider,
  // Jamendo is declared in the type union but deliberately not wired yet:
  // one catalogue keeps the free-tier request budget for the whole build.
  jamendo: null as unknown as MusicProvider,
};

/**
 * The provider the feed and search read from. Switch this when Jamendo lands;
 * everything upstream goes through getProvider(), never the adapter directly.
 */
export const activeProviderId: ProviderId = "audius";

export function getProvider(id: ProviderId): MusicProvider {
  const provider = providers[id];

  if (!provider) {
    throw new Error(`Provider "${id}" is declared but not implemented yet.`);
  }

  return provider;
}

export function getProviderOrNull(id: string): MusicProvider | null {
  if (!(id in providers)) {
    return null;
  }

  const provider = providers[id as ProviderId];

  return provider ?? null;
}

export function listProviders(): MusicProvider[] {
  return Object.values(providers).filter((provider): provider is MusicProvider =>
    Boolean(provider),
  );
}

export function activeProvider(): MusicProvider {
  return getProvider(activeProviderId);
}
