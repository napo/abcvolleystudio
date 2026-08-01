export type EntityId = string;
export type FieldState = "known" | "unknown" | "notApplicable";
export type ReviewStatus = "pending" | "inReview" | "approved" | "needsReview" | "rejected";
export type TagAssignmentStatus = "proposed" | "confirmed" | "rejected";
export type ContentOrigin = "bundled" | "user" | "userRevision";

export interface LocalizedLabel {
  it: string;
  [locale: string]: string;
}

export interface WorkbookSourceLocator {
  kind: "workbook";
  sourceDocumentId: EntityId;
  sheetName: string;
  cellRange: string;
}

export interface PdfSourceLocator {
  kind: "pdf";
  sourceDocumentId: EntityId;
  pageStart: number;
  pageEnd: number;
  section: string;
}

export interface UserSourceLocator {
  kind: "user";
  sourceDocumentId: EntityId;
  createdAt: string;
}

export type SourceLocator = WorkbookSourceLocator | PdfSourceLocator | UserSourceLocator;

export type AuthoringWidgetKind =
  | "fullCourt"
  | "halfCourt"
  | "doubleCourt"
  | "net"
  | "player"
  | "coach"
  | "ball"
  | "cone"
  | "ballCart"
  | "targetZone"
  | "line"
  | "arrow"
  | "dashedArrow"
  | "curvedArrow"
  | "text"
  | "callout"
  | "rotationTable"
  | "rectangle"
  | "ellipse"
  | "bracket"
  | "freehand"
  | "image";

export interface DiagramPoint {
  x: number;
  y: number;
}

export interface AuthoringWidget {
  widgetId: EntityId;
  kind: AuthoringWidgetKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  label: string;
  color: string;
  fillColor: string;
  points: DiagramPoint[] | null;
  imageDataUrl: string | null;
}

export interface AuthoredDiagram {
  schemaVersion: "1.0.0";
  width: number;
  height: number;
  backgroundColor: string;
  widgets: AuthoringWidget[];
}

export interface SourceDocument {
  sourceDocumentId: EntityId;
  title: string;
  sourceType: "workbook" | "pdf";
  checksum: string;
  contributorIds: EntityId[];
  distributed: false;
}

export interface Contributor {
  contributorId: EntityId;
  displayName: string;
}

export interface Attribution {
  contributorId: EntityId;
  role: "author" | "editor" | "illustrator" | "reviewer" | "quotedAuthor";
  sourceLocator?: SourceLocator;
}

export interface TaxonomyTerm {
  termId: EntityId;
  taxonomyId: EntityId;
  label: LocalizedLabel;
  parentTermId: EntityId | null;
  aliases: string[];
  sourceLocator: PdfSourceLocator | null;
}

export interface TagAssignment {
  assignmentId: EntityId;
  termId: EntityId;
  status: TagAssignmentStatus;
  origin: "importRule" | "manual" | "methodologyMapping";
  rationale: string | null;
  reviewedBy: EntityId | null;
  reviewedAt: string | null;
}

export interface MethodologyRelation {
  relationType: "supports" | "appliesTo" | "hasMoment" | "hasIntention" | "hasRepresentativeness";
  targetConceptId: EntityId;
}

export interface MethodologyConcept {
  conceptId: EntityId;
  conceptType: "abcPhase" | "techniqueMoment" | "proposalType" | "trainingMethod" | "coachingProcess";
  name: string;
  definition: string;
  sourceLocator: PdfSourceLocator;
  relations: MethodologyRelation[];
}

export interface AssetVariant {
  path: string;
  checksum: string;
  mediaType: "image/png" | "image/webp";
  width: number;
  height: number;
}

export interface MediaAsset {
  assetId: EntityId;
  kind: "diagram" | "sourcePreview" | "illustration";
  thumbnail: AssetVariant | null;
  full: AssetVariant | null;
  sourceLocator: WorkbookSourceLocator;
  originalAssetReferences: string[];
}

