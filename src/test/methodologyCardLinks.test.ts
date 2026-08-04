import { describe, expect, it } from "vitest";
import type { MethodologyConcept, TrainingCardSummary } from "../domain/model";
import { cardHasMethodologyConcept, methodologyLinksForCard } from "../features/methodology/methodologyCardLinks";

const concept: MethodologyConcept = {
  conceptId: "proposal-game-like",
  conceptType: "proposalType",
  name: "Game Like",
  definition: "Definition",
  relations: [],
  sourceLocator: { kind: "pdf", sourceDocumentId: "book", pageStart: 30, pageEnd: 30, section: "Proposals" },
};

function card(status: "proposed" | "confirmed" | "rejected"): TrainingCardSummary {
  return {
    cardId: "card-1",
    title: "Card",
    description: null,
    proposalTypeTermId: null,
    abcPhaseTermId: null,
    tagAssignments: [{ assignmentId: "tag-1", termId: concept.conceptId, status, origin: "importRule", rationale: null, reviewedBy: null, reviewedAt: null }],
    thumbnailAssetId: null,
    reviewStatus: "approved",
    authoredDiagram: null,
  };
}

describe("methodology card links", () => {
  it("keeps proposed links visibly distinct", () => {
    expect(methodologyLinksForCard(card("proposed"), [concept])).toEqual([{ concept, status: "proposed" }]);
    expect(cardHasMethodologyConcept(card("proposed"), concept.conceptId)).toBe(true);
  });

  it("does not expose rejected links", () => {
    expect(methodologyLinksForCard(card("rejected"), [concept])).toEqual([]);
    expect(cardHasMethodologyConcept(card("rejected"), concept.conceptId)).toBe(false);
  });
});
