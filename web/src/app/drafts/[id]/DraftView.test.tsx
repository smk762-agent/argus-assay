// @vitest-environment jsdom
// pack-argus-assay-810c270f2d: Prev and Next change the id under a mounted page; what one draft's page held (a review's
// result, the unframed view, the editor) must not carry over to the next draft.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const FIXTURE = join(__dirname, "..", "..", "..", "..", "..", "fixture");
const read = (rel: string) => JSON.parse(readFileSync(join(FIXTURE, rel), "utf8"));
// Lantern Keeper, then Owl Scholar, by name: a re-record gives every draft a new id.
const idOf = (name: string): string => {
  const d = (read("drafts.json") as { items: { id: string; name: string }[] }).items.find((i) => i.name === name);
  if (!d) throw new Error(`no draft named ${name} in the fixture`);
  return d.id;
};
const A = idOf("Lantern Keeper");
const B = idOf("Owl Scholar");
const nav = vi.hoisted(() => ({ id: "" }));

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: nav.id }),
  useSearchParams: () => new URLSearchParams(""),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => `/drafts/${nav.id}`,
}));
const mint = vi.hoisted(() => ({ health: { capabilities: {} as Record<string, boolean> }, hasToken: false }));
vi.mock("@/components/MintProvider", () => ({ useMint: () => mint }));
vi.mock("@/lib/api", async (original) => ({
  ...(await original<typeof import("@/lib/api")>()),
  getDraft: async (id: string) => read(`drafts/${id}.json`),
  getDrafts: async () => read("drafts.json"),
  getFrames: async () => read("frames.json"),
  draftImage: (id: string, which: string) => `/img/${id}/${which}`,
  frameLayout: async () => ({ width: 1, height: 1, slots: {} }),
  frameFont: () => "font.ttf",
  frameOverlay: () => "overlay.png",
  // argus-mint's answer to a publish: the same draft, published. The record is a published fixture draft's.
  publishDraft: async (id: string) => ({ ...read(`drafts/${id}.json`), status: "published", published: read(`drafts/${idOf("Brass Butler")}.json`).published }),
}));

const settle = async () => {
  for (let i = 0; i < 3; i++) await act(async () => new Promise((r) => setTimeout(r, 0)));
};

describe("stepping to another draft", () => {
  it("starts the next draft's page fresh", async () => {
    const { default: DraftView } = await import("./DraftView");
    const el = document.createElement("div");
    const root = createRoot(el);
    nav.id = A;
    await act(async () => root.render(<DraftView />));
    await settle();
    const toggle = () => [...el.querySelectorAll("button")].find((b) => /Show the (unframed render|card)/.test(b.textContent ?? ""))!;
    expect(toggle(), "draft A's art toggle").toBeDefined();
    await act(async () => toggle().click());
    expect(el.querySelector("img")?.getAttribute("src")).toBe(`/img/${A}/art`);
    nav.id = B;
    await act(async () => root.render(<DraftView />));
    await settle();
    expect(el.querySelector("img")?.getAttribute("src")).toBe(`/img/${B}/image`);
    expect(toggle().textContent).toMatch(/Show the unframed render/);
    act(() => root.unmount());
  });
});

// #110: Publish stays on the page beside an open card editor. A draft published then kept the editor, with every
// field and Bake enabled on a card that can no longer change (bombadil/spec.ts publishedDraftIsReadOnly).
describe("publishing with the card editor open", () => {
  it("closes the editor: a published draft has no enabled field, Customise or Bake", async () => {
    const { default: DraftView } = await import("./DraftView");
    mint.health = { capabilities: { edit_text: true, publish: true } };
    mint.hasToken = true;
    const el = document.createElement("div");
    const root = createRoot(el);
    nav.id = idOf("Salvage Walker"); // approved, framed
    await act(async () => root.render(<DraftView />));
    await settle();
    const button = (label: string) => [...el.querySelectorAll("button")].find((b) => b.textContent?.trim() === label);
    const fields = () => [...el.querySelectorAll<HTMLInputElement>("input, textarea, select")].filter((f) => !f.disabled);
    await act(async () => button("Customise card")!.click());
    expect(fields().length, "the open editor's fields").toBeGreaterThan(0);
    expect(button("Pin and sign"), "Publish beside the open editor").toBeDefined();
    await act(async () => button("Pin and sign")!.click());
    await settle();
    expect(el.querySelector("[data-status]")?.getAttribute("data-status")).toBe("published");
    expect(fields().map((f) => f.tagName)).toEqual([]);
    expect(["Customise card", "Plain style", "Bake as demo owner", "Sign with wallet and bake"].filter((label) => button(label))).toEqual([]);
    act(() => root.unmount());
    mint.health = { capabilities: {} };
    mint.hasToken = false;
  });
});
