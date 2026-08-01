# ADR 0001: Layered content repositories

- Status: Accepted
- Date: 2026-07-23

## Context

ABC Volley Studio must ship with a usable catalog of Davide Mazzanti's training
cards. Users must not need the private Excel workbook to browse that catalog.
The workbook is an extraction source only and must never be included in the
source repository, application, installer, web deployment or distributed
content package.

The shipped catalog must remain immutable while users can create cards and
revise bundled cards locally. The application must present both layers as one
catalog and remain open to future persistence adapters without depending on
OpenVolleyScout or LLM services.

## Decision

The application will separate content into two repositories and expose their
resolved result through a unified service.

### `BundledContentRepository`

This repository is read-only. It reads a content package from a configurable
base URL or packaged filesystem location and provides:

- the package manifest;
- the card index and individual card details;
- taxonomy and tags;
- thumbnail and full-size asset references;
- provenance and component checksums.

Its interface has no create, update or delete operations. Implementations must
not write into the content package. The first web adapter will load same-origin
static resources; an installer adapter may read the identical directory layout
from packaged resources.

Conceptual contract:

```ts
interface BundledContentRepository {
  getManifest(): Promise<ContentManifest>;
  getTaxonomy(): Promise<Taxonomy>;
  listCards(): Promise<BundledCardSummary[]>;
  getCard(cardId: string): Promise<BundledCard | null>;
  getAssetReference(assetId: string, variant: "thumbnail" | "full"): Promise<AssetReference | null>;
}
```

### `UserContentRepository`

This repository owns all local mutations:

- cards created by the user;
- revisions of bundled cards;
- revision history and active-revision selection;
- local deletion of user-created cards and revisions.

The application uses IndexedDB as its persistent web/WebView adapter and keeps
the in-memory implementation for unit tests. SQLite remains the next native
Tauri adapter. Storage-specific identifiers and APIs must not leak into domain
or application services.

Every revision of a bundled card records:

- `baseCardId`;
- `baseContentVersion`;
- `baseCardChecksum`;
- its own stable `revisionId`, timestamps and review status.

Conceptual contract:

```ts
interface UserContentRepository {
  listUserCards(): Promise<UserCard[]>;
  getUserCard(cardId: string): Promise<UserCard | null>;
  saveUserCard(card: UserCard): Promise<void>;
  deleteUserCard(cardId: string): Promise<void>;
  listRevisions(baseCardId: string): Promise<UserRevision[]>;
  saveRevision(revision: UserRevision): Promise<void>;
  setActiveRevision(baseCardId: string, revisionId: string | null): Promise<void>;
  deleteRevision(revisionId: string): Promise<void>;
}
```

The implemented contract also owns sessions, user assets and portable backup
snapshots. `IndexedDbUserContentRepository` persists the complete user snapshot
after each serialized mutation. `SqliteUserContentRepository` remains a future
adapter and must preserve the same domain-level behavior.

### Unified content service

`UnifiedContentService` is the only catalog source used by browsing, filtering,
detail and PDF use cases. It resolves the two repositories with these rules:

1. A bundled card with an active user revision appears once, using the revision
   as its visible content.
2. The original bundled card remains accessible from the card's history and
   provenance view.
3. A bundled card without an active revision is shown unchanged.
4. User-created cards are added to the unified catalog and use their own stable
   IDs.
5. Deleting the active revision reveals the bundled card again. It never
   deletes or changes the bundled record.
6. Deleting a user-created card removes only that local record.

The service exposes the origin (`bundled`, `user` or `userRevision`) and review
status with every resolved card so the UI can explain what the user is seeing.
Search and filters operate on the resolved visible content.

Conceptual contract:

```ts
interface UnifiedContentService {
  listCards(query?: CardQuery): Promise<ResolvedCardSummary[]>;
  getCard(cardId: string): Promise<ResolvedCard | null>;
  getCardHistory(cardId: string): Promise<CardHistory>;
}
```

## Package updates and compatibility

`contentVersion` and `schemaVersion` use Semantic Versioning and have separate
meanings:

- `contentVersion` changes when catalog records, taxonomy or assets change;
- `schemaVersion` changes when the package contract changes.

At startup, the bundled adapter validates the manifest before exposing any
catalog data. An unsupported `schemaVersion`, invalid manifest or failed
required-component checksum prevents the bundled catalog from opening and
produces a recoverable Italian-language error. User content is left intact and
remains available for recovery or export.

After a content update, each user revision is compared with the current bundled
card:

- if `baseCardChecksum` still matches, the revision remains active;
- if the card still exists but its checksum changed, the revision remains
  visible and active but is marked `needsReview`;
- if the base card no longer exists, the revision remains accessible as local
  content, is marked `needsReview`, and retains its recorded provenance.

Reviewing a revision creates or updates local revision metadata; it never
changes the bundled package.

## Asset loading and failure behavior

Card lists reference thumbnails only. Web clients use native lazy loading and
fetch full-size assets only for card details, editing previews or PDF
generation. Asset paths are resolved relative to the versioned content-package
base path.

A missing or unreadable optional asset produces a placeholder and a
diagnostic state on the card; the textual card remains usable. A missing
required JSON component or checksum mismatch prevents the bundled catalog from
opening.

## Private extraction boundary

A future private pipeline may read the original workbook, normalize records,
convert supported images, generate thumbnails and produce the content package.
Only the resulting package crosses the distribution boundary.

The pipeline must not copy into the package:

- the workbook or any Office file;
- raw workbook XML;
- local filesystem or cloud-drive paths;
- unconverted private source assets.

It must retain provenance through source identifiers, the source checksum,
sheet name, cell range and original asset references. The extraction pipeline
and its private input are not part of this milestone.

The content package is a separately versioned release artifact. Release
automation injects a selected package version into the same-origin web build
and installer resources. It is not committed to this AGPL software repository.

Native Windows release automation runs on Windows and receives the same package
as a separately hosted, checksum-verified artifact. MSI and NSIS installers are
therefore never built from private source documents or an unverified fixture.

The catalog pipeline discovers all titled regions from the four official
catalog sheets and five legacy card sheets (261 cards in content version
`0.2.0`). It uses a
temporary LibreOffice profile to render visual comparisons and writes only to
temporary directories and `.content-cache/`. Methodology concepts are curated
manually from PDF page locators; the PDF never generates training cards.

## Consequences

- Bundled content cannot be corrupted by application editing.
- User changes survive catalog upgrades and can be reviewed when their base
  changes.
- Web and installer builds consume the same package layout.
- A future HTTP, filesystem or remote repository adapter can replace an initial
  adapter without changing domain use cases.
- Distribution authorization for the derived catalog remains separate from the
  AGPL license covering the software.
