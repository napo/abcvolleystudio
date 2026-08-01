import { Filter, Grid2X2, List, Search, SlidersHorizontal, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useServices } from "../../app/services";
import type { ReviewStatus } from "../../domain/model";
import { TrainingCardTile } from "./TrainingCardTile";
import { useTranslation } from "react-i18next";

export function CatalogPage() {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage === "en" ? "en" : "it";
  const { bundled, unified } = useServices();
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [proposal, setProposal] = useState("");
  const [status, setStatus] = useState<ReviewStatus | "">("");
  const [sort, setSort] = useState<"titleAsc" | "titleDesc" | "source">("titleAsc");
  const { data: taxonomy } = useQuery({
    queryKey: ["taxonomy"],
    queryFn: () => bundled.getTaxonomy(),
  });
  const { data: cards = [], isLoading } = useQuery({
    queryKey: ["cards", search, proposal, status, sort],
    queryFn: () =>
      unified.listCards({
        search,
        proposalTypeTermIds: proposal ? [proposal] : undefined,
        reviewStatuses: status ? [status] : undefined,
        sort,
      }),
  });
  const terms = useMemo(
    () => new Map((taxonomy?.terms ?? []).map((term) => [term.termId, term])),
    [taxonomy],
  );
  const proposalTerms = (taxonomy?.terms ?? []).filter(
    (term) => term.taxonomyId === "proposal-type",
  );
  const hasFilters = Boolean(search || proposal || status);

  return (
    <main className="page page--catalog">
      <header className="page-header page-header--catalog">
        <div>
          <p className="eyebrow">{t("release.eyebrow")}</p>
          <h1>{t("catalog.title").split("\n").map((line, index) => <span key={line}>{index > 0 && <br />}{line}</span>)}</h1>
          <p className="page-intro">{t("catalog.intro")}</p>
        </div>
        <div className="catalog-stat">
          <strong>{cards.length}</strong>
          <span>{t("release.cardCount")}</span>
        </div>
      </header>

      <section className="catalog-toolbar" aria-label={t("catalog.toolbar")}>
        <label className="search-field">
          <Search size={19} />
          <span className="sr-only">{t("catalog.searchLabel")}</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("catalog.searchPlaceholder")}
          />
          {search && (
            <button type="button" onClick={() => setSearch("")} aria-label={t("catalog.clearSearch")}>
              <X size={17} />
            </button>
          )}
        </label>
        <div className="toolbar-select">
          <Filter size={17} />
          <select value={proposal} onChange={(event) => setProposal(event.target.value)}>
            <option value="">{t("catalog.allTypes")}</option>
            {proposalTerms.map((term) => (
              <option key={term.termId} value={term.termId}>
                {term.label[language] ?? term.label.it}
              </option>
            ))}
          </select>
        </div>
        <div className="toolbar-select">
          <SlidersHorizontal size={17} />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as ReviewStatus | "")}
          >
            <option value="">{t("catalog.allStatuses")}</option>
            <option value="pending">{t("reviewStatus.pending")}</option>
            <option value="approved">{t("reviewStatus.approved")}</option>
            <option value="needsReview">{t("reviewStatus.needsReview")}</option>
          </select>
        </div>
        <select
          className="sort-select"
          value={sort}
          onChange={(event) => setSort(event.target.value as typeof sort)}
          aria-label={t("catalog.sortLabel")}
        >
          <option value="titleAsc">{t("catalog.sortAsc")}</option>
          <option value="titleDesc">{t("catalog.sortDesc")}</option>
          <option value="source">{t("catalog.sortSource")}</option>
        </select>
        <div className="view-toggle" aria-label={t("catalog.viewType")}>
          <button
            type="button"
            className={view === "grid" ? "is-active" : ""}
            onClick={() => setView("grid")}
            aria-label={t("catalog.grid")}
          >
            <Grid2X2 size={18} />
          </button>
          <button
            type="button"
            className={view === "list" ? "is-active" : ""}
            onClick={() => setView("list")}
            aria-label={t("catalog.list")}
          >
            <List size={19} />
          </button>
        </div>
      </section>

      {hasFilters && (
        <div className="active-filter-line">
          <span>{t("catalog.results", { count: cards.length })}</span>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setProposal("");
              setStatus("");
            }}
          >
            {t("catalog.reset")}
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="catalog-loading">{t("catalog.loading")}</div>
      ) : cards.length ? (
        <section className={`card-collection card-collection--${view}`}>
          {cards.map((card) => (
            <TrainingCardTile key={card.cardId} card={card} terms={terms} view={view} />
          ))}
        </section>
      ) : (
        <section className="empty-state">
          <Search size={34} />
          <h2>{t("catalog.emptyTitle")}</h2>
          <p>{t("catalog.emptyText")}</p>
        </section>
      )}
    </main>
  );
}
