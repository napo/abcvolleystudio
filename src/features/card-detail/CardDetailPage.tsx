import {
  ArrowLeft,
  CalendarPlus,
  Clock3,
  Copy,
  FileDown,
  MapPin,
  Pencil,
  RotateCcw,
  BookOpen,
  Users,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";
import { useServices } from "../../app/services";
import type { TrainingSession } from "../../domain/model";
import { contentAssetUrl } from "../../infrastructure/content-package/loadContentPackage";
import { AssetImage } from "../shared/AssetImage";
import { AuthoredDiagramView } from "../authoring/AuthoredDiagramView";
import { ReviewBadge } from "../shared/ReviewBadge";
import { TagChip } from "../shared/TagChip";
import { useTranslation } from "react-i18next";
import { methodologyEnglish } from "../../i18n/methodology.en";
import { methodologyLinksForCard } from "../methodology/methodologyCardLinks";

export function CardDetailPage() {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage === "en" ? "en" : "it";
  const { cardId = "" } = useParams();
  const { bundled, unified, user } = useServices();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const { data: resolved, isLoading } = useQuery({
    queryKey: ["card", cardId],
    queryFn: () => unified.getCard(cardId),
  });
  const { data: taxonomy } = useQuery({
    queryKey: ["taxonomy"],
    queryFn: () => bundled.getTaxonomy(),
  });
  const { data: concepts = [] } = useQuery({
    queryKey: ["methodology"],
    queryFn: () => bundled.getMethodologyConcepts(),
  });
  const card = resolved?.card;
  const { data: assets = [] } = useQuery({
    queryKey: ["card-assets", card?.mediaAssetIds],
    queryFn: () => Promise.all((card?.mediaAssetIds ?? []).map((assetId) => bundled.getAsset(assetId))),
    enabled: Boolean(card),
  });
  const terms = useMemo(
    () => new Map((taxonomy?.terms ?? []).map((term) => [term.termId, term.label[language] ?? term.label.it])),
    [taxonomy, language],
  );

  if (isLoading) return <main className="page"><p>{t("detail.loading")}</p></main>;
  if (!card || !resolved) {
    return (
      <main className="page empty-state">
        <h1>{t("detail.unavailable")}</h1>
        <Link to="/">{t("detail.back")}</Link>
      </main>
    );
  }
  const diagram = assets.find((asset) => asset?.kind === "diagram");
  const methodologyLinks = methodologyLinksForCard(card, concepts);

  async function handleDuplicate() {
    if (!card) return;
    setBusy("duplicate");
    const duplicate = structuredClone(card);
    duplicate.cardId = uuidv4();
    duplicate.title = `${card.title ?? t("common.untitled")} — ${t("detail.copySuffix")}`;
    duplicate.sourceDocumentId = card.sourceDocumentId;
    duplicate.reviewStatus = "inReview";
    duplicate.currentRevisionId = null;
    await user.saveUserCard(duplicate);
    await queryClient.invalidateQueries({ queryKey: ["cards"] });
    navigate(`/cards/${duplicate.cardId}`);
  }

  async function handleAddToSession() {
    if (!card) return;
    setBusy("session");
    const sessions = await user.listSessions();
    const now = new Date().toISOString();
    const session: TrainingSession = sessions[0] ?? {
      sessionId: uuidv4(),
      title: t("detail.draftSession"),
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
    session.items.push({
      itemId: uuidv4(),
      cardId: card.cardId,
      revisionId: resolved.activeRevision?.revisionId ?? null,
      position: session.items.length,
      durationMinutes: card.timing?.durationMinutes ?? null,
      note: null,
    });
    session.updatedAt = now;
    await user.saveSession(session);
    await queryClient.invalidateQueries({ queryKey: ["sessions"] });
    navigate("/sessions");
  }

  async function handlePdf() {
    if (!card) return;
    setBusy("pdf");
    try {
      const diagramUrl = card.authoredDiagram
        ? await (await import("../../infrastructure/export/authoredDiagramImage")).authoredDiagramToPng(card.authoredDiagram)
        : diagram?.full ? contentAssetUrl(diagram.full.path) : null;
      const { exportCardPdf } = await import("../../infrastructure/export/cardPdf");
      await exportCardPdf(card, diagramUrl, __ABC_CONTENT_VERSION__, language);
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="page detail-page">
      <Link to="/" className="back-link">
        <ArrowLeft size={17} /> {t("detail.catalog")}
      </Link>
      <header className="detail-header">
        <div>
          <div className="detail-header__meta">
            <ReviewBadge status={card.reviewStatus} />
            <span>{resolved.origin === "bundled" ? t("detail.bundled") : t("detail.personal")}</span>
          </div>
          <h1>{card.title ?? t("common.untitled")}</h1>
          <p>{card.description ?? t("detail.noDescription")}</p>
        </div>
        <div className="detail-actions">
          <Link className="button button--primary" to={card.sourceLocator.kind === "user" ? `/authoring/${card.cardId}` : `/review/${card.cardId}`}>
            <Pencil size={17} /> {t("detail.edit")}
          </Link>
          <button type="button" className="button" onClick={handleDuplicate} disabled={Boolean(busy)}>
            <Copy size={17} /> {t("detail.duplicate")}
          </button>
          <button type="button" className="button" onClick={handleAddToSession} disabled={Boolean(busy)}>
            <CalendarPlus size={17} /> {t("detail.add")}
          </button>
          <button type="button" className="button" onClick={handlePdf} disabled={Boolean(busy)}>
            <FileDown size={17} /> {busy === "pdf" ? t("detail.exporting") : t("detail.export")}
          </button>
        </div>
      </header>

      <section className="detail-layout">
        <div className="detail-main">
          <figure className="diagram-panel">
            {card.authoredDiagram ? (
              <AuthoredDiagramView
                diagram={card.authoredDiagram}
                className="authored-diagram"
                title={t("detail.diagramAlt", { title: card.title ?? t("common.untitled") })}
              />
            ) : (
              <AssetImage
                assetId={diagram?.assetId ?? card.mediaAssetIds[0] ?? null}
                variant="full"
                alt={t("detail.diagramAlt", { title: card.title ?? t("common.untitled") })}
              />
            )}
            <figcaption>{t("detail.diagramCaption")}</figcaption>
          </figure>
          <div className="detail-sections">
            <DetailSection index="01" title={t("detail.objective")} value={card.objectives?.join("\n")} />
            <DetailSection index="02" title={t("detail.organisation")} value={card.organisation} />
            <DetailSection index="03" title={t("detail.execution")} value={card.execution} />
            <DetailSection index="04" title={t("detail.rules")}>
              <ListValues values={[...(card.rules ?? []), ...(card.constraints ?? [])]} emptyLabel={t("common.unknown")} />
            </DetailSection>
            <DetailSection index="05" title={t("detail.timing")}>
              <div className="fact-grid">
                <Fact
                  icon={<Clock3 size={18} />}
                  label={t("detail.duration")}
                  value={
                    card.timing?.durationMinutes
                      ? `${card.timing.durationMinutes} min`
                      : card.timing?.legacyValue ?? t("detail.undefined")
                  }
                />
                <Fact
                  icon={<RotateCcw size={18} />}
                  label={t("detail.rotations")}
                  value={card.rotations?.map((rotation) => rotation.label).join(", ") ?? t("detail.reviewNeeded")}
                />
                <Fact
                  icon={<Users size={18} />}
                  label={t("detail.participants")}
                  value={t("detail.reviewNeeded")}
                />
              </div>
            </DetailSection>
          </div>
        </div>
        <aside className="detail-aside">
          <section>
            <p className="eyebrow">{t("detail.methodologyTags")}</p>
            <div className="tag-row tag-row--stack">
              {card.tagAssignments.map((assignment) => (
                <TagChip
                  key={assignment.assignmentId}
                  label={terms.get(assignment.termId) ?? assignment.termId.replaceAll("-", " ")}
                  status={assignment.status}
                />
              ))}
            </div>
          </section>
          <section className="book-reference-card">
            <p className="eyebrow"><BookOpen size={15} /> {t("detail.bookReferences")}</p>
            {methodologyLinks.length ? methodologyLinks.map(({ concept, status }) => {
              const translated = methodologyEnglish[concept.conceptId];
              const name = language === "en" ? translated?.name ?? concept.name : concept.name;
              const definition = language === "en" ? translated?.definition ?? concept.definition : concept.definition;
              return <Link key={concept.conceptId} to={`/theory-exercises?concept=${concept.conceptId}&card=${card.cardId}`} className={`book-reference book-reference--${status}`}>
                <span><strong>{name}</strong><small>{t("methodology.page")} {concept.sourceLocator.pageStart}{concept.sourceLocator.pageEnd !== concept.sourceLocator.pageStart ? `–${concept.sourceLocator.pageEnd}` : ""} · {t(`theoryExercises.${status}`)}</small></span>
                <p>{definition}</p>
              </Link>;
            }) : <p>{t("detail.noBookReferences")}</p>}
          </section>
          <section className="provenance-card">
            <p className="eyebrow">{t("detail.provenance")}</p>
            <h3>{card.sourceLocator.kind === "user" ? t("authoring.localAuthor") : "Davide Mazzanti"}</h3>
            <dl>
              <div><dt>{t("common.source")}</dt><dd>{card.sourceLocator.kind === "user" ? t("authoring.createdInApp") : t("detail.privateArchive")}</dd></div>
              {card.sourceLocator.kind === "workbook" && <><div><dt>{t("common.sheet")}</dt><dd>{card.sourceLocator.sheetName}</dd></div><div><dt>{t("common.range")}</dt><dd>{card.sourceLocator.cellRange}</dd></div></>}
              <div><dt>{t("common.version")}</dt><dd>{__ABC_CONTENT_VERSION__}</dd></div>
            </dl>
            {card.sourceLocator.kind === "workbook" && <Link to={`/review/${card.cardId}`}><MapPin size={16} /> {t("detail.compare")}</Link>}
          </section>
          <p className="temporary-note">
            {t("detail.temporary")}
          </p>
        </aside>
      </section>
    </main>
  );
}

function DetailSection({
  index,
  title,
  value,
  children,
}: {
  index: string;
  title: string;
  value?: string | null;
  children?: React.ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <section className="detail-section">
      <div className="detail-section__title"><span>{index}</span><h2>{title}</h2></div>
      <div className="detail-section__content">
        {children ?? <p>{value || t("common.unknown")}</p>}
      </div>
    </section>
  );
}

function ListValues({ values, emptyLabel }: { values: string[]; emptyLabel: string }) {
  if (!values.length) return <p>{emptyLabel}</p>;
  return <ul>{values.map((value) => <li key={value}>{value}</li>)}</ul>;
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="fact"><span>{icon}</span><div><small>{label}</small><strong>{value}</strong></div></div>;
}
