import type {
  CardQuery,
  ContentPackage,
  MediaAsset,
  TrainingCard,
  TrainingCardSummary,
} from "../../domain/model";
import type { BundledContentRepository } from "../../domain/repositories";

export class InMemoryBundledContentRepository implements BundledContentRepository {
  constructor(private readonly content: ContentPackage) {}

  async getManifest() {
    return structuredClone(this.content.manifest);
  }

  async getSources() {
    return structuredClone(this.content.sources);
  }

  async getContributors() {
    return structuredClone(this.content.contributors);
  }

  async getTaxonomy() {
    return structuredClone(this.content.taxonomy);
  }

  async getMethodologyConcepts() {
    return structuredClone(this.content.concepts);
  }

  async listCards(query: CardQuery = {}): Promise<TrainingCardSummary[]> {
    const normalizedSearch = normalize(query.search ?? "");
    const summaries = this.content.cards
      .filter((card) => matches(card, query, normalizedSearch))
      .map((card) => toSummary(card));

    return summaries.sort((left, right) => {
      if (query.sort === "titleDesc") {
        return compareTitles(right.title, left.title);
      }
      if (query.sort === "source") {
        return left.cardId.localeCompare(right.cardId);
      }
      return compareTitles(left.title, right.title);
    });
  }

  async getCard(cardId: string): Promise<TrainingCard | null> {
    const card = this.content.cards.find((candidate) => candidate.cardId === cardId);
    return card ? structuredClone(card) : null;
  }

  async getAsset(assetId: string): Promise<MediaAsset | null> {
    const asset = this.content.assets.find((candidate) => candidate.assetId === assetId);
    return asset ? structuredClone(asset) : null;
  }
}

function toSummary(card: TrainingCard): TrainingCardSummary {
  const thumbnailAssetId = card.mediaAssetIds[0] ?? null;
  return {
    cardId: card.cardId,
    title: card.title,
    description: card.description,
    proposalTypeTermId: card.proposalTypeTermId,
    abcPhaseTermId: card.abcPhaseTermId,
    tagAssignments: structuredClone(card.tagAssignments),
    thumbnailAssetId,
    reviewStatus: card.reviewStatus,
    authoredDiagram: card.authoredDiagram ?? null,
  };
}

function matches(card: TrainingCard, query: CardQuery, normalizedSearch: string): boolean {
  if (normalizedSearch) {
    const haystack = normalize(
      [
        card.title,
        card.description,
        card.execution,
        card.organisation,
        ...(card.objectives ?? []),
        ...(card.constraints ?? []),
      ]
        .filter(Boolean)
        .join(" "),
    );
    if (!haystack.includes(normalizedSearch)) return false;
  }
  if (
    query.proposalTypeTermIds?.length &&
    (!card.proposalTypeTermId || !query.proposalTypeTermIds.includes(card.proposalTypeTermId))
  ) {
    return false;
  }
  if (
    query.abcPhaseTermIds?.length &&
    (!card.abcPhaseTermId || !query.abcPhaseTermIds.includes(card.abcPhaseTermId))
  ) {
    return false;
  }
  if (
    query.reviewStatuses?.length &&
    !query.reviewStatuses.includes(card.reviewStatus)
  ) {
    return false;
  }
  if (query.tagTermIds?.length) {
    const confirmedTerms = new Set(
      card.tagAssignments
        .filter((assignment) => assignment.status === "confirmed")
        .map((assignment) => assignment.termId),
    );
    if (!query.tagTermIds.every((termId) => confirmedTerms.has(termId))) return false;
  }
  return true;
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("it")
    .trim();
}

function compareTitles(left: string | null, right: string | null): number {
  return (left ?? "Senza titolo").localeCompare(right ?? "Senza titolo", "it", {
    sensitivity: "base",
  });
}
