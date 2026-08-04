# ABC Volley Studio

A standalone knowledge base and authoring application for volleyball training cards, based on the methodology and original materials developed by **Davide Mazzanti**.

## Goals

- Convert the existing Excel sheets into structured data
- Describe exercises using tags and metadata
- Browse, search and filter training cards
- Create and edit cards and training sessions
- Export cards and sessions to PDF
- Preserve authorship and source references

The first version will work independently from OpenVolleyScout and AI services. Future integrations may be developed through dedicated APIs or adapters.

## Content architecture

ABC Volley Studio keeps distributed reference content separate from content
created by the user:

- `BundledContentRepository` exposes the versioned, read-only catalog shipped
  with the application.
- `UserContentRepository` stores new cards and revisions locally.
- A unified content service overlays active user revisions on bundled cards
  without changing the distributed catalog.

The original Excel workbook is a private extraction source. It is not part of
the application repository, content package, web build or installer, and users
do not need it to browse the catalog. The normalized catalog and its web-ready
assets are released as a separate, versioned content artifact and injected into
application releases.

See the [layered content repositories ADR](docs/adr/0001-layered-content-repositories.md)
and the [content package specification](docs/content-package-spec.md) for the
repository contracts, merge rules and distribution format.

## Status

Full catalog vertical slice:

- React, TypeScript and Vite responsive application
- Tauri 2 desktop/mobile shell
- 261 cards from nine official and legacy catalog sheets and 24 manually curated methodology concepts
- in-memory bundled repository, persistent IndexedDB user repository and unified catalog
- review, training-session composition, searchable archive, usage/co-occurrence statistics, interactive theory-to-exercise map, backup, single-card PDF export and one-page-per-card session PDF export
- visual authoring with editable volleyball courts, players, equipment, paths, annotations, freehand drawing and imported images
- private-source Python pipeline with deterministic IDs and package validation
- Italian, English and Chinese interface, with an in-app About panel (Settings) showing the application version, authors and licence

See [CHANGELOG.md](CHANGELOG.md) for release notes.

The complete content artifact is generated in `.content-cache/` and is not
committed. User cards, revisions and archived sessions persist locally through
IndexedDB; the native SQLite adapter remains a later Tauri milestone.

## Development

Requirements: Node.js 22+, Rust stable, Python 3.11+, LibreOffice, `openpyxl`
and Pillow.

```bash
npm install
python -m pip install ./tools/content_pipeline
npm run content:build
npm run dev
```

The content command discovers the titled regions declared by
`tools/content_pipeline/config/catalog.json`. It includes the four official
catalogs plus the card layouts in `GAME LIKE`, `GAME LIKE 2`, `GIOCO`, `B&R`
and `differential learning`, for a total of 261 cards. It verifies both source
checksums before processing and never saves the original files. Program,
session and note sheets are not misclassified as training cards.

Useful checks:

```bash
npm run content:validate
npm test
npm run lint
npm run build
cargo check --manifest-path src-tauri/Cargo.toml
```

## Languages

The interface is available in Italian, English and Chinese. The selected
language is stored locally. Source-derived card text remains in its reviewed
source language; methodology concepts and all application controls have
curated English and Chinese translations. Raw imported values are never
translated or rewritten.

During normalization, public occurrences of the legacy team name `Trento` are
rewritten as `NOI`. Phrases in which it is the grammatical subject require an
explicit first-person-plural rule. The affected titles are distributed as
`NOI NON CADIAMO` and `NOI E LODE`, while their exact spelling remains only in
`originalImportedValues` for audit purposes.

## Windows installer

`.github/workflows/windows-build.yml` performs the native Windows build and
publishes both MSI and NSIS artifacts. Configure the repository secrets
`ABC_CONTENT_PACKAGE_URL` and `ABC_CONTENT_PACKAGE_SHA256`; the URL must point
to a ZIP whose root contains `0.2.0/manifest.json`. The workflow verifies
the archive before injecting it, so the original PDF and workbook are never
needed by the Windows runner or included in the installer.

## macOS installer

The `.dmg` published by `.github/workflows/release-binaries.yml` is only
ad-hoc signed (`APPLE_SIGNING_IDENTITY: -`), since the project has no paid
Apple Developer ID certificate. macOS marks any file downloaded from a
browser with a `com.apple.quarantine` attribute, and Gatekeeper refuses to
run an ad-hoc-signed app under quarantine, reporting it as **"is damaged and
can't be opened"** instead of the older, bypassable "unidentified developer"
warning.

After installing the app in `/Applications`, clear the quarantine attribute
once per downloaded version:

```bash
xattr -cr "/Applications/ABC Volley Studio.app"
```

Then open the app normally. This step is required again after every new
version download. The only way to remove it entirely is enrolling in the
paid Apple Developer Program and notarizing the build.

## Credits

- **Methodology and original content:** Davide Mazzanti
- **Project design and software development:** Maurizio Napolitano

## Licence

The software is released under the **GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later)**.

The licence applies only to the software source code. Original training cards, diagrams, images and methodological content remain the intellectual work of **Davide Mazzanti** and are not covered by the AGPL licence unless explicitly stated otherwise.
