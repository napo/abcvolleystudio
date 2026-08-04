import { compareCardTitles, matchesCardQuery, normalizeSearchText } from "../../domain/cardQuery";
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
    const normalizedSearch = normalizeSearchText(query.search ?? "");
    const summaries = this.content.cards
      .filter((card) => matchesCardQuery(card, query, normalizedSearch))
      .map((card) => toSummary(card));

    return summaries.sort((left, right) => {
      if (query.sort === "titleDesc") {
        return compareCardTitles(right.title, left.title);
      }
      if (query.sort === "source") {
        return left.cardId.localeCompare(right.cardId);
      }
      return compareCardTitles(left.title, right.title);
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
