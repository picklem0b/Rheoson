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

export async function getSecret(key: SecretKey): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key, SECURE_OPTIONS);
  } catch {
    return null;
  }
}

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

export async function deleteSecret(key: SecretKey): Promise<boolean> {
  try {
    await SecureStore.deleteItemAsync(key, SECURE_OPTIONS);
    return true;
  } catch {
    return false;
  }
}
