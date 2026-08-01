import { BookOpen, Dumbbell, ExternalLink } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useServices } from "../../app/services";
import type { MethodologyConcept, TrainingCardSummary } from "../../domain/model";
import { methodologyEnglish } from "../../i18n/methodology.en";
import { methodologyLinksForCard } from "../methodology/methodologyCardLinks";

interface DiagramLink {
  conceptId: string;
  cardId: string;
  status: "proposed" | "confirmed";
}

export function TheoryExercisesPage() {
  const { t, i18n } = useTranslation();
  const { bundled, unified } = useServices();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const selectedConceptId = params.get("concept");
  const selectedCardId = params.get("card");
  const english = i18n.resolvedLanguage === "en";
  const { data: concepts = [] } = useQuery({ queryKey: ["methodology"], queryFn: () => bundled.getMethodologyConcepts() });
  const { data: cards = [] } = useQuery({ queryKey: ["cards", "theory-exercises"], queryFn: () => unified.listCards({ sort: "titleAsc" }) });
  const links = useMemo(() => cards.flatMap((card) => methodologyLinksForCard(card, concepts).map(({ concept, status }) => ({ conceptId: concept.conceptId, cardId: card.cardId, status }))), [cards, concepts]);
  const linkedConceptIds = new Set(links.map((link) => link.conceptId));
  const linkedCardIds = new Set(links.map((link) => link.cardId));
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const diagramConcepts = concepts.filter((concept) => linkedConceptIds.has(concept.conceptId) && (!selectedCardId || links.some((link) => link.cardId === selectedCardId && link.conceptId === concept.conceptId)));
  const selectedCardConceptIds = new Set(links.filter((link) => link.cardId === selectedCardId).map((link) => link.conceptId));
  const candidateCards = cards.filter((card) => linkedCardIds.has(card.cardId) && (!selectedConceptId || links.some((link) => link.conceptId === selectedConceptId && link.cardId === card.cardId)) && (!selectedCardId || card.cardId === selectedCardId || links.some((link) => link.cardId === card.cardId && selectedCardConceptIds.has(link.conceptId))) && (!normalizedSearch || (card.title ?? "").toLocaleLowerCase().includes(normalizedSearch)));
  const selectedCard = candidateCards.find((card) => card.cardId === selectedCardId);
  const diagramCards = selectedCard ? [selectedCard, ...candidateCards.filter((card) => card.cardId !== selectedCardId)].slice(0, 40) : candidateCards.slice(0, 40);
  const visibleCardIds = new Set(diagramCards.map((card) => card.cardId));
  const visibleConceptIds = new Set(diagramConcepts.map((concept) => concept.conceptId));
  const diagramLinks = links.filter((link) => visibleCardIds.has(link.cardId) && visibleConceptIds.has(link.conceptId));

  function selectConcept(conceptId: string) { setParams({ concept: conceptId }); }
  function selectCard(cardId: string) { setParams({ card: cardId }); }
  function clearSelection() { setParams({}); }

  return (
    <main className="page theory-exercises-page">
      <header className="page-header">
        <div><p className="eyebrow">{t("theoryExercises.eyebrow")}</p><h1>{t("theoryExercises.title")}</h1><p className="page-intro">{t("theoryExercises.intro")}</p></div>
        <div className="catalog-stat"><strong>{links.length}</strong><span>{t("theoryExercises.links")}</span></div>
      </header>
      <section className="theory-toolbar panel">
        <label><span>{t("theoryExercises.search")}</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("theoryExercises.searchPlaceholder")} /></label>
        <div className="theory-legend"><span><i className="is-confirmed" />{t("theoryExercises.confirmed")}</span><span><i className="is-proposed" />{t("theoryExercises.proposed")}</span></div>
        {(selectedConceptId || selectedCardId) && <button className="button" type="button" onClick={clearSelection}>{t("theoryExercises.showAll")}</button>}
      </section>
      <section className="theory-map-layout">
        <div className="theory-side-list panel">
          <div className="panel__header"><div><p className="eyebrow">{t("theoryExercises.book")}</p><h2>{t("theoryExercises.theory")}</h2></div><BookOpen /></div>
          {diagramConcepts.map((concept) => <ConceptButton key={concept.conceptId} concept={concept} selected={concept.conceptId === selectedConceptId} english={english} onClick={() => selectConcept(concept.conceptId)} />)}
        </div>
        <BipartiteChordDiagram concepts={diagramConcepts} cards={diagramCards} links={diagramLinks} selectedConceptId={selectedConceptId} selectedCardId={selectedCardId} onConcept={selectConcept} onCard={selectCard} />
        <div className="exercise-side-list panel">
          <div className="panel__header"><div><p className="eyebrow">{t("theoryExercises.catalog")}</p><h2>{t("theoryExercises.exercises")}</h2></div><Dumbbell /></div>
          {diagramCards.map((card) => <button key={card.cardId} type="button" className={card.cardId === selectedCardId ? "is-selected" : ""} onClick={() => selectCard(card.cardId)}><span>{card.title ?? t("common.untitled")}</span><small>{links.filter((link) => link.cardId === card.cardId).length} {t("theoryExercises.references")}</small></button>)}
          {diagramCards.length === 40 && <p className="theory-limit">{t("theoryExercises.limit")}</p>}
        </div>
      </section>
      {selectedCardId && <Link className="button button--primary theory-open-card" to={`/cards/${selectedCardId}`}><ExternalLink size={17} /> {t("theoryExercises.openCard")}</Link>}
    </main>
  );
}

