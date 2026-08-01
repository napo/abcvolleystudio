import type { Revision, TrainingCard, TrainingSession } from "../../domain/model";
import type {
  IndexedDbUserContentRepository as IndexedDbUserContentRepositoryContract,
  UserContentSnapshot,
} from "../../domain/repositories";
import { InMemoryUserContentRepository } from "../in-memory/InMemoryUserContentRepository";

const DATABASE_NAME = "abc-volley-studio";
const DATABASE_VERSION = 1;
const STORE_NAME = "user-content";
const SNAPSHOT_KEY = "snapshot";

/**
 * Durable browser/WebView adapter. The in-memory repository remains the single
 * implementation of overlay semantics; this adapter serializes every mutation
 * to IndexedDB and restores it before the application is rendered.
 */
export class IndexedDbUserContentRepository implements IndexedDbUserContentRepositoryContract {
  readonly adapterKind = "indexedDb" as const;

  private writeQueue: Promise<void> = Promise.resolve();

  private constructor(
    private readonly database: IDBDatabase,
    private readonly memory: InMemoryUserContentRepository,
  ) {}

  static async open(): Promise<IndexedDbUserContentRepository> {
    const database = await openDatabase();
    const memory = new InMemoryUserContentRepository();
    const snapshot = await readSnapshot(database);
    if (snapshot) await memory.importSnapshot(snapshot);
    return new IndexedDbUserContentRepository(database, memory);
  }

  private async read<T>(operation: () => Promise<T>): Promise<T> {
    await this.writeQueue;
    return operation();
  }

  private async mutate(operation: () => Promise<void>): Promise<void> {
    const queued = this.writeQueue.then(async () => {
      await operation();
      await writeSnapshot(this.database, await this.memory.exportSnapshot());
    });
    this.writeQueue = queued.catch(() => undefined);
    return queued;
  }

  listUserCards() { return this.read(() => this.memory.listUserCards()); }
  getUserCard(cardId: string) { return this.read(() => this.memory.getUserCard(cardId)); }
  saveUserCard(card: TrainingCard) { return this.mutate(() => this.memory.saveUserCard(card)); }
  deleteUserCard(cardId: string) { return this.mutate(() => this.memory.deleteUserCard(cardId)); }
  listRevisions(cardId: string) { return this.read(() => this.memory.listRevisions(cardId)); }
  getActiveRevision(cardId: string) { return this.read(() => this.memory.getActiveRevision(cardId)); }
  saveRevision(revision: Revision) { return this.mutate(() => this.memory.saveRevision(revision)); }
  setActiveRevision(cardId: string, revisionId: string | null) {
    return this.mutate(() => this.memory.setActiveRevision(cardId, revisionId));
  }
  deleteRevision(revisionId: string) { return this.mutate(() => this.memory.deleteRevision(revisionId)); }
  listSessions() { return this.read(() => this.memory.listSessions()); }
  getSession(sessionId: string) { return this.read(() => this.memory.getSession(sessionId)); }
  saveSession(session: TrainingSession) { return this.mutate(() => this.memory.saveSession(session)); }
  deleteSession(sessionId: string) { return this.mutate(() => this.memory.deleteSession(sessionId)); }
  exportSnapshot() { return this.read(() => this.memory.exportSnapshot()); }

  async importSnapshot(snapshot: UserContentSnapshot) {
    return this.mutate(() => this.memory.importSnapshot(snapshot));
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB unavailable"));
    request.onblocked = () => reject(new Error("IndexedDB upgrade blocked"));
  });
}

function readSnapshot(database: IDBDatabase): Promise<UserContentSnapshot | null> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(SNAPSHOT_KEY);
    request.onsuccess = () => resolve((request.result as UserContentSnapshot | undefined) ?? null);
    request.onerror = () => reject(request.error ?? new Error("Cannot read user archive"));
  });
}

function writeSnapshot(database: IDBDatabase, snapshot: UserContentSnapshot): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(snapshot, SNAPSHOT_KEY);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Cannot save user archive"));
    transaction.onabort = () => reject(transaction.error ?? new Error("User archive save aborted"));
  });
}
