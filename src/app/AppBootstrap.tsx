import { useEffect, useState, type ReactNode } from "react";
import { UnifiedContentService } from "../application/UnifiedContentService";
import { loadContentPackage } from "../infrastructure/content-package/loadContentPackage";
import { InMemoryBundledContentRepository } from "../infrastructure/in-memory/InMemoryBundledContentRepository";
import { IndexedDbUserContentRepository } from "../infrastructure/indexed-db/IndexedDbUserContentRepository";
import { ServicesContext, type AppServices } from "./services";
import { useTranslation } from "react-i18next";

const userRepositoryPromise = IndexedDbUserContentRepository.open();

export function AppBootstrap({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [services, setServices] = useState<AppServices | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([loadContentPackage(), userRepositoryPromise])
      .then(([content, userRepository]) => {
        if (!active) return;
        const bundled = new InMemoryBundledContentRepository(content);
        setServices({
          bundled,
          user: userRepository,
          unified: new UnifiedContentService(bundled, userRepository),
        });
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : String(reason));
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <main className="boot-state boot-state--error">
        <p className="eyebrow">{t("boot.unavailable")}</p>
        <h1>{t("boot.openFailed")}</h1>
        <p>{error}</p>
        <p>{t("boot.userSafe")}</p>
      </main>
    );
  }
  if (!services) {
    return (
      <main className="boot-state">
        <span className="loader" aria-hidden="true" />
        <p>{t("boot.loading")}</p>
      </main>
    );
  }
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}
