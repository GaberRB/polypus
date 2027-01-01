import { describe, expect, it, vi } from "vitest";
import { printModelsTable } from "../src/cli/commands/models.js";
import {
  filterModels,
  fmtContext,
  fmtPrice,
  listOpenRouterModels,
  type OpenRouterModel,
} from "../src/core/providers/openrouter.js";

const M = (over: Partial<OpenRouterModel>): OpenRouterModel => ({
  id: "x/y",
  name: "X Y",
  promptPrice: 1,
  completionPrice: 2,
  contextLength: 8000,
  supportsTools: true,
  supportsVision: false,
  popularity: 0,
  free: false,
  ...over,
});

const models: OpenRouterModel[] = [
  M({ id: "a/cheap", promptPrice: 0.5, completionPrice: 1, supportsTools: true }),
  M({ id: "b/free", promptPrice: 0, completionPrice: 0, free: true, supportsTools: false }),
  M({ id: "c/pricey", promptPrice: 10, completionPrice: 30, supportsTools: true }),
  M({ id: "d/notools", promptPrice: 2, supportsTools: false }),
  M({ id: "e/auto", promptPrice: -1, supportsTools: true }),
];

describe("listOpenRouterModels", () => {
  it("uses image input, not the model name, image output or malformed metadata", async () => {
    const data = [
      { id: "a", architecture: { input_modalities: ["text", "image"] } },
      { id: "vision", architecture: { input_modalities: ["text"], output_modalities: ["image"] } },
      { id: "missing" },
      { id: "empty", architecture: {} },
      { id: "invalid", architecture: { input_modalities: "image" } },
    ];
    vi.stubGlobal("fetch", async () => Response.json({ data }));
    try {
      const catalog = await listOpenRouterModels();
      expect(catalog.map((m) => m.supportsVision)).toEqual([true, false, false, false, false]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("printModelsTable", () => {
  it("shows image input independently of tool support", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    try {
      printModelsTable([
        M({ id: "vision-only", supportsTools: false, supportsVision: true }),
        M({ id: "tools-only" }),
      ], 2, 2);
      const lines = log.mock.calls.map(([line]) => String(line));
      expect(lines.find((line) => line.includes("vision-only"))).toContain("🖼️");
      const text = lines.find((line) => line.includes("tools-only"));
      expect(text).toContain("🛠");
      expect(text).not.toContain("🖼️");
    } finally {
      log.mockRestore();
    }
  });
});

describe("filterModels", () => {
  it("combines vision with tool and price filters without changing the default", () => {
    const catalog = [
      M({ id: "text", free: true, promptPrice: 0, completionPrice: 0 }),
      M({ id: "both", supportsVision: true }),
      M({ id: "image", free: true, promptPrice: 0, completionPrice: 0, supportsTools: false, supportsVision: true }),
    ];
    expect(filterModels(catalog, { vision: "any" })).toEqual(filterModels(catalog, {}));
    expect(filterModels(catalog, { vision: "vision", freeOnly: true }).map((m) => m.id)).toEqual(["image"]);
    expect(filterModels(catalog, { vision: "vision", tools: "tools" }).map((m) => m.id)).toEqual(["both"]);
    expect(filterModels(catalog, { vision: "no-vision" }).map((m) => m.id)).toEqual(["text"]);
  });

  it("filters to tool-supporting models", () => {
    const out = filterModels(models, { tools: "tools" });
    expect(out.every((m) => m.supportsTools)).toBe(true);
    expect(out.map((m) => m.id)).not.toContain("b/free");
  });

  it("filters free only", () => {
    expect(filterModels(models, { freeOnly: true }).map((m) => m.id)).toEqual(["b/free"]);
  });

  it("respects maxPrice and excludes variable pricing", () => {
    const out = filterModels(models, { maxPrice: 1 }).map((m) => m.id);
    expect(out).toContain("a/cheap");
    expect(out).toContain("b/free");
    expect(out).not.toContain("c/pricey");
    expect(out).not.toContain("e/auto"); // variable price excluded
  });

  it("searches by id substring", () => {
    expect(filterModels(models, { search: "pricey" }).map((m) => m.id)).toEqual(["c/pricey"]);
  });

  it("sorts by price ascending with variable last", () => {
    const out = filterModels(models, { sort: "price" }).map((m) => m.id);
    expect(out[0]).toBe("b/free");
    expect(out[out.length - 1]).toBe("e/auto");
  });
});

describe("formatters", () => {
  it("formats prices", () => {
    expect(fmtPrice(0)).toBe("free");
    expect(fmtPrice(-1)).toBe("var");
    expect(fmtPrice(0.15)).toBe("$0.15");
    expect(fmtPrice(3)).toBe("$3");
    expect(fmtPrice(15)).toBe("$15");
  });
  it("formats context", () => {
    expect(fmtContext(200000)).toBe("200k");
    expect(fmtContext(1048576)).toBe("1M");
    expect(fmtContext(512)).toBe("512");
  });
});
