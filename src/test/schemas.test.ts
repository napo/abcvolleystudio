import { describe, expect, it } from "vitest";
import { safePathSchema } from "../domain/schemas";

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
