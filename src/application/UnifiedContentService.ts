import { compareCardTitles, matchesCardQuery, normalizeSearchText } from "../domain/cardQuery";
import type {
  CardQuery,
  ResolvedCard,
  Revision,
  TrainingCard,
  TrainingCardSummary,
} from "../domain/model";
import type {
  BundledContentRepository,
  UserContentRepository,
} from "../domain/repositories";

export class UnifiedContentService {
  constructor(
    private readonly bundled: BundledContentRepository,
    private readonly user: UserContentRepository,
  ) {}

  async listCards(query: CardQuery = {}): Promise<TrainingCardSummary[]> {
    const bundledCards = await this.bundled.listCards(query);
    const userCards = await this.user.listUserCards();
    const resolvedBundled = await Promise.all(
      bundledCards.map(async (summary) => {
        const revision = await this.user.getActiveRevision(summary.cardId);
        return revision ? toSummary(revision.snapshot) : summary;
      }),
    );
    const normalizedSearch = normalizeSearchText(query.search ?? "");
    const userSummaries = userCards
      .filter((card) => matchesCardQuery(card, query, normalizedSearch))
      .map(toSummary);
    return [...resolvedBundled, ...userSummaries].sort((left, right) =>
      compareCardTitles(left.title, right.title),
    );
  }

  async getCard(cardId: string): Promise<ResolvedCard | null> {
    const userCard = await this.user.getUserCard(cardId);
    if (userCard) {
      return { card: userCard, origin: "user", baseCard: null, activeRevision: null };
    }
    const baseCard = await this.bundled.getCard(cardId);
    if (!baseCard) return null;
    const activeRevision = await this.user.getActiveRevision(cardId);
    if (!activeRevision) {
      return { card: baseCard, origin: "bundled", baseCard, activeRevision: null };
    }
    return {
      card: activeRevision.snapshot,
      origin: "userRevision",
      baseCard,
      activeRevision,
    };
  }

  async getCardHistory(cardId: string): Promise<{
    baseCard: TrainingCard | null;
    revisions: Revision[];
  }> {
    return {
      baseCard: await this.bundled.getCard(cardId),
      revisions: await this.user.listRevisions(cardId),
    };
  }
}

function toSummary(card: TrainingCard): TrainingCardSummary {
  return {
    cardId: card.cardId,
    title: card.title,
    description: card.description,
    proposalTypeTermId: card.proposalTypeTermId,
    abcPhaseTermId: card.abcPhaseTermId,
    tagAssignments: structuredClone(card.tagAssignments),
    thumbnailAssetId: card.mediaAssetIds[0] ?? null,
    reviewStatus: card.reviewStatus,
    authoredDiagram: card.authoredDiagram ?? null,
  };
}
