import type { Revision, TrainingCard, TrainingSession } from "../../domain/model";
import type {
  UserContentRepository,
  UserContentSnapshot,
} from "../../domain/repositories";

export class InMemoryUserContentRepository implements UserContentRepository {
  readonly adapterKind = "memory" as const;
  private cards = new Map<string, TrainingCard>();
  private revisions = new Map<string, Revision>();
  private activeRevisionIds = new Map<string, string>();
  private sessions = new Map<string, TrainingSession>();

  async listUserCards() {
    return structuredClone([...this.cards.values()]);
  }

  async getUserCard(cardId: string) {
    const card = this.cards.get(cardId);
    return card ? structuredClone(card) : null;
  }

  async saveUserCard(card: TrainingCard) {
    this.cards.set(card.cardId, structuredClone(card));
  }

  async deleteUserCard(cardId: string) {
    this.cards.delete(cardId);
  }

  async listRevisions(cardId: string) {
    return structuredClone(
      [...this.revisions.values()]
        .filter((revision) => revision.cardId === cardId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  }

  async getActiveRevision(cardId: string) {
    const revisionId = this.activeRevisionIds.get(cardId);
    const revision = revisionId ? this.revisions.get(revisionId) : undefined;
    return revision ? structuredClone(revision) : null;
  }

  async saveRevision(revision: Revision) {
    this.revisions.set(revision.revisionId, structuredClone(revision));
    this.activeRevisionIds.set(revision.cardId, revision.revisionId);
  }

  async setActiveRevision(cardId: string, revisionId: string | null) {
    if (revisionId === null) {
      this.activeRevisionIds.delete(cardId);
      return;
    }
    const revision = this.revisions.get(revisionId);
    if (!revision || revision.cardId !== cardId) {
      throw new Error("Revision does not belong to the card");
    }
    this.activeRevisionIds.set(cardId, revisionId);
  }

  async deleteRevision(revisionId: string) {
    const revision = this.revisions.get(revisionId);
    if (!revision) return;
    this.revisions.delete(revisionId);
    if (this.activeRevisionIds.get(revision.cardId) === revisionId) {
      this.activeRevisionIds.delete(revision.cardId);
    }
  }

  async listSessions() {
    return structuredClone([...this.sessions.values()].map(normalizeSession));
  }

  async getSession(sessionId: string) {
    const session = this.sessions.get(sessionId);
    return session ? structuredClone(normalizeSession(session)) : null;
  }

  async saveSession(session: TrainingSession) {
    this.sessions.set(session.sessionId, structuredClone(normalizeSession(session)));
  }

  async deleteSession(sessionId: string) {
    this.sessions.delete(sessionId);
  }

  async exportSnapshot(): Promise<UserContentSnapshot> {
    return {
      schemaVersion: "1.0.0",
      exportedAt: new Date().toISOString(),
      cards: await this.listUserCards(),
      revisions: structuredClone([...this.revisions.values()]),
      sessions: await this.listSessions(),
      activeRevisionIds: Object.fromEntries(this.activeRevisionIds),
    };
  }

  async importSnapshot(snapshot: UserContentSnapshot) {
    if (snapshot.schemaVersion !== "1.0.0") {
      throw new Error("Versione backup non supportata");
    }
    this.cards = new Map(snapshot.cards.map((card) => [card.cardId, structuredClone(card)]));
    this.revisions = new Map(
      snapshot.revisions.map((revision) => [revision.revisionId, structuredClone(revision)]),
    );
    this.sessions = new Map(
      snapshot.sessions.map((session) => [session.sessionId, structuredClone(normalizeSession(session))]),
    );
    this.activeRevisionIds = new Map(Object.entries(snapshot.activeRevisionIds));
  }
}

function normalizeSession(session: TrainingSession): TrainingSession {
  return {
    ...session,
    scheduledAt: session.scheduledAt ?? session.date ?? null,
    teamName: session.teamName ?? null,
    coachName: session.coachName ?? null,
    competition: session.competition ?? null,
    participantCounts: session.participantCounts ?? { setter: 0, middleBlocker: 0, opposite: 0, outsideHitter: 0, libero: 0 },
    archivedAt: session.archivedAt ?? null,
  };
}
