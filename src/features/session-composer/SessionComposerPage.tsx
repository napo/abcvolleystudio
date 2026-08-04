import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Archive, Clock3, Eye, FileDown, GripVertical, Plus, Search, Trash2, X } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";
import { useServices } from "../../app/services";
import type { TrainingCardSummary, TrainingSession, TrainingSessionItem } from "../../domain/model";
import { contentAssetUrl } from "../../infrastructure/content-package/loadContentPackage";
import { AssetImage } from "../shared/AssetImage";
import { useTranslation } from "react-i18next";
import { resolveLanguage } from "../../i18n";
import { cardHasMethodologyConcept } from "../methodology/methodologyCardLinks";

export function SessionComposerPage() {
  const { t, i18n } = useTranslation();
  const language = resolveLanguage(i18n.resolvedLanguage);
  const { bundled, user, unified } = useServices();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [session, setSession] = useState<TrainingSession | null>(null);
  const [exporting, setExporting] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerTypeId, setPickerTypeId] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const { data: sessions = [] } = useQuery({
    queryKey: ["sessions"],
    queryFn: () => user.listSessions(),
  });
  const { data: cards = [] } = useQuery({
    queryKey: ["cards", "session-picker"],
    queryFn: () => unified.listCards(),
  });
  const { data: pickerCards = [] } = useQuery({
    queryKey: ["cards", "session-picker", pickerSearch],
    queryFn: () => unified.listCards({ search: pickerSearch }),
  });
  const { data: taxonomy } = useQuery({
    queryKey: ["taxonomy"],
    queryFn: () => bundled.getTaxonomy(),
  });
  const { data: concepts = [] } = useQuery({
    queryKey: ["methodology"],
    queryFn: () => bundled.getMethodologyConcepts(),
  });
  const typeTerms = (taxonomy?.terms ?? []).filter(
    (term) => concepts.some((concept) => concept.conceptId === term.termId) && cards.some((card) => cardHasMethodologyConcept(card, term.termId)),
  );
  const visiblePickerCards = pickerTypeId
    ? pickerCards.filter((card) => cardHasMethodologyConcept(card, pickerTypeId))
    : pickerCards;

  useEffect(() => {
    if (session || !sessions.length) return;
    setSession(sessions.find((candidate) => !candidate.archivedAt) ?? null);
  }, [session, sessions]);

  function ensureSession(): TrainingSession {
    if (session) return structuredClone(session);
    const now = new Date().toISOString();
    return {
      sessionId: uuidv4(),
      title: t("session.newTitle"),
      date: null,
      scheduledAt: null,
      teamName: null,
      coachName: null,
      competition: null,
      participantCounts: { setter: 0, middleBlocker: 0, opposite: 0, outsideHitter: 0, libero: 0 },
      notes: null,
      items: [],
      archivedAt: null,
      createdAt: now,
      updatedAt: now,
    };
  }

  async function persist(next: TrainingSession) {
    next.updatedAt = new Date().toISOString();
    setSession(next);
    await user.saveSession(next);
    await queryClient.invalidateQueries({ queryKey: ["sessions"] });
  }

  async function addCard(cardId: string) {
    if (!cardId) return;
    const next = ensureSession();
    const resolved = await unified.getCard(cardId);
    next.items.push({
      itemId: uuidv4(),
      cardId,
      revisionId: null,
      position: next.items.length,
      durationMinutes: resolved?.card.timing?.durationMinutes ?? null,
      note: null,
    });
    await persist(next);
  }

  async function onDragEnd(event: DragEndEvent) {
    if (!session || !event.over || event.active.id === event.over.id) return;
    const from = session.items.findIndex((item) => item.itemId === event.active.id);
    const to = session.items.findIndex((item) => item.itemId === event.over?.id);
    const next = structuredClone(session);
    next.items = arrayMove(next.items, from, to).map((item, index) => ({
      ...item,
      position: index,
    }));
    await persist(next);
  }

  async function remove(itemId: string) {
    if (!session) return;
    const next = structuredClone(session);
    next.items = next.items
      .filter((item) => item.itemId !== itemId)
      .map((item, index) => ({ ...item, position: index }));
    await persist(next);
  }

  async function handlePdf() {
    if (!session?.items.length) return;
    setExporting(true);
    try {
      const entries = await Promise.all(session.items.map(async (item) => {
        const resolved = await unified.getCard(item.cardId);
        if (!resolved) return null;
        const assets = await Promise.all(resolved.card.mediaAssetIds.map((assetId) => bundled.getAsset(assetId)));
        const diagram = assets.find((asset) => asset?.kind === "diagram");
        const diagramUrl = resolved.card.authoredDiagram
          ? await (await import("../../infrastructure/export/authoredDiagramImage")).authoredDiagramToPng(resolved.card.authoredDiagram)
          : diagram?.full ? contentAssetUrl(diagram.full.path) : null;
        return {
          card: resolved.card,
          diagramUrl,
          durationMinutes: item.durationMinutes,
          note: item.note,
        };
      }));
      const completeEntries = entries.filter((entry) => entry !== null);
      const { exportSessionPdf } = await import("../../infrastructure/export/sessionPdf");
      await exportSessionPdf(session, completeEntries, __ABC_CONTENT_VERSION__, language);
    } finally {
      setExporting(false);
    }
  }

  async function archiveSession() {
    if (!session || !canArchive(session)) return;
    const archived = structuredClone(session);
    archived.archivedAt = new Date().toISOString();
    await persist(archived);
    setSession(null);
    await queryClient.invalidateQueries({ queryKey: ["sessions"] });
    navigate("/archive");
  }

  const totalMinutes =
    session?.items.reduce((total, item) => total + (item.durationMinutes ?? 0), 0) ?? 0;

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t("session.eyebrow")}</p>
          <h1>{t("session.title")}</h1>
          <p className="page-intro">{t("session.intro")}</p>
        </div>
        <div className="session-header-actions">
          <div className="catalog-stat"><strong>{totalMinutes}</strong><span>{t("session.planned")}</span></div>
          <button type="button" className="button" onClick={handlePdf} disabled={!session?.items.length || exporting}>
            <FileDown size={17} /> {exporting ? t("session.exporting") : t("session.exportPdf")}
          </button>
          <button type="button" className="button button--primary" onClick={archiveSession} disabled={!session || !canArchive(session)}>
            <Archive size={17} /> {t("session.archive")}
          </button>
        </div>
      </header>
      <section className="session-metadata panel">
        <label><span>{t("session.teamName")}</span><input value={session?.teamName ?? ""} onChange={(event) => updateSessionField(ensureSession, persist, "teamName", event.target.value || null)} /></label>
        <label><span>{t("session.coachName")}</span><input value={session?.coachName ?? ""} onChange={(event) => updateSessionField(ensureSession, persist, "coachName", event.target.value || null)} /></label>
        <label><span>{t("session.scheduledAt")}</span><input type="datetime-local" value={toDateTimeInput(session?.scheduledAt)} onChange={(event) => updateSessionField(ensureSession, persist, "scheduledAt", event.target.value ? new Date(event.target.value).toISOString() : null)} /></label>
        <label><span>{t("session.competition")}</span><input value={session?.competition ?? ""} onChange={(event) => updateSessionField(ensureSession, persist, "competition", event.target.value || null)} /></label>
        <fieldset className="participant-counts">
          <legend>{t("session.expectedParticipants")}</legend>
          {(["setter", "middleBlocker", "opposite", "outsideHitter", "libero"] as const).map((role) => (
            <label key={role}><span>{t(`roles.${role}`)}</span><input type="number" min="0" value={session?.participantCounts?.[role] ?? 0} onChange={(event) => {
              const next = ensureSession();
              next.participantCounts ??= { setter: 0, middleBlocker: 0, opposite: 0, outsideHitter: 0, libero: 0 };
              next.participantCounts[role] = Math.max(0, Number(event.target.value));
              void persist(next);
            }} /></label>
          ))}
        </fieldset>
      </section>
      <div className="session-layout">
        <section className="panel">
          <div className="panel__header">
            <div>
              <p className="eyebrow">{t("session.cards")}</p>
              <h2>{t("session.addFromCatalog")}</h2>
            </div>
          </div>
          <div className="session-picker-toolbar">
            <label className="search-field">
              <Search size={17} />
              <span className="sr-only">{t("catalog.searchLabel")}</span>
              <input
                value={pickerSearch}
                onChange={(event) => setPickerSearch(event.target.value)}
                placeholder={t("catalog.searchPlaceholder")}
              />
              {pickerSearch && (
                <button type="button" onClick={() => setPickerSearch("")} aria-label={t("catalog.clearSearch")}>
                  <X size={15} />
                </button>
              )}
            </label>
            <div className="toolbar-select">
              <select value={pickerTypeId} onChange={(event) => setPickerTypeId(event.target.value)} aria-label={t("catalog.typeFilter")}>
                <option value="">{t("catalog.allTypes")}</option>
                {typeTerms.map((term) => (
                  <option key={term.termId} value={term.termId}>
                    {term.label[language] ?? term.label.it}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="card-picker">
            {visiblePickerCards.map((card) => (
              <button key={card.cardId} type="button" onClick={() => addCard(card.cardId)} aria-label={t("session.addCard", { title: card.title ?? t("common.untitled") })}>
                <AssetImage assetId={card.thumbnailAssetId} alt="" />
                <span>{card.title ?? t("common.untitled")}</span><Plus size={17} />
              </button>
            ))}
          </div>
        </section>
        <section className="panel session-canvas">
          <div className="panel__header">
            <div>
              <p className="eyebrow">{t("session.timeline")}</p>
              <input
                className="title-input"
                value={session?.title ?? t("session.newTitle")}
                onChange={(event) => {
                  const next = ensureSession();
                  next.title = event.target.value;
                  void persist(next);
                }}
                aria-label={t("session.titleLabel")}
              />
            </div>
            <span className="meta-inline"><Clock3 size={16} /> {t("session.memory")}</span>
          </div>
          {!session?.items.length ? (
            <div className="empty-state empty-state--compact">
              <Plus size={28} /><h2>{t("session.emptyTitle")}</h2>
              <p>{t("session.emptyText")}</p>
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext
                items={session.items.map((item) => item.itemId)}
                strategy={verticalListSortingStrategy}
              >
                <ol className="session-timeline">
                  {session.items.map((item, index) => (
                    <SortableSessionItem
                      key={item.itemId}
                      item={item}
                      index={index}
                      card={cards.find((card) => card.cardId === item.cardId) ?? null}
                      onRemove={() => remove(item.itemId)}
                      onDuration={(duration) => {
                        const next = structuredClone(session);
                        const target = next.items.find((candidate) => candidate.itemId === item.itemId);
                        if (target) target.durationMinutes = duration;
                        void persist(next);
                      }}
                    />
                  ))}
                </ol>
              </SortableContext>
            </DndContext>
          )}
        </section>
      </div>
    </main>
  );
}

function updateSessionField<K extends "teamName" | "coachName" | "scheduledAt" | "competition">(
  ensureSession: () => TrainingSession,
  persist: (session: TrainingSession) => Promise<void>,
  field: K,
  value: TrainingSession[K],
) {
  const next = ensureSession();
  next[field] = value;
  void persist(next);
}

function toDateTimeInput(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function canArchive(session: TrainingSession) {
  return Boolean(session.teamName?.trim() && session.coachName?.trim() && session.scheduledAt && session.competition?.trim() && session.items.length);
}

function SortableSessionItem({
  item,
  index,
  card,
  onRemove,
  onDuration,
}: {
  item: TrainingSessionItem;
  index: number;
  card: TrainingCardSummary | null;
  onRemove: () => void;
  onDuration: (value: number | null) => void;
}) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: item.itemId,
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="session-item"
    >
      <button type="button" className="drag-handle" {...attributes} {...listeners} aria-label={t("session.reorder")}>
        <GripVertical size={18} />
      </button>
      <span className="session-item__number">{String(index + 1).padStart(2, "0")}</span>
      <AssetImage className="session-item__thumbnail" assetId={card?.thumbnailAssetId ?? null} alt={card?.title ?? t("common.untitled")} />
      <div className="session-item__body">
        <strong>{card?.title ?? t("common.untitled")}</strong>
        <Link to={`/cards/${item.cardId}`}><Eye size={14} /> {t("session.viewCard")}</Link>
      </div>
      <label className="duration-input">
        <span>{t("common.minutes")}</span>
        <input
          type="number"
          min="0"
          value={item.durationMinutes ?? ""}
          onChange={(event) => onDuration(event.target.value ? Number(event.target.value) : null)}
          aria-label={t("session.durationFor", { title: card?.title ?? t("common.untitled") })}
        />
      </label>
      <button type="button" className="icon-button" onClick={onRemove} aria-label={t("session.remove")}>
        <Trash2 size={17} />
      </button>
    </li>
  );
}
