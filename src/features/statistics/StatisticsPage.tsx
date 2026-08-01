import { BarChart3, Network } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useServices } from "../../app/services";
import { SessionFilters } from "../session-archive/SessionFilters";
import { buildExercisePairs, buildExerciseUsage, emptySessionFilters, filterArchivedSessions, type ExercisePair } from "../session-archive/sessionAnalytics";
import { cardHasMethodologyConcept, methodologyLinksForCard } from "../methodology/methodologyCardLinks";
import { methodologyEnglish } from "../../i18n/methodology.en";

export function StatisticsPage() {
  const { t, i18n } = useTranslation();
  const { user, unified, bundled } = useServices();
  const [filters, setFilters] = useState(emptySessionFilters);
  const [methodologyConceptId, setMethodologyConceptId] = useState("");
  const { data: sessions = [] } = useQuery({ queryKey: ["sessions"], queryFn: () => user.listSessions() });
  const { data: cards = [] } = useQuery({ queryKey: ["cards", "statistics"], queryFn: () => unified.listCards() });
  const { data: concepts = [] } = useQuery({ queryKey: ["methodology"], queryFn: () => bundled.getMethodologyConcepts() });
  const archived = sessions.filter((session) => session.archivedAt);
  const metadataFiltered = filterArchivedSessions(sessions, filters);
  const linkedCardIds = new Set(cards.filter((card) => !methodologyConceptId || cardHasMethodologyConcept(card, methodologyConceptId)).map((card) => card.cardId));
  const visible = methodologyConceptId ? metadataFiltered.filter((session) => session.items.some((item) => linkedCardIds.has(item.cardId))) : metadataFiltered;
  const usage = buildExerciseUsage(visible);
  const pairs = buildExercisePairs(visible);
  const titles = useMemo(() => new Map(cards.map((card) => [card.cardId, card.title ?? t("common.untitled")])), [cards, t]);
  const cardById = useMemo(() => new Map(cards.map((card) => [card.cardId, card])), [cards]);
  const maxCount = Math.max(...usage.map((entry) => entry.count), 1);
  const locale = i18n.resolvedLanguage === "en" ? "en-GB" : "it-IT";
  return (
    <main className="page statistics-page">
      <header className="page-header"><div><p className="eyebrow">{t("statistics.eyebrow")}</p><h1>{t("statistics.title")}</h1><p className="page-intro">{t("statistics.intro")}</p></div><div className="catalog-stat"><strong>{visible.length}</strong><span>{t("statistics.sessions")}</span></div></header>
      <SessionFilters sessions={archived} filters={filters} onChange={setFilters} />
      <label className="statistics-methodology-filter panel"><span>{t("statistics.bookFilter")}</span><select value={methodologyConceptId} onChange={(event) => setMethodologyConceptId(event.target.value)}><option value="">{t("catalog.allMethodology")}</option>{concepts.filter((concept) => cards.some((card) => cardHasMethodologyConcept(card, concept.conceptId))).map((concept) => <option key={concept.conceptId} value={concept.conceptId}>{i18n.resolvedLanguage === "en" ? methodologyEnglish[concept.conceptId]?.name ?? concept.name : concept.name} · {t("methodology.page")} {concept.sourceLocator.pageStart}</option>)}</select></label>
      {!visible.length ? <div className="empty-state"><BarChart3 size={30} /><h2>{t("statistics.emptyTitle")}</h2><p>{t("statistics.emptyText")}</p></div> : (
        <div className="statistics-grid">
          <section className="panel usage-panel"><div className="panel__header"><div><p className="eyebrow">{t("statistics.frequency")}</p><h2>{t("statistics.mostUsed")}</h2></div><BarChart3 size={22} /></div>
            <div className="horizontal-bars">{usage.slice(0, 15).map((entry) => {
              const card = cardById.get(entry.cardId);
              const references = card ? methodologyLinksForCard(card, concepts) : [];
              return <div className="horizontal-bar" key={entry.cardId}><div><strong>{titles.get(entry.cardId) ?? t("common.untitled")}</strong><small>{formatDay(entry.firstUsedAt, locale)} – {formatDay(entry.lastUsedAt, locale)}</small>{references.length > 0 && <small className="horizontal-bar__theory">{references.map(({ concept }) => `${i18n.resolvedLanguage === "en" ? methodologyEnglish[concept.conceptId]?.name ?? concept.name : concept.name} (${t("methodology.page")} ${concept.sourceLocator.pageStart})`).join(" · ")}</small>}</div><div className="horizontal-bar__track"><span style={{ width: `${entry.count / maxCount * 100}%` }} /></div><b>{entry.count}</b></div>;
            })}</div>
          </section>
          <section className="panel chord-panel"><div className="panel__header"><div><p className="eyebrow">{t("statistics.cooccurrence")}</p><h2>{t("statistics.together")}</h2></div><Network size={22} /></div><ChordDiagram pairs={pairs} titles={titles} emptyLabel={t("statistics.noPairs")} /></section>
        </div>
      )}
    </main>
  );
}

function ChordDiagram({ pairs, titles, emptyLabel }: { pairs: ExercisePair[]; titles: Map<string, string>; emptyLabel: string }) {
  const relevant = pairs.slice(0, 24);
  const nodeIds = [...new Set(relevant.flatMap((pair) => [pair.sourceCardId, pair.targetCardId]))].slice(0, 12);
  const nodeSet = new Set(nodeIds);
  const visiblePairs = relevant.filter((pair) => nodeSet.has(pair.sourceCardId) && nodeSet.has(pair.targetCardId));
  if (!visiblePairs.length) return <div className="empty-state empty-state--compact"><p>{emptyLabel}</p></div>;
  const center = 250;
  const radius = 175;
  const positions = new Map(nodeIds.map((id, index) => {
    const angle = index / nodeIds.length * Math.PI * 2 - Math.PI / 2;
    return [id, { x: center + Math.cos(angle) * radius, y: center + Math.sin(angle) * radius, angle }] as const;
  }));
  const colors = ["#d65d34", "#2a655c", "#849d39", "#b07835", "#557f94", "#8f5c79"];
  return (
    <svg className="chord-diagram" viewBox="0 0 500 500" role="img" aria-label="Chord diagram">
      {visiblePairs.map((pair) => { const source = positions.get(pair.sourceCardId)!; const target = positions.get(pair.targetCardId)!; return <path key={`${pair.sourceCardId}-${pair.targetCardId}`} d={`M${source.x} ${source.y} Q${center} ${center} ${target.x} ${target.y}`} fill="none" stroke={colors[nodeIds.indexOf(pair.sourceCardId) % colors.length]} strokeWidth={Math.min(3 + pair.count * 2, 18)} strokeOpacity=".34"><title>{titles.get(pair.sourceCardId)} + {titles.get(pair.targetCardId)}: {pair.count}</title></path>; })}
      {nodeIds.map((id, index) => { const position = positions.get(id)!; const anchor = position.x < center ? "end" : "start"; const textX = position.x + (position.x < center ? -12 : 12); return <g key={id}><circle cx={position.x} cy={position.y} r="9" fill={colors[index % colors.length]} /><text x={textX} y={position.y + 4} textAnchor={anchor} fontSize="10" fill="#18302f">{shorten(titles.get(id) ?? id)}</text></g>; })}
    </svg>
  );
}

function formatDay(value: string, locale: string) { return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(value)); }
function shorten(value: string) { return value.length > 24 ? `${value.slice(0, 22)}…` : value; }
