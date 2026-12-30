import { serializeSettings } from '@/stores/settings/settings.schema';
import {
  SETTINGS_STORAGE_KEY,
  settingsStorage,
} from '@/stores/settings/settings.storage';

const mockGetItem = jest.fn();
const mockSetItem = jest.fn();

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItem: (...args: unknown[]) => mockGetItem(...args),
    setItem: (...args: unknown[]) => mockSetItem(...args),
  },
}));

describe('settings storage', () => {
  beforeEach(() => {
    mockGetItem.mockReset();
    mockSetItem.mockReset();
  });

  it('reads the persisted key and parses valid settings', async () => {
    mockGetItem.mockResolvedValue(
      serializeSettings({
        theme: 'darkAmber',
        amoled: true,
        hapticsEnabled: false,
      }),
    );

    await expect(settingsStorage.load()).resolves.toEqual({
      theme: 'darkAmber',
      amoled: true,
      hapticsEnabled: false,
    });
    expect(mockGetItem).toHaveBeenCalledWith(SETTINGS_STORAGE_KEY);
  });

  it('returns null for missing or unreadable stored values', async () => {
    mockGetItem.mockResolvedValueOnce(null);
    await expect(settingsStorage.load()).resolves.toBeNull();

    mockGetItem.mockResolvedValueOnce('{bad json');
    await expect(settingsStorage.load()).resolves.toBeNull();

    mockGetItem.mockResolvedValueOnce(
      JSON.stringify({ version: 42, theme: 'dark' }),
    );
    await expect(settingsStorage.load()).resolves.toBeNull();
  });

  it('writes the versioned payload under the settings key', async () => {
    const settings = {
      theme: 'blueCity' as const,
      amoled: false,
      hapticsEnabled: true,
    };
    mockSetItem.mockResolvedValue(undefined);

    await settingsStorage.save(settings);

    expect(mockSetItem).toHaveBeenCalledWith(
      SETTINGS_STORAGE_KEY,
      serializeSettings(settings),
    );
  });
});
