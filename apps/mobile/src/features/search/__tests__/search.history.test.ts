import {
  MAX_RECENT_SEARCHES,
  RECENT_SEARCHES_STORAGE_KEY,
  recentSearchesStore,
} from '@/features/search/search.history';

const mockGetItem = jest.fn();
const mockSetItem = jest.fn();

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItem: (...args: unknown[]) => mockGetItem(...args),
    setItem: (...args: unknown[]) => mockSetItem(...args),
  },
}));

describe('recent search history store', () => {
  beforeEach(() => {
    mockGetItem.mockReset();
    mockSetItem.mockReset();
    mockSetItem.mockResolvedValue(undefined);
  });

  it('loads valid strings, trims, dedupes, and skips bad entries', async () => {
    mockGetItem.mockResolvedValue(
      JSON.stringify(['  Daft   Punk ', 'jazz', 'JAZZ', 42, '', 'rock']),
    );

    await expect(recentSearchesStore.load()).resolves.toEqual([
      'Daft Punk',
      'jazz',
      'rock',
    ]);
    expect(mockGetItem).toHaveBeenCalledWith(RECENT_SEARCHES_STORAGE_KEY);
  });

  it('returns an empty list for missing, invalid, or failing storage', async () => {
    mockGetItem.mockResolvedValueOnce(null);
    await expect(recentSearchesStore.load()).resolves.toEqual([]);

    mockGetItem.mockResolvedValueOnce('{bad json');
    await expect(recentSearchesStore.load()).resolves.toEqual([]);

    mockGetItem.mockResolvedValueOnce(JSON.stringify({ a: 1 }));
    await expect(recentSearchesStore.load()).resolves.toEqual([]);

    mockGetItem.mockRejectedValueOnce(new Error('storage'));
    await expect(recentSearchesStore.load()).resolves.toEqual([]);
  });

  it('adds newest first, moves repeats forward, and caps the list', async () => {
    const existing = Array.from(
      { length: MAX_RECENT_SEARCHES },
      (_, index) => `query ${index}`,
    );
    mockGetItem.mockResolvedValue(JSON.stringify(existing));

    const result = await recentSearchesStore.add('  NEW   search ');

    expect(result[0]).toBe('NEW search');
    expect(result).toHaveLength(MAX_RECENT_SEARCHES);
    expect(result).not.toContain(`query ${MAX_RECENT_SEARCHES - 1}`);
    expect(mockSetItem).toHaveBeenCalledWith(
      RECENT_SEARCHES_STORAGE_KEY,
      JSON.stringify(result),
    );

    mockGetItem.mockResolvedValue(JSON.stringify(result));
    const moved = await recentSearchesStore.add('query 2');
    expect(moved[0]).toBe('query 2');
    expect(moved.filter((item) => item === 'query 2')).toHaveLength(1);
  });

  it('ignores blank additions and removes or clears entries', async () => {
    mockGetItem.mockResolvedValue(JSON.stringify(['jazz', 'rock']));

    await expect(recentSearchesStore.add('   ')).resolves.toEqual([
      'jazz',
      'rock',
    ]);
    expect(mockSetItem).not.toHaveBeenCalled();

    await expect(recentSearchesStore.remove('JAZZ')).resolves.toEqual(['rock']);
    await expect(recentSearchesStore.clear()).resolves.toEqual([]);
    expect(mockSetItem).toHaveBeenLastCalledWith(
      RECENT_SEARCHES_STORAGE_KEY,
      '[]',
    );
  });

  it('does not throw when saving fails', async () => {
    mockGetItem.mockResolvedValue(JSON.stringify(['jazz']));
    mockSetItem.mockRejectedValue(new Error('disk full'));

    await expect(recentSearchesStore.add('rock')).resolves.toEqual([
      'rock',
      'jazz',
    ]);
  });
});
