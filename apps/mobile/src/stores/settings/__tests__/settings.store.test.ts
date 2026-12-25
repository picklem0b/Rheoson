import { DEFAULT_SETTINGS } from '@/stores/settings/settings.schema';
import { useSettingsStore } from '@/stores/settings/settings.store';

const mockLoad = jest.fn();
const mockSave = jest.fn();

jest.mock('@/stores/settings/settings.storage', () => ({
  settingsStorage: {
    load: (...args: unknown[]) => mockLoad(...args),
    save: (...args: unknown[]) => mockSave(...args),
  },
}));

function resetStore() {
  useSettingsStore.setState({
    ...DEFAULT_SETTINGS,
    hydrated: false,
    storageError: false,
  });
}

describe('settings store', () => {
  beforeEach(() => {
    resetStore();
    mockLoad.mockReset();
    mockSave.mockReset();
    mockSave.mockResolvedValue(undefined);
  });

  it('hydrates persisted settings', async () => {
    mockLoad.mockResolvedValue({
      theme: 'blueCity',
      amoled: true,
      hapticsEnabled: false,
    });

    await useSettingsStore.getState().hydrate();

    expect(useSettingsStore.getState()).toMatchObject({
      theme: 'blueCity',
      amoled: true,
      hapticsEnabled: false,
      hydrated: true,
      storageError: false,
    });
  });

  it('uses defaults when storage is empty or unreadable', async () => {
    mockLoad.mockResolvedValue(null);
    await useSettingsStore.getState().hydrate();
    expect(useSettingsStore.getState()).toMatchObject({
      ...DEFAULT_SETTINGS,
      hydrated: true,
      storageError: false,
    });

    resetStore();
    mockLoad.mockRejectedValue(new Error('disk full'));
    await useSettingsStore.getState().hydrate();
    expect(useSettingsStore.getState()).toMatchObject({
      ...DEFAULT_SETTINGS,
      hydrated: true,
      storageError: true,
    });
  });

  it('writes theme, AMOLED, and haptic changes through to storage', () => {
    useSettingsStore.getState().setTheme('darkAmber');
    expect(mockSave).toHaveBeenLastCalledWith({
      theme: 'darkAmber',
      amoled: false,
      hapticsEnabled: true,
    });

    useSettingsStore.getState().setAmoled(true);
    expect(mockSave).toHaveBeenLastCalledWith({
      theme: 'darkAmber',
      amoled: true,
      hapticsEnabled: true,
    });

    useSettingsStore.getState().setHapticsEnabled(false);
    expect(mockSave).toHaveBeenLastCalledWith({
      theme: 'darkAmber',
      amoled: true,
      hapticsEnabled: false,
    });
  });

  it('marks a storage error when saving fails', async () => {
    mockSave.mockRejectedValue(new Error('read only'));

    useSettingsStore.getState().setHapticsEnabled(false);
    await Promise.resolve();

    expect(useSettingsStore.getState().hapticsEnabled).toBe(false);
    expect(useSettingsStore.getState().storageError).toBe(true);
  });
});
