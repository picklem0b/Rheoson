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

export function useDataServices(): DataServices {
  const context = useContext(DataServicesContext);
  return context ?? getDataServices();
}
