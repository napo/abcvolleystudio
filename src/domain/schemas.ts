import { z } from "zod";

const checksumSchema = z.string().regex(/^sha256:[a-f0-9]{64}$/);
const safePathSchema = z
  .string()
  .min(1)
  .refine(
    (value) =>
      !value.startsWith("/") &&
      !value.includes("..") &&
      !value.includes("\\") &&
      !/^[a-z]+:/i.test(value),
    "Path must be package-relative",
  );

export const workbookSourceLocatorSchema = z.object({
  kind: z.literal("workbook"),
  sourceDocumentId: z.string().min(1),
  sheetName: z.string().min(1),
  cellRange: z.string().regex(/^[A-Z]+\d+:[A-Z]+\d+$/),
});

export const pdfSourceLocatorSchema = z.object({
  kind: z.literal("pdf"),
  sourceDocumentId: z.string().min(1),
  pageStart: z.number().int().positive(),
  pageEnd: z.number().int().positive(),
  section: z.string().min(1),
});

export const userSourceLocatorSchema = z.object({
  kind: z.literal("user"),
  sourceDocumentId: z.string().min(1),
  createdAt: z.string().min(1),
});

const authoredDiagramSchema = z.object({
  schemaVersion: z.literal("1.0.0"),
  width: z.number().positive(),
  height: z.number().positive(),
  backgroundColor: z.string(),
  widgets: z.array(z.object({
    widgetId: z.string(),
    kind: z.enum(["fullCourt", "halfCourt", "doubleCourt", "net", "player", "coach", "ball", "cone", "ballCart", "targetZone", "line", "arrow", "dashedArrow", "curvedArrow", "text", "callout", "rotationTable", "rectangle", "ellipse", "bracket", "freehand", "image"]),
    x: z.number(),
    y: z.number(),
    width: z.number().positive(),
    height: z.number().positive(),
    rotation: z.number(),
    label: z.string(),
    color: z.string(),
    fillColor: z.string(),
    points: z.array(z.object({ x: z.number(), y: z.number() })).nullable(),
    imageDataUrl: z.string().nullable(),
  })),
});

const tagAssignmentSchema = z.object({
  assignmentId: z.string(),
  termId: z.string(),
  status: z.enum(["proposed", "confirmed", "rejected"]),
  origin: z.enum(["importRule", "manual", "methodologyMapping"]),
  rationale: z.string().nullable(),
  reviewedBy: z.string().nullable(),
  reviewedAt: z.string().nullable(),
});

const originalValueSchema = z.object({
  cell: z.string(),
  rawType: z.enum(["string", "number", "boolean", "formula", "blank", "date", "datetime", "time"]),
  rawValue: z.union([z.string(), z.number(), z.boolean()]).nullable(),
  normalizedPath: z.string().nullable(),
  transformation: z.string().nullable(),
});

const fieldReviewSchema = z.record(
  z.string(),
  z.object({
    state: z.enum(["known", "unknown", "notApplicable"]),
    note: z.string().nullable(),
  }),
);

export const trainingCardSchema = z.object({
  cardId: z.string().uuid(),
  title: z.string().nullable(),
  description: z.string().nullable(),
  proposalTypeTermId: z.string().nullable(),
  abcPhaseTermId: z.string().nullable(),
  objectives: z.array(z.string()).nullable(),
  organisation: z.string().nullable(),
  execution: z.string().nullable(),
  rules: z.array(z.string()).nullable(),
  constraints: z.array(z.string()).nullable(),
  timing: z
    .object({
      durationMinutes: z.number().nullable(),
      workPattern: z.string().nullable(),
      legacyValue: z.string().nullable(),
    })
    .nullable(),
  rotations: z.array(z.object({ label: z.string(), sequence: z.number().nullable() })).nullable(),
  participants: z
    .array(z.object({ count: z.number().nullable(), group: z.string().nullable() }))
    .nullable(),
  roles: z
    .array(z.object({ roleId: z.string().nullable(), label: z.string(), count: z.number().nullable() }))
    .nullable(),
  tagAssignments: z.array(tagAssignmentSchema),
  mediaAssetIds: z.array(z.string()),
  attributions: z.array(
    z.object({
      contributorId: z.string(),
      role: z.enum(["author", "editor", "illustrator", "reviewer", "quotedAuthor"]),
      sourceLocator: z.union([workbookSourceLocatorSchema, pdfSourceLocatorSchema, userSourceLocatorSchema]).optional(),
    }),
  ),
  sourceDocumentId: z.string(),
  sourceLocator: z.union([workbookSourceLocatorSchema, userSourceLocatorSchema]),
  originalImportedValues: z.array(originalValueSchema),
  fieldReview: fieldReviewSchema,
  reviewStatus: z.enum(["pending", "inReview", "approved", "needsReview", "rejected"]),
  currentRevisionId: z.string().nullable(),
  authoredDiagram: authoredDiagramSchema.nullable().optional(),
});

const assetVariantSchema = z.object({
  path: safePathSchema,
  checksum: checksumSchema,
  mediaType: z.enum(["image/png", "image/webp"]),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export const contentPackageSchema = z.object({
  manifest: z.object({
    contentVersion: z.string().regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/),
    schemaVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
    generatedAt: z.string(),
    components: z.record(
      z.string(),
      z.object({ path: safePathSchema, checksum: checksumSchema }),
    ),
  }),
  sources: z.array(
    z.object({
      sourceDocumentId: z.string(),
      title: z.string(),
      sourceType: z.enum(["workbook", "pdf"]),
      checksum: checksumSchema,
      contributorIds: z.array(z.string()),
      distributed: z.literal(false),
    }),
  ),
  contributors: z.array(z.object({ contributorId: z.string(), displayName: z.string() })),
  taxonomy: z.object({
    schemaVersion: z.string(),
    terms: z.array(
      z.object({
        termId: z.string(),
        taxonomyId: z.string(),
        label: z.object({ it: z.string() }).catchall(z.string()),
        parentTermId: z.string().nullable(),
        aliases: z.array(z.string()),
        sourceLocator: pdfSourceLocatorSchema.nullable(),
      }),
    ),
  }),
  concepts: z.array(
    z.object({
      conceptId: z.string(),
      conceptType: z.enum([
        "abcPhase",
        "techniqueMoment",
        "proposalType",
        "trainingMethod",
        "coachingProcess",
      ]),
      name: z.string(),
      definition: z.string(),
      sourceLocator: pdfSourceLocatorSchema,
      relations: z.array(
        z.object({
          relationType: z.enum([
            "supports",
            "appliesTo",
            "hasMoment",
            "hasIntention",
            "hasRepresentativeness",
          ]),
          targetConceptId: z.string(),
        }),
      ),
    }),
  ),
  cards: z.array(trainingCardSchema),
  assets: z.array(
    z.object({
      assetId: z.string(),
      kind: z.enum(["diagram", "sourcePreview", "illustration"]),
      thumbnail: assetVariantSchema.nullable(),
      full: assetVariantSchema.nullable(),
      sourceLocator: workbookSourceLocatorSchema,
      originalAssetReferences: z.array(z.string()),
    }),
  ),
});

export { checksumSchema, safePathSchema };
