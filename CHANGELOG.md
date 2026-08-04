# Changelog

All notable changes to ABC Volley Studio are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/).

## [0.6.0] - 2026-08-04

### Added

- Chinese (`zh`) interface language, alongside Italian and English: full UI
  translation, methodology concept names/definitions, and taxonomy labels for
  ABC phases, proposal types and training methods.
- Full-text search and type filter in the training session composer's card
  picker, matching the catalog's filtering capabilities.
- An About panel in Settings showing the application version, methodology
  and software authors, and licence.

### Changed

- Catalog filters simplified: the separate "type" and "book reference"
  filters have been merged into a single "Type" filter, removing the
  overlapping, confusing pair of dropdowns.
- The "pending" review status ("Da revisionare") has been removed from the
  data model; all catalog cards are now marked `approved`.

### Fixed

- The catalog's type filter returned no results for any selection: it only
  matched the (always empty) top-level `proposalTypeTermId` field instead of
  falling back to `tagAssignments`, unlike the book-reference filter. The
  same latent bug in the ABC-phase filter was fixed for consistency.
- Cards created by the user bypassed all catalog filters (search, type,
  review status) because they were merged into results without going
  through the shared matching logic.
- Removed hard-coded book page references ("p. X") from the UI; they were
  generated at render time from methodology source locators and were not
  requested content.
- End-to-end tests navigated directly to app routes (e.g. `/review`,
  `/sessions`) which never resolved under the app's hash router; navigation
  now uses hash-based URLs (`/#/review`, etc.).

## [0.5.2] - Diagram templates and background-photo import

- Added preset diagram templates and the ability to import a photo as an
  authoring background.

## [0.5.1] - macOS Gatekeeper workaround

- Documented the macOS Gatekeeper quarantine workaround for the ad-hoc
  signed `.dmg` release, and used the pre-built content package release
  asset in the release workflow.

## [0.5.0] - Public release workflow

- Added the cross-platform GitHub release workflow, Git LFS checkout in CI,
  explicit Tauri bundle icons, and fixed the Windows release package path
  expansion.

---

Versions prior to 0.5.0 predate this changelog.
