import { audiusProvider } from "./audius.provider";
import { deezerProvider } from "./deezer.provider";
import { itunesProvider } from "./itunes.provider";
import { jamendoProvider } from "./jamendo.provider";
import type { MusicProvider, ProviderId } from "./types";

/**
 * Every catalogue the app knows how to read. Audius stays the home feed; the
 * preview catalogues widen search so a song that is not on Audius still turns
 * up — and plays its 30-second preview — instead of returning nothing.
 * Jamendo needs a free client id and is only present when one is configured.
 */
const providers: Partial<Record<ProviderId, MusicProvider>> = {
  audius: audiusProvider,
  deezer: deezerProvider,
  itunes: itunesProvider,
  ...(process.env.JAMENDO_CLIENT_ID?.trim() ? { jamendo: jamendoProvider } : {}),
};

/**
 * The provider the feed reads from. Search merges every registered provider;
 * browse screens stay on this one so the layout keeps a single curation.
 */
export const activeProviderId: ProviderId = "audius";

export function getProvider(id: ProviderId): MusicProvider {
  const provider = providers[id];

  if (!provider) {
    throw new Error(`Provider "${id}" is not configured.`);
  }

  return provider;
}

export function getProviderOrNull(id: string): MusicProvider | null {
  if (!(id in providers)) {
    return null;
  }

  return providers[id as ProviderId] ?? null;
}

export function listProviders(): MusicProvider[] {
  return Object.values(providers).filter((provider): provider is MusicProvider =>
    Boolean(provider),
  );
}

export function activeProvider(): MusicProvider {
  return getProvider(activeProviderId);
}
