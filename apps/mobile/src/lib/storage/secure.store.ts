/**
 * Secure storage wrapper for account secrets such as cookies and API tokens.
 * Every read, write, or delete fails soft so a broken keychain never crashes
 * the app; empty values delete the stored secret.
 */
import * as SecureStore from 'expo-secure-store';

export const SECRET_KEYS = {
  ytMusicCookie: 'rheoson.secret.ytmusic.cookie',
  ytMusicAuthorization: 'rheoson.secret.ytmusic.authorization',
  lastFmApiKey: 'rheoson.secret.lastfm.apiKey',
  lastFmApiSecret: 'rheoson.secret.lastfm.apiSecret',
  lastFmSessionKey: 'rheoson.secret.lastfm.sessionKey',
  lastFmUsername: 'rheoson.secret.lastfm.username',
  listenBrainzToken: 'rheoson.secret.listenbrainz.token',
  spotifyToken: 'rheoson.secret.spotify.token',
} as const;

export type SecretKey = (typeof SECRET_KEYS)[keyof typeof SECRET_KEYS];

const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

/** Reads a secret, returning null when it is missing or storage fails. */
export async function getSecret(key: SecretKey): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key, SECURE_OPTIONS);
  } catch {
    return null;
  }
}

/** Trims and stores a secret; an empty value removes it instead. Returns false on storage failure. */
export async function setSecret(key: SecretKey, value: string): Promise<boolean> {
  const trimmed = value.trim();
  if (!trimmed) {
    await deleteSecret(key);
    return true;
  }
  try {
    await SecureStore.setItemAsync(key, trimmed, SECURE_OPTIONS);
    return true;
  } catch {
    return false;
  }
}

/** Removes a secret. Returns false when secure storage rejects the request. */
export async function deleteSecret(key: SecretKey): Promise<boolean> {
  try {
    await SecureStore.deleteItemAsync(key, SECURE_OPTIONS);
    return true;
  } catch {
    return false;
  }
}
