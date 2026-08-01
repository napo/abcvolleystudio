import type { TrainingSession } from "../../domain/model";

export interface SessionFilterState {
  teamName: string;
  competition: string;
  coachName: string;
  dateFrom: string;
  dateTo: string;
}

export interface ExerciseUsage {
  cardId: string;
  count: number;
  firstUsedAt: string;
  lastUsedAt: string;
}

export interface ExercisePair {
  sourceCardId: string;
  targetCardId: string;
  count: number;
}

export const emptySessionFilters: SessionFilterState = {
  teamName: "",
  competition: "",
  coachName: "",
  dateFrom: "",
  dateTo: "",
};

export function filterArchivedSessions(sessions: TrainingSession[], filters: SessionFilterState) {
  return sessions
    .filter((session) => session.archivedAt)
    .filter((session) => !filters.teamName || session.teamName === filters.teamName)
    .filter((session) => !filters.competition || session.competition === filters.competition)
    .filter((session) => !filters.coachName || session.coachName === filters.coachName)
    .filter((session) => {
      if (!session.scheduledAt) return !filters.dateFrom && !filters.dateTo;
      const day = localDateKey(session.scheduledAt);
      return (!filters.dateFrom || day >= filters.dateFrom) && (!filters.dateTo || day <= filters.dateTo);
    })
    .sort((left, right) => (right.scheduledAt ?? "").localeCompare(left.scheduledAt ?? ""));
}

function localDateKey(value: string) {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function buildExerciseUsage(sessions: TrainingSession[]): ExerciseUsage[] {
  const usage = new Map<string, ExerciseUsage>();
  sessions.forEach((session) => {
    const usedAt = session.scheduledAt ?? session.archivedAt ?? session.updatedAt;
    session.items.forEach((item) => {
      const current = usage.get(item.cardId);
      if (!current) {
        usage.set(item.cardId, { cardId: item.cardId, count: 1, firstUsedAt: usedAt, lastUsedAt: usedAt });
        return;
      }
      current.count += 1;
      if (usedAt < current.firstUsedAt) current.firstUsedAt = usedAt;
      if (usedAt > current.lastUsedAt) current.lastUsedAt = usedAt;
    });
  });
  return [...usage.values()].sort((left, right) => right.count - left.count || left.cardId.localeCompare(right.cardId));
}

export function buildExercisePairs(sessions: TrainingSession[]): ExercisePair[] {
  const pairs = new Map<string, ExercisePair>();
  sessions.forEach((session) => {
    const cardIds = [...new Set(session.items.map((item) => item.cardId))].sort();
    for (let sourceIndex = 0; sourceIndex < cardIds.length; sourceIndex += 1) {
      for (let targetIndex = sourceIndex + 1; targetIndex < cardIds.length; targetIndex += 1) {
        const sourceCardId = cardIds[sourceIndex];
        const targetCardId = cardIds[targetIndex];
        if (!sourceCardId || !targetCardId) continue;
        const key = `${sourceCardId}|${targetCardId}`;
        const current = pairs.get(key);
        if (current) current.count += 1;
        else pairs.set(key, { sourceCardId, targetCardId, count: 1 });
      }
    }
  });
  return [...pairs.values()].sort((left, right) => right.count - left.count);
}
