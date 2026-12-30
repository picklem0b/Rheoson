import {
  SECRET_KEYS,
  deleteSecret,
  getSecret,
  setSecret,
} from '@/lib/storage/secure.store';

const mockGet = jest.fn();
const mockSet = jest.fn();
const mockDelete = jest.fn();

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY',
  getItemAsync: (...args: unknown[]) => mockGet(...args),
  setItemAsync: (...args: unknown[]) => mockSet(...args),
  deleteItemAsync: (...args: unknown[]) => mockDelete(...args),
}));

describe('secure store', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockSet.mockReset();
    mockDelete.mockReset();
  });

  it('reads a saved secret', async () => {
    mockGet.mockResolvedValue('token-value');
    await expect(getSecret(SECRET_KEYS.lastFmSessionKey)).resolves.toBe('token-value');
    expect(mockGet).toHaveBeenCalledWith(
      SECRET_KEYS.lastFmSessionKey,
      expect.objectContaining({ keychainAccessible: 'AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY' }),
    );
  });

  it('returns null when reading fails', async () => {
    mockGet.mockRejectedValue(new Error('unavailable'));
    await expect(getSecret(SECRET_KEYS.spotifyToken)).resolves.toBeNull();
  });

  it('saves trimmed secrets and deletes blank values', async () => {
    mockSet.mockResolvedValue(undefined);
    await expect(setSecret(SECRET_KEYS.ytMusicCookie, '  cookie=1  ')).resolves.toBe(true);
    expect(mockSet).toHaveBeenCalledWith(
      SECRET_KEYS.ytMusicCookie,
      'cookie=1',
      expect.any(Object),
    );

    mockDelete.mockResolvedValue(undefined);
    await expect(setSecret(SECRET_KEYS.ytMusicCookie, '   ')).resolves.toBe(true);
    expect(mockDelete).toHaveBeenCalledWith(SECRET_KEYS.ytMusicCookie, expect.any(Object));
  });

  it('reports failures without throwing', async () => {
    mockSet.mockRejectedValue(new Error('nope'));
    await expect(setSecret(SECRET_KEYS.lastFmApiKey, 'key')).resolves.toBe(false);

    mockDelete.mockRejectedValue(new Error('nope'));
    await expect(deleteSecret(SECRET_KEYS.lastFmApiKey)).resolves.toBe(false);

    mockDelete.mockResolvedValue(undefined);
    await expect(deleteSecret(SECRET_KEYS.lastFmApiKey)).resolves.toBe(true);
  });
});
