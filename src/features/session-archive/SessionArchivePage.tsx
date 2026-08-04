import { CalendarDays, Clock3, Trophy, Users } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useServices } from "../../app/services";
import { SessionFilters } from "./SessionFilters";
import { emptySessionFilters, filterArchivedSessions } from "./sessionAnalytics";
import { cardHasMethodologyConcept } from "../methodology/methodologyCardLinks";
import { resolveLanguage } from "../../i18n";
import { localizedConceptName } from "../../i18n/methodologyConcepts";

export function SessionArchivePage() {
  const { t, i18n } = useTranslation();
  const language = resolveLanguage(i18n.resolvedLanguage);
  const { user, unified, bundled } = useServices();
  const [filters, setFilters] = useState(emptySessionFilters);
  const [methodologyConceptId, setMethodologyConceptId] = useState("");
  const { data: sessions = [] } = useQuery({ queryKey: ["sessions"], queryFn: () => user.listSessions() });
  const { data: cards = [] } = useQuery({ queryKey: ["cards", "archive"], queryFn: () => unified.listCards() });
  const { data: concepts = [] } = useQuery({ queryKey: ["methodology"], queryFn: () => bundled.getMethodologyConcepts() });
  const cardTitles = new Map(cards.map((card) => [card.cardId, card.title ?? t("common.untitled")]));
  const archived = sessions.filter((session) => session.archivedAt);
  const metadataFiltered = filterArchivedSessions(sessions, filters);
  const linkedCardIds = new Set(cards.filter((card) => !methodologyConceptId || cardHasMethodologyConcept(card, methodologyConceptId)).map((card) => card.cardId));
  const visible = methodologyConceptId ? metadataFiltered.filter((session) => session.items.some((item) => linkedCardIds.has(item.cardId))) : metadataFiltered;
  const locale = language === "zh" ? "zh-CN" : language === "en" ? "en-GB" : "it-IT";
  return (
    <main className="page archive-page">
      <header className="page-header">
        <div><p className="eyebrow">{t("archive.eyebrow")}</p><h1>{t("archive.title")}</h1><p className="page-intro">{t("archive.intro")}</p></div>
        <div className="catalog-stat"><strong>{visible.length}</strong><span>{t("archive.results")}</span></div>
      </header>
      <SessionFilters sessions={archived} filters={filters} onChange={setFilters} />
      <label className="statistics-methodology-filter panel"><span>{t("archive.bookFilter")}</span><select value={methodologyConceptId} onChange={(event) => setMethodologyConceptId(event.target.value)}><option value="">{t("catalog.allMethodology")}</option>{concepts.filter((concept) => cards.some((card) => cardHasMethodologyConcept(card, concept.conceptId))).map((concept) => <option key={concept.conceptId} value={concept.conceptId}>{localizedConceptName(concept.conceptId, language, concept.name)}</option>)}</select></label>
      {!visible.length ? <div className="empty-state"><CalendarDays size={30} /><h2>{t("archive.emptyTitle")}</h2><p>{t("archive.emptyText")}</p></div> : (
        <div className="archive-list">
          {visible.map((session) => {
            const participants = Object.values(session.participantCounts).reduce((total, value) => total + value, 0);
            const minutes = session.items.reduce((total, item) => total + (item.durationMinutes ?? 0), 0);
            return (
              <article key={session.sessionId} className="archive-card panel">
                <div className="archive-card__heading"><div><p className="eyebrow">{session.teamName}</p><h2>{session.title}</h2></div><time>{session.scheduledAt ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(session.scheduledAt)) : "—"}</time></div>
                <div className="archive-card__facts"><span><Trophy size={15} /> {session.competition}</span><span><Users size={15} /> {participants} · {session.coachName}</span><span><Clock3 size={15} /> {minutes} {t("common.minutes")}</span></div>
                <div className="archive-card__roles" aria-label={t("session.expectedParticipants")}>
                  {(Object.entries(session.participantCounts) as [keyof typeof session.participantCounts, number][]).map(([role, count]) => (
                    <span key={role}>{t(`roles.${role}`)} <strong>{count}</strong></span>
                  ))}
                </div>
                <ol>{session.items.map((item) => <li key={item.itemId}><Link to={`/cards/${item.cardId}`}>{cardTitles.get(item.cardId) ?? t("common.untitled")}</Link><span>{item.durationMinutes ?? "—"} {t("common.minutes")}</span></li>)}</ol>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
