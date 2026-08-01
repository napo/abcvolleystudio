import type {
  MethodologyConcept,
  TagAssignmentStatus,
  TrainingCard,
  TrainingCardSummary,
} from "../../domain/model";

export interface MethodologyCardLink {
  concept: MethodologyConcept;
  status: Exclude<TagAssignmentStatus, "rejected">;
}

export function methodologyLinksForCard(
  card: Pick<TrainingCard | TrainingCardSummary, "tagAssignments" | "proposalTypeTermId" | "abcPhaseTermId">,
  concepts: MethodologyConcept[],
): MethodologyCardLink[] {
  const statusByTerm = new Map<string, Exclude<TagAssignmentStatus, "rejected">>();
  for (const assignment of card.tagAssignments) {
    if (assignment.status === "rejected") continue;
    const current = statusByTerm.get(assignment.termId);
    if (!current || assignment.status === "confirmed") statusByTerm.set(assignment.termId, assignment.status);
  }
  if (card.proposalTypeTermId) statusByTerm.set(card.proposalTypeTermId, "confirmed");
  if (card.abcPhaseTermId) statusByTerm.set(card.abcPhaseTermId, "confirmed");
  return concepts
    .filter((concept) => statusByTerm.has(concept.conceptId))
    .map((concept) => ({ concept, status: statusByTerm.get(concept.conceptId)! }));
}

export function cardHasMethodologyConcept(
  card: Pick<TrainingCard | TrainingCardSummary, "tagAssignments" | "proposalTypeTermId" | "abcPhaseTermId">,
  conceptId: string,
) {
  return card.proposalTypeTermId === conceptId || card.abcPhaseTermId === conceptId || card.tagAssignments.some(
    (assignment) => assignment.termId === conceptId && assignment.status !== "rejected",
  );
}
