import {
  Check,
  ChevronRight,
  CircleAlert,
  Download,
  Save,
  X,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";
import { useServices } from "../../app/services";
import type { TagAssignment, TrainingCard } from "../../domain/model";
import { AssetImage } from "../shared/AssetImage";
import { ReviewBadge } from "../shared/ReviewBadge";
import { TagChip } from "../shared/TagChip";
import { useTranslation } from "react-i18next";
import { resolveLanguage } from "../../i18n";
import { AuthoredDiagramView } from "../authoring/AuthoredDiagramView";

interface ReviewForm {
  title: string;
  description: string;
  organisation: string;
  execution: string;
  constraints: string;
}

export function ImportReviewPage() {
  const { t, i18n } = useTranslation();
  const language = resolveLanguage(i18n.resolvedLanguage);
  const { cardId } = useParams();
  const navigate = useNavigate();
  const { bundled, unified, user } = useServices();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState(cardId ?? "");
  const [notice, setNotice] = useState("");
  const { data: cards = [] } = useQuery({
    queryKey: ["cards", "review-queue"],
    queryFn: () => unified.listCards({ sort: "source" }),
  });
  useEffect(() => {
    if (!selectedId && cards[0]) setSelectedId(cards[0].cardId);
  }, [cards, selectedId]);
  useEffect(() => {
    if (cardId) setSelectedId(cardId);
  }, [cardId]);
  const { data: resolved } = useQuery({
    queryKey: ["card", selectedId],
    queryFn: () => unified.getCard(selectedId),
    enabled: Boolean(selectedId),
  });
  const { data: taxonomy } = useQuery({
    queryKey: ["taxonomy"],
    queryFn: () => bundled.getTaxonomy(),
  });
  const card = resolved?.card;
  const { data: assets = [] } = useQuery({
    queryKey: ["card-assets", card?.mediaAssetIds],
    queryFn: () => Promise.all((card?.mediaAssetIds ?? []).map((id) => bundled.getAsset(id))),
    enabled: Boolean(card),
  });
  const terms = useMemo(
    () => new Map((taxonomy?.terms ?? []).map((term) => [term.termId, term.label[language] ?? term.label.it])),
    [taxonomy, language],
  );
  const { register, reset, handleSubmit } = useForm<ReviewForm>();
  useEffect(() => {
    if (!card) return;
    reset({
      title: card.title ?? "",
      description: card.description ?? "",
      organisation: card.organisation ?? "",
      execution: card.execution ?? "",
      constraints: card.constraints?.join("\n") ?? "",
    });
  }, [card, reset]);

  const sourcePreview = assets.find((asset) => asset?.kind === "sourcePreview");

  async function saveReview(values: ReviewForm, approve = false) {
    if (!card) return;
    const snapshot = structuredClone(card);
    snapshot.title = values.title || null;
    snapshot.description = values.description || null;
    snapshot.organisation = values.organisation || null;
    snapshot.execution = values.execution || null;
    snapshot.constraints = values.constraints
      ? values.constraints.split("\n").map((value) => value.trim()).filter(Boolean)
      : null;
    snapshot.reviewStatus = approve ? "approved" : "inReview";
    snapshot.fieldReview.title = { state: values.title ? "known" : "unknown", note: null };
    snapshot.fieldReview.execution = {
      state: values.execution ? "known" : "unknown",
      note: null,
    };
    const revisionId = uuidv4();
    snapshot.currentRevisionId = revisionId;
    await user.saveRevision({
      revisionId,
      cardId: card.cardId,
      parentRevisionId: resolved?.activeRevision?.revisionId ?? null,
      baseContentVersion: __ABC_CONTENT_VERSION__,
      baseCardChecksum: await hashCard(resolved?.baseCard ?? card),
      authorContributorId: "maurizio-napolitano",
      createdAt: new Date().toISOString(),
      reviewStatus: snapshot.reviewStatus,
      snapshot,
    });
    await queryClient.invalidateQueries({ queryKey: ["cards"] });
    await queryClient.invalidateQueries({ queryKey: ["card", card.cardId] });
    setNotice(approve ? t("review.approved") : t("review.saved"));
  }

  async function updateTag(assignment: TagAssignment, status: TagAssignment["status"]) {
    if (!card) return;
    const next = structuredClone(card);
    next.tagAssignments = next.tagAssignments.map((candidate) =>
      candidate.assignmentId === assignment.assignmentId
        ? {
            ...candidate,
            status,
            reviewedBy: "maurizio-napolitano",
            reviewedAt: new Date().toISOString(),
          }
        : candidate,
    );
    const revisionId = uuidv4();
    next.currentRevisionId = revisionId;
    next.reviewStatus = "inReview";
    await user.saveRevision({
      revisionId,
      cardId: card.cardId,
      parentRevisionId: resolved?.activeRevision?.revisionId ?? null,
      baseContentVersion: __ABC_CONTENT_VERSION__,
      baseCardChecksum: await hashCard(resolved?.baseCard ?? card),
      authorContributorId: "maurizio-napolitano",
      createdAt: new Date().toISOString(),
      reviewStatus: "inReview",
      snapshot: next,
    });
    await queryClient.invalidateQueries({ queryKey: ["cards"] });
    await queryClient.invalidateQueries({ queryKey: ["card", card.cardId] });
  }

  async function exportDecisions() {
    const snapshot = await user.exportSnapshot();
    const decisions = {
      schemaVersion: "1.0.0",
      contentVersion: __ABC_CONTENT_VERSION__,
      reviewerContributorId: "maurizio-napolitano",
      exportedAt: new Date().toISOString(),
      revisions: snapshot.revisions,
    };
    downloadJson(decisions, `abc-review-decisions-${new Date().toISOString().slice(0, 10)}.json`);
  }

  return (
    <main className="page review-page">
      <header className="page-header page-header--compact">
        <div>
          <p className="eyebrow">{t("review.quality")}</p>
          <h1>{t("review.title")}</h1>
          <p className="page-intro">{t("review.intro")}</p>
        </div>
        <button className="button" type="button" onClick={exportDecisions}>
          <Download size={17} /> {t("review.export")}
        </button>
      </header>
      <div className="review-layout">
        <aside className="review-queue">
          <div className="review-queue__header"><span>{t("review.cards", { count: cards.length })}</span><small>{t("release.short")}</small></div>
          {cards.map((candidate, index) => (
            <button
              key={candidate.cardId}
              type="button"
              className={selectedId === candidate.cardId ? "is-active" : ""}
              onClick={() => {
                setSelectedId(candidate.cardId);
                navigate(`/review/${candidate.cardId}`, { replace: true });
              }}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div><strong>{candidate.title ?? t("common.untitled")}</strong><ReviewBadge status={candidate.reviewStatus} /></div>
              <ChevronRight size={17} />
            </button>
          ))}
        </aside>
        {card ? (
          <section className="review-workspace">
            <div className="source-comparison">
              <div className="source-comparison__header">
                <div><p className="eyebrow">{t("review.visualSource")}</p><h2>{card.sourceLocator.kind === "workbook" ? card.sourceLocator.sheetName : t("authoring.createdInApp")}</h2></div>
                {card.sourceLocator.kind === "workbook" && <code>{card.sourceLocator.cellRange}</code>}
              </div>
              {card.authoredDiagram ? (
                <AuthoredDiagramView diagram={card.authoredDiagram} title={card.title ?? t("common.untitled")} />
              ) : (
                <AssetImage
                  assetId={sourcePreview?.assetId ?? null}
                  variant="full"
                  alt={t("review.originalRegion", { range: card.sourceLocator.kind === "workbook" ? card.sourceLocator.cellRange : "—" })}
                />
              )}
            </div>
            <form
              className="review-form"
              onSubmit={handleSubmit((values) => saveReview(values, false))}
            >
              <div className="review-form__header">
                <div><p className="eyebrow">{t("review.structured")}</p><h2>{t("review.normalized")}</h2></div>
                <span className="temporary-pill"><CircleAlert size={14} /> {t("review.temporary")}</span>
              </div>
              {notice && <p className="inline-notice">{notice}</p>}
              <label><span>{t("review.fieldTitle")}</span><input {...register("title")} /></label>
              <label><span>{t("review.description")}</span><textarea rows={3} {...register("description")} placeholder="unknown" /></label>
              <label><span>{t("review.organisation")}</span><textarea rows={4} {...register("organisation")} placeholder="unknown" /></label>
              <label><span>{t("review.execution")}</span><textarea rows={6} {...register("execution")} /></label>
              <label><span>{t("review.constraints")}</span><textarea rows={5} {...register("constraints")} /></label>
              <fieldset className="tag-review">
                <legend>{t("review.proposals")}</legend>
                {card.tagAssignments.map((assignment) => (
                  <div key={assignment.assignmentId}>
                    <TagChip
                      label={terms.get(assignment.termId) ?? assignment.termId.replaceAll("-", " ")}
                      status={assignment.status}
                    />
                    <span>{assignment.rationale}</span>
                    <div>
                      <button type="button" onClick={() => updateTag(assignment, "confirmed")} title={t("common.confirm")}><Check size={16} /></button>
                      <button type="button" onClick={() => updateTag(assignment, "rejected")} title={t("common.reject")}><X size={16} /></button>
                    </div>
                  </div>
                ))}
              </fieldset>
              <details className="raw-values">
                <summary>{t("review.originalValues", { count: card.originalImportedValues.length })}</summary>
                <div>
                  {card.originalImportedValues.map((value) => (
                    <p key={value.cell}><code>{value.cell}</code><span>{String(value.rawValue)}</span><small>{value.normalizedPath ?? t("review.unmapped")}</small></p>
                  ))}
                </div>
              </details>
              <div className="review-form__actions">
                <button className="button" type="submit"><Save size={17} /> {t("review.save")}</button>
                <button
                  className="button button--primary"
                  type="button"
                  onClick={handleSubmit((values) => saveReview(values, true))}
                  disabled={!card.title || !card.execution || !card.attributions.length}
                >
                  <Check size={17} /> {t("review.approve")}
                </button>
              </div>
            </form>
          </section>
        ) : (
          <section className="empty-state"><h2>{t("review.select")}</h2></section>
        )}
      </div>
    </main>
  );
}

async function hashCard(card: TrainingCard): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(card));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return `sha256:${[...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function downloadJson(value: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
