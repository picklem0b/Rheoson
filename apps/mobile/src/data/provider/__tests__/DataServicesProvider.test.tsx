import type { ReactNode } from 'react';

import { renderHook } from '@testing-library/react-native';

import {
  DataServicesProvider,
  useDataServices,
} from '@/data/provider/DataServicesProvider';
import {
  createDataServices,
  getDataServices,
  resetDataServicesForTests,
} from '@/data/services/data.services';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => true),
  },
}));

describe('DataServicesProvider', () => {
  afterEach(() => {
    resetDataServicesForTests();
  });

  it('provides injected services through context', async () => {
    const services = createDataServices();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <DataServicesProvider services={services}>{children}</DataServicesProvider>
    );
    const { result } = await renderHook(() => useDataServices(), { wrapper });
    expect(result.current).toBe(services);
  });

  it('defaults to the shared services container', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <DataServicesProvider>{children}</DataServicesProvider>
    );
    const inside = await renderHook(() => useDataServices(), { wrapper });
    expect(inside.result.current).toBe(getDataServices());
    const outside = await renderHook(() => useDataServices());
    expect(outside.result.current).toBe(getDataServices());
  });

  it('updates when the injected services change', async () => {
    const first = createDataServices();
    const second = createDataServices();
    let current = first;
    const wrapper = ({ children }: { children: ReactNode }) => (
      <DataServicesProvider services={current}>{children}</DataServicesProvider>
    );
    const { result, rerender } = await renderHook(() => useDataServices(), { wrapper });
    expect(result.current).toBe(first);
    current = second;
    await rerender(undefined);
    expect(result.current).toBe(second);
  });
});
