import { describe, expect, it } from "vitest";
import type { TrainingSession } from "../domain/model";
import { buildExercisePairs, buildExerciseUsage, filterArchivedSessions } from "../features/session-archive/sessionAnalytics";

const sessions = [
  makeSession("session-1", "Team A", "Serie A", "Coach A", "2026-01-10T18:00:00Z", ["card-a", "card-b"]),
  makeSession("session-2", "Team A", "Serie A", "Coach A", "2026-02-10T18:00:00Z", ["card-a", "card-c"]),
  makeSession("session-3", "Team B", "Serie B", "Coach B", "2026-03-10T18:00:00Z", ["card-a", "card-b"]),
];

describe("session analytics", () => {
  it("filters the archive by team, competition, coach and date", () => {
    const result = filterArchivedSessions(sessions, {
      teamName: "Team A",
      competition: "Serie A",
      coachName: "Coach A",
      dateFrom: "2026-02-01",
      dateTo: "2026-02-28",
    });
    expect(result.map((session) => session.sessionId)).toEqual(["session-2"]);
  });

  it("calculates frequency, usage period and exercise co-occurrences", () => {
    const usage = buildExerciseUsage(sessions);
    expect(usage[0]).toMatchObject({ cardId: "card-a", count: 3, firstUsedAt: "2026-01-10T18:00:00Z", lastUsedAt: "2026-03-10T18:00:00Z" });
    expect(buildExercisePairs(sessions)).toContainEqual({ sourceCardId: "card-a", targetCardId: "card-b", count: 2 });
  });
});

function makeSession(sessionId: string, teamName: string, competition: string, coachName: string, scheduledAt: string, cardIds: string[]): TrainingSession {
  return {
    sessionId,
    title: sessionId,
    date: null,
    scheduledAt,
    teamName,
    coachName,
    competition,
    participantCounts: { setter: 2, middleBlocker: 4, opposite: 2, outsideHitter: 4, libero: 2 },
    notes: null,
    items: cardIds.map((cardId, position) => ({ itemId: `${sessionId}-${cardId}`, cardId, revisionId: null, position, durationMinutes: 10, note: null })),
    archivedAt: scheduledAt,
    createdAt: scheduledAt,
    updatedAt: scheduledAt,
  };
}
