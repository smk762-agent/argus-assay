/** A write must read `/health` again. A memo from an earlier read, or a failed refresh, must not authorise it. */
import { afterEach, describe, expect, it, vi } from "vitest";

import { CapabilityRefused, createDraft, resetHealthMemo } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
  resetHealthMemo();
});

describe("requireCapability", () => {
  it("re-reads /health on each write", async () => {
    const fetch = vi.fn(async (url: string) => {
      if (String(url).endsWith("/health")) {
        const create_drafts = fetch.mock.calls.filter((call) => String(call[0]).endsWith("/health")).length < 2;
        return new Response(JSON.stringify({ capabilities: { create_drafts } }), { status: 200 });
      }
      return new Response("{}", { status: 200 });
    });
    vi.stubGlobal("fetch", fetch);
    resetHealthMemo();
    const body = { name: "x", to: `0x${"0".repeat(40)}`, template: { id: "t", version: 1 } };
    await createDraft(body);
    await expect(createDraft(body)).rejects.toBeInstanceOf(CapabilityRefused);
    expect(fetch.mock.calls.filter((call) => String(call[0]).includes("/drafts"))).toHaveLength(1);
  });
});
