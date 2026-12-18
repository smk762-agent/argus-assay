// The demo recorder: error responses, a second authoring, and a superseded moderator note.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../..", import.meta.url));
const recorder = readFileSync(`${root}/scripts/record_demo.py`, "utf8");
const recordingDoc = readFileSync(`${root}/docs/demo-recording.md`, "utf8");

describe("record_demo.py", () => {
  // pack-argus-assay-7f242c0a22
  it("refuses an error response before writing it into the fixture", () => {
    expect(recorder).toMatch(/if response\.status_code != 200:\n\s+sys\.exit\(f"recording \{path\}: HTTP \{response\.status_code\}/);
  });

  // pack-argus-assay-078f1c83d4
  it("copies project frames again when the destination is already there", () => {
    expect(recorder).toMatch(/copytree\([\s\S]*?dirs_exist_ok=True\)/);
  });

  // pack-argus-assay-b1ba926e7b
  it("keeps a moderator note when the card's art changes", () => {
    expect(recorder).not.toMatch(/txt\.unlink/);
    expect(recorder).toMatch(/txt\.name \+ "\.bak"/);
    expect(recordingDoc).not.toMatch(/deletes that note/);
    expect(recordingDoc).toMatch(/\.txt\.bak/);
  });
});
