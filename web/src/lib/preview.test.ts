/** The frame preview drops a blob URL that is no longer the one on screen, and a cleared number is not saved as 0. */
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

describe("the frame preview", () => {
  it("revokes a preview that lost the race or outlived the page", () => {
    const view = readFileSync(new URL("../app/catalogue/[kind]/[...ref]/CatalogueView.tsx", import.meta.url), "utf8");
    expect(view).toMatch(/URL\.revokeObjectURL\(next\)/);
    expect(view).toMatch(/previewGen\.current \+= 1/);
  });
});

describe("a numeric project field", () => {
  it("does not turn an empty box into 0", () => {
    const editors = readFileSync(new URL("../components/ProjectEditors.tsx", import.meta.url), "utf8");
    expect(editors).not.toMatch(/onChange\(Number\(e\.target\.value\)\)/);
    expect(editors).toMatch(/Empty is not zero/);
  });
});
