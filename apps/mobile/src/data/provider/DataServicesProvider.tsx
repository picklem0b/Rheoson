/**
 * React context for the data services container.
 * The root layout mounts the provider once. Hooks call useDataServices() and
 * fall back to the shared singleton when rendered outside the provider.
 */
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { getDataServices, type DataServices } from '../services/data.services';

const DataServicesContext = createContext<DataServices | null>(null);

export interface DataServicesProviderProps {
  services?: DataServices;
  children: ReactNode;
}

export function DataServicesProvider({ services, children }: DataServicesProviderProps) {
  const resolved = useMemo(() => services ?? getDataServices(), [services]);
  return (
    <DataServicesContext.Provider value={resolved}>{children}</DataServicesContext.Provider>
  );
}

/** Returns the injected services from context, or the shared singleton outside a provider. */
export function useDataServices(): DataServices {
  const context = useContext(DataServicesContext);
  return context ?? getDataServices();
}
