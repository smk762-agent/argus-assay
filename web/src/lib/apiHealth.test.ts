// pack-argus-assay-4cae5e306c: a write re-reads /health, so a capability that turned off is refused.
import { afterEach, describe, expect, it, vi } from "vitest";

import { CapabilityRefused, createDraft, getHealth } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("requireCapability", () => {
  it("re-reads /health on each write", async () => {
    let allow = true;
    const seen: string[] = [];
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      seen.push(`${init?.method ?? "GET"} ${url}`);
      if (String(url).endsWith("/health")) return Response.json({ capabilities: { create_drafts: allow } });
      return Response.json({ id: "draft-1" });
    });
    await getHealth();
    allow = false;
    await expect(createDraft({ template: { id: "t", version: 1 }, asset: "a", name: "n", to: `0x${"0".repeat(40)}` })).rejects.toBeInstanceOf(CapabilityRefused);
    expect(seen.filter((line) => line.startsWith("POST"))).toEqual([]);
    expect(seen.filter((line) => line.includes("/health"))).toHaveLength(2);
  });
});
