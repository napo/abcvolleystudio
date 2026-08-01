import type {
  CardQuery,
  ContentManifest,
  Contributor,
  MediaAsset,
  MethodologyConcept,
  Revision,
  SourceDocument,
  Taxonomy,
  TrainingCard,
  TrainingCardSummary,
  TrainingSession,
} from "./model";

export interface BundledContentRepository {
  getManifest(): Promise<ContentManifest>;
  getSources(): Promise<SourceDocument[]>;
  getContributors(): Promise<Contributor[]>;
  getTaxonomy(): Promise<Taxonomy>;
  getMethodologyConcepts(): Promise<MethodologyConcept[]>;
  listCards(query?: CardQuery): Promise<TrainingCardSummary[]>;
  getCard(cardId: string): Promise<TrainingCard | null>;
  getAsset(assetId: string): Promise<MediaAsset | null>;
}

export interface UserContentRepository {
  readonly adapterKind: "memory" | "indexedDb" | "sqlite";
  listUserCards(): Promise<TrainingCard[]>;
  getUserCard(cardId: string): Promise<TrainingCard | null>;
  saveUserCard(card: TrainingCard): Promise<void>;
  deleteUserCard(cardId: string): Promise<void>;
  listRevisions(cardId: string): Promise<Revision[]>;
  getActiveRevision(cardId: string): Promise<Revision | null>;
  saveRevision(revision: Revision): Promise<void>;
  setActiveRevision(cardId: string, revisionId: string | null): Promise<void>;
  deleteRevision(revisionId: string): Promise<void>;
  listSessions(): Promise<TrainingSession[]>;
  getSession(sessionId: string): Promise<TrainingSession | null>;
  saveSession(session: TrainingSession): Promise<void>;
  deleteSession(sessionId: string): Promise<void>;
  exportSnapshot(): Promise<UserContentSnapshot>;
  importSnapshot(snapshot: UserContentSnapshot): Promise<void>;
}

export interface UserContentSnapshot {
  schemaVersion: "1.0.0";
  exportedAt: string;
  cards: TrainingCard[];
  revisions: Revision[];
  sessions: TrainingSession[];
  activeRevisionIds: Record<string, string>;
}

export interface IndexedDbUserContentRepository extends UserContentRepository {
  readonly adapterKind: "indexedDb";
}

export interface SqliteUserContentRepository extends UserContentRepository {
  readonly adapterKind: "sqlite";
}
