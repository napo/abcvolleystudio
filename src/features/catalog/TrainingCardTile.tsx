import { ArrowUpRight, Clock3 } from "lucide-react";
import { Link } from "react-router-dom";
import type { TaxonomyTerm, TrainingCardSummary } from "../../domain/model";
import { AssetImage } from "../shared/AssetImage";
import { ReviewBadge } from "../shared/ReviewBadge";
import { TagChip } from "../shared/TagChip";
import { useTranslation } from "react-i18next";
import { resolveLanguage } from "../../i18n";
import { AuthoredDiagramView } from "../authoring/AuthoredDiagramView";

export function TrainingCardTile({
  card,
  terms,
  view,
}: {
  card: TrainingCardSummary;
  terms: Map<string, TaxonomyTerm>;
  view: "grid" | "list";
}) {
  const { t, i18n } = useTranslation();
  const language = resolveLanguage(i18n.resolvedLanguage);
  const visibleTags = card.tagAssignments.filter((tag) => tag.status !== "rejected").slice(0, 3);
  return (
    <article className={`card-tile card-tile--${view}`}>
      <Link className="card-tile__media" to={`/cards/${card.cardId}`}>
        {card.authoredDiagram ? (
          <AuthoredDiagramView diagram={card.authoredDiagram} title={t("detail.diagramAlt", { title: card.title ?? t("common.untitled") })} />
        ) : (
          <AssetImage assetId={card.thumbnailAssetId} alt={t("detail.diagramAlt", { title: card.title ?? t("common.untitled") })} />
        )}
        <ReviewBadge status={card.reviewStatus} />
      </Link>
      <div className="card-tile__body">
        <div className="card-tile__kicker">
          <span>{termLabel(card.proposalTypeTermId, terms, language) ?? t("catalog.typePending")}</span>
          {card.description && (
            <span className="meta-inline">
              <Clock3 size={14} />
              {t("release.short")}
            </span>
          )}
        </div>
        <h2>
          <Link to={`/cards/${card.cardId}`}>
            {card.title || t("common.untitled")}
            <ArrowUpRight size={17} />
          </Link>
        </h2>
        <p>{card.description ?? t("catalog.descriptionMissing")}</p>
        <div className="tag-row">
          {visibleTags.map((assignment) => (
            <TagChip
              key={assignment.assignmentId}
              label={terms.get(assignment.termId)?.label[language] ?? terms.get(assignment.termId)?.label.it ?? humanize(assignment.termId)}
              status={assignment.status}
            />
          ))}
        </div>
      </div>
    </article>
  );
}

function termLabel(termId: string | null, terms: Map<string, TaxonomyTerm>, language: string) {
  const label = termId ? terms.get(termId)?.label : null;
  return label ? label[language] ?? label.it : null;
}

function humanize(value: string) {
  return value
    .replace(/^(proposal|method|legacy-target)-/, "")
    .replaceAll("-", " ")
    .replace(/^\w/, (letter) => letter.toUpperCase());
}