export interface OriginalImportedValue {
  cell: string;
  rawType: "string" | "number" | "boolean" | "formula" | "blank" | "date" | "datetime" | "time";
  rawValue: string | number | boolean | null;
  normalizedPath: string | null;
  transformation: string | null;
}

export type FieldReviewMap = Record<
  string,
  {
    state: FieldState;
    note: string | null;
  }
>;

export interface CardTiming {
  durationMinutes: number | null;
  workPattern: string | null;
  legacyValue: string | null;
}

export interface Rotation {
  label: string;
  sequence: number | null;
}

export interface ParticipantRequirement {
  count: number | null;
  group: string | null;
}

export interface CardRole {
  roleId: string | null;
  label: string;
  count: number | null;
}

export interface TrainingCard {
  cardId: EntityId;
  title: string | null;
  description: string | null;
  proposalTypeTermId: EntityId | null;
  abcPhaseTermId: EntityId | null;
  objectives: string[] | null;
  organisation: string | null;
  execution: string | null;
  rules: string[] | null;
  constraints: string[] | null;
  timing: CardTiming | null;
  rotations: Rotation[] | null;
  participants: ParticipantRequirement[] | null;
  roles: CardRole[] | null;
  tagAssignments: TagAssignment[];
  mediaAssetIds: EntityId[];
  attributions: Attribution[];
  sourceDocumentId: EntityId;
  sourceLocator: WorkbookSourceLocator | UserSourceLocator;
  originalImportedValues: OriginalImportedValue[];
  fieldReview: FieldReviewMap;
  reviewStatus: ReviewStatus;
  currentRevisionId: EntityId | null;
  authoredDiagram?: AuthoredDiagram | null;
}

export interface TrainingCardSummary {
  cardId: EntityId;
  title: string | null;
  description: string | null;
  proposalTypeTermId: EntityId | null;
  abcPhaseTermId: EntityId | null;
  tagAssignments: TagAssignment[];
  thumbnailAssetId: EntityId | null;
  reviewStatus: ReviewStatus;
  authoredDiagram?: AuthoredDiagram | null;
}

export interface Revision {
  revisionId: EntityId;
  cardId: EntityId;
  parentRevisionId: EntityId | null;
  baseContentVersion: string | null;
  baseCardChecksum: string | null;
  authorContributorId: EntityId;
  createdAt: string;
  reviewStatus: ReviewStatus;
  snapshot: TrainingCard;
}

export interface TrainingSessionItem {
  itemId: EntityId;
  cardId: EntityId;
  revisionId: EntityId | null;
  position: number;
  durationMinutes: number | null;
  note: string | null;
}

export type VolleyballRole = "setter" | "middleBlocker" | "opposite" | "outsideHitter" | "libero";
export type SessionParticipantCounts = Record<VolleyballRole, number>;

export interface TrainingSession {
  sessionId: EntityId;
  title: string;
  date: string | null;
  scheduledAt: string | null;
  teamName: string | null;
  coachName: string | null;
  competition: string | null;
  participantCounts: SessionParticipantCounts;
  notes: string | null;
  items: TrainingSessionItem[];
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContentManifest {
  contentVersion: string;
  schemaVersion: string;
  generatedAt: string;
  components: Record<string, { path: string; checksum: string }>;
}

export interface Taxonomy {
  schemaVersion: string;
  terms: TaxonomyTerm[];
}

export interface ResolvedCard {
  card: TrainingCard;
  origin: ContentOrigin;
  baseCard: TrainingCard | null;
  activeRevision: Revision | null;
}

export interface CardQuery {
  search?: string;
  proposalTypeTermIds?: EntityId[];
  abcPhaseTermIds?: EntityId[];
  tagTermIds?: EntityId[];
  reviewStatuses?: ReviewStatus[];
  sort?: "titleAsc" | "titleDesc" | "source";
}

export interface ContentPackage {
  manifest: ContentManifest;
  sources: SourceDocument[];
  contributors: Contributor[];
  taxonomy: Taxonomy;
  concepts: MethodologyConcept[];
  cards: TrainingCard[];
  assets: MediaAsset[];
}
