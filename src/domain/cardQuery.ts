import type { CardQuery, TrainingCard } from "./model";

export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("it")
    .trim();
}

export function matchesCardQuery(
  card: TrainingCard,
  query: CardQuery,
  normalizedSearch: string,
): boolean {
  if (normalizedSearch) {
    const haystack = normalizeSearchText(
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
  if (query.proposalTypeTermIds?.length) {
    const hasMatch =
      (card.proposalTypeTermId && query.proposalTypeTermIds.includes(card.proposalTypeTermId)) ||
      card.tagAssignments.some(
        (assignment) =>
          assignment.status !== "rejected" &&
          query.proposalTypeTermIds!.includes(assignment.termId),
      );
    if (!hasMatch) return false;
  }
  if (query.abcPhaseTermIds?.length) {
    const hasMatch =
      (card.abcPhaseTermId && query.abcPhaseTermIds.includes(card.abcPhaseTermId)) ||
      card.tagAssignments.some(
        (assignment) =>
          assignment.status !== "rejected" &&
          query.abcPhaseTermIds!.includes(assignment.termId),
      );
    if (!hasMatch) return false;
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

export function compareCardTitles(left: string | null, right: string | null): number {
  return (left ?? "Senza titolo").localeCompare(right ?? "Senza titolo", "it", {
    sensitivity: "base",
  });
}
