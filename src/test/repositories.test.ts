import { describe, expect, it } from "vitest";
import { UnifiedContentService } from "../application/UnifiedContentService";
import type { ContentPackage, Revision, TrainingCard } from "../domain/model";
import { InMemoryBundledContentRepository } from "../infrastructure/in-memory/InMemoryBundledContentRepository";
import { InMemoryUserContentRepository } from "../infrastructure/in-memory/InMemoryUserContentRepository";

const baseCard = makeCard("11111111-1111-4111-8111-111111111111", "Originale");
const content: ContentPackage = {
  manifest: {
    contentVersion: "0.2.0",
    schemaVersion: "1.0.0",
    generatedAt: "2026-07-23T00:00:00Z",
    components: {},
  },
  sources: [],
  contributors: [],
  taxonomy: { schemaVersion: "1.0.0", terms: [] },
  concepts: [],
  cards: [baseCard],
  assets: [],
};

describe("UnifiedContentService", () => {
  it("overlays the active user revision without changing the bundled card", async () => {
    const bundled = new InMemoryBundledContentRepository(content);
    const user = new InMemoryUserContentRepository();
    const service = new UnifiedContentService(bundled, user);
    const revised = makeCard(baseCard.cardId, "Revisione");
    const revision: Revision = {
      revisionId: "22222222-2222-4222-8222-222222222222",
      cardId: baseCard.cardId,
      parentRevisionId: null,
      baseContentVersion: "0.2.0",
      baseCardChecksum: `sha256:${"a".repeat(64)}`,
      authorContributorId: "reviewer",
      createdAt: "2026-07-23T12:00:00Z",
      reviewStatus: "inReview",
      snapshot: revised,
    };
    await user.saveRevision(revision);

    const result = await service.getCard(baseCard.cardId);
    expect(result?.card.title).toBe("Revisione");
    expect(result?.origin).toBe("userRevision");
    expect((await bundled.getCard(baseCard.cardId))?.title).toBe("Originale");
  });

  it("reveals the bundled card after deleting the active revision", async () => {
    const bundled = new InMemoryBundledContentRepository(content);
    const user = new InMemoryUserContentRepository();
    const service = new UnifiedContentService(bundled, user);
    const revision: Revision = {
      revisionId: "33333333-3333-4333-8333-333333333333",
      cardId: baseCard.cardId,
      parentRevisionId: null,
      baseContentVersion: "0.2.0",
      baseCardChecksum: null,
      authorContributorId: "reviewer",
      createdAt: "2026-07-23T12:00:00Z",
      reviewStatus: "approved",
      snapshot: makeCard(baseCard.cardId, "Temporanea"),
    };
    await user.saveRevision(revision);
    await user.deleteRevision(revision.revisionId);
    expect((await service.getCard(baseCard.cardId))?.card.title).toBe("Originale");
  });
});

function makeCard(cardId: string, title: string): TrainingCard {
  return {
    cardId,
    title,
    description: null,
    proposalTypeTermId: null,
    abcPhaseTermId: null,
    objectives: null,
    organisation: null,
    execution: "Esecuzione",
    rules: null,
    constraints: null,
    timing: null,
    rotations: null,
    participants: null,
    roles: null,
    tagAssignments: [],
    mediaAssetIds: [],
    attributions: [],
    sourceDocumentId: "source",
    sourceLocator: {
      kind: "workbook",
      sourceDocumentId: "source",
      sheetName: "Sheet",
      cellRange: "A1:P53",
    },
    originalImportedValues: [],
    fieldReview: {},
    reviewStatus: "approved",
    currentRevisionId: null,
  };
}