function ConceptButton({ concept, selected, english, onClick }: { concept: MethodologyConcept; selected: boolean; english: boolean; onClick: () => void }) {
  const { t } = useTranslation();
  const translated = methodologyEnglish[concept.conceptId];
  return <button type="button" className={selected ? "is-selected" : ""} onClick={onClick}><span>{english ? translated?.name ?? concept.name : concept.name}</span><small>{t("methodology.page")} {pageRange(concept)}</small></button>;
}

function BipartiteChordDiagram({ concepts, cards, links, selectedConceptId, selectedCardId, onConcept, onCard }: { concepts: MethodologyConcept[]; cards: TrainingCardSummary[]; links: DiagramLink[]; selectedConceptId: string | null; selectedCardId: string | null; onConcept: (id: string) => void; onCard: (id: string) => void }) {
  const height = Math.max(360, Math.max(concepts.length, cards.length) * 24 + 48);
  const conceptY = new Map(concepts.map((concept, index) => [concept.conceptId, distribute(index, concepts.length, height)]));
  const cardY = new Map(cards.map((card, index) => [card.cardId, distribute(index, cards.length, height)]));
  return <div className="bipartite-chord panel"><svg viewBox={`0 0 620 ${height}`} role="img" aria-label="Theory and exercise chord diagram">
    {links.map((link) => <path key={`${link.conceptId}-${link.cardId}`} d={`M52 ${conceptY.get(link.conceptId)} C230 ${conceptY.get(link.conceptId)},390 ${cardY.get(link.cardId)},568 ${cardY.get(link.cardId)}`} className={`theory-link theory-link--${link.status}`} />)}
    {concepts.map((concept) => <circle key={concept.conceptId} cx="52" cy={conceptY.get(concept.conceptId)} r={concept.conceptId === selectedConceptId ? 10 : 7} className="theory-node theory-node--concept" role="button" tabIndex={0} onClick={() => onConcept(concept.conceptId)} onKeyDown={(event) => event.key === "Enter" && onConcept(concept.conceptId)}><title>{concept.name}</title></circle>)}
    {cards.map((card) => <circle key={card.cardId} cx="568" cy={cardY.get(card.cardId)} r={card.cardId === selectedCardId ? 10 : 7} className="theory-node theory-node--card" role="button" tabIndex={0} onClick={() => onCard(card.cardId)} onKeyDown={(event) => event.key === "Enter" && onCard(card.cardId)}><title>{card.title}</title></circle>)}
  </svg></div>;
}

function distribute(index: number, count: number, height: number) { return count <= 1 ? height / 2 : 24 + index * ((height - 48) / (count - 1)); }
function pageRange(concept: MethodologyConcept) { return concept.sourceLocator.pageStart === concept.sourceLocator.pageEnd ? concept.sourceLocator.pageStart : `${concept.sourceLocator.pageStart}–${concept.sourceLocator.pageEnd}`; }
