import { describe, expect, it } from "vitest";
import { safePathSchema, trainingCardSchema } from "../domain/schemas";

describe("content package paths", () => {
  it.each(["/absolute.json", "../private.xls", "file://source.pdf", "C:\\source.xlsx"])(
    "rejects unsafe path %s",
    (path) => {
      expect(safePathSchema.safeParse(path).success).toBe(false);
    },
  );

  it("accepts a package-relative asset path", () => {
    expect(safePathSchema.safeParse("assets/full/hash.png").success).toBe(true);
  });
});

describe("authored cards", () => {
  it("accepts a user source and an editable vector diagram", () => {
    const result = trainingCardSchema.safeParse({
      cardId: "62e9e00f-4da8-43ca-a246-e36c081487cf",
      title: "Nuova scheda",
      description: null,
      proposalTypeTermId: null,
      abcPhaseTermId: null,
      objectives: null,
      organisation: null,
      execution: "Esecuzione",
      rules: null,
      constraints: null,
      timing: null,
      rotations: null,
      participants: null,
      roles: null,
      tagAssignments: [],
      mediaAssetIds: [],
      attributions: [{ contributorId: "local-user", role: "author" }],
      sourceDocumentId: "user-authoring",
      sourceLocator: { kind: "user", sourceDocumentId: "user-authoring", createdAt: "2026-08-01T00:00:00Z" },
      originalImportedValues: [],
      fieldReview: {},
      reviewStatus: "approved",
      currentRevisionId: null,
      authoredDiagram: {
        schemaVersion: "1.0.0",
        width: 1000,
        height: 620,
        backgroundColor: "#ffffff",
        widgets: [{
          widgetId: "court-1",
          kind: "fullCourt",
          x: 10,
          y: 10,
          width: 700,
          height: 400,
          rotation: 0,
          label: "",
          color: "#173b3a",
          fillColor: "#e4e5e1",
          points: null,
          imageDataUrl: null,
        }],
      },
    });
    expect(result.success).toBe(true);
  });
});
