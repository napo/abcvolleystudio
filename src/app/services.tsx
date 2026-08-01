import { createContext, useContext } from "react";
import type { UnifiedContentService } from "../application/UnifiedContentService";
import type {
  BundledContentRepository,
  UserContentRepository,
} from "../domain/repositories";

export interface AppServices {
  bundled: BundledContentRepository;
  user: UserContentRepository;
  unified: UnifiedContentService;
}

export const ServicesContext = createContext<AppServices | null>(null);

export function useServices(): AppServices {
  const services = useContext(ServicesContext);
  if (!services) throw new Error("App services are not available");
  return services;
}
