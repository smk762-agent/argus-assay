/**
 * scripts/record_demo.py and the recording doc, read as source.
 * The demo recorder: error responses, a second authoring, and a superseded moderator note.
 */
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const py = readFileSync(new URL("../../../scripts/record_demo.py", import.meta.url), "utf8");
const doc = readFileSync(new URL("../../../docs/demo-recording.md", import.meta.url), "utf8");

describe("record_demo.py", () => {
  // pack-argus-assay-7f242c0a22
  it("refuses an error response before writing it into the fixture", () => {
    expect(py).toMatch(/if response\.status_code != 200:\n\s+sys\.exit\(f"recording \{path\}: HTTP \{response\.status_code\}/);
  });

  // pack-argus-assay-078f1c83d4
  it("copies project frames again when the destination is already there", () => {
    expect(py).toMatch(/copytree\([\s\S]*?dirs_exist_ok=True\)/);
  });

  // pack-argus-assay-b1ba926e7b
  it("keeps a moderator note when the card's art changes", () => {
    expect(py).not.toMatch(/txt\.unlink/);
    expect(py).toMatch(/txt\.name \+ "\.bak"/);
    expect(doc).not.toMatch(/deletes that note/);
    expect(doc).toMatch(/\.txt\.bak/);
  });

  it("stops when the portrait library has no entries", () => {
    expect(py).toMatch(/has no entries, so there is no default model/);
  });

  it("approves the version that was saved and stops when that approval is refused", () => {
    expect(py).toMatch(/saved_version/);
    expect(py).not.toMatch(/\{item\}\/1\/review/);
    expect(py).toMatch(/if r\.status_code >= 300:\n\s+sys\.exit\(f"approve/);
  });

  it("leaves the sample poll when the response is not 200", () => {
    expect(py).toMatch(/if response\.status_code != 200:\n\s+sys\.exit\(f"recording \/samples\/\{job_id\}/);
  });

  it("puts the teaser seed back after the teasers are made", () => {
    expect(py).toMatch(/finally:\n\s+teasers_mod\.teaser_seed = derived/);
  });
});

describe("the recording doc", () => {
  it("says the published Anvil key must hold no role on the demo contract", () => {
    expect(doc).toMatch(/must hold no role on the contract/);
  });

  it("counts the current recording's 22 renders, and keeps the older text-check total apart from phase 1", () => {
    expect(doc).toMatch(/22 at 1152×896/);
    expect(doc).not.toMatch(/Renders \(6, plus retries\)/);
    expect(doc).not.toMatch(/9 project texts, as in phase 1/);
    expect(doc).toMatch(/22 bios: 33 checks/);
  });
});
