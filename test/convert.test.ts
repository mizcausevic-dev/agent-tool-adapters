import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { describe, it, expect } from "vitest";

import { convert, convertList } from "../src/convert.js";
import { toOpenAI, toAnthropic, toGemini, toVercel } from "../src/adapters.js";
import * as api from "../src/index.js";
import type { McpTool } from "../src/types.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureTools = (): McpTool[] =>
  JSON.parse(readFileSync(join(here, "..", "fixtures", "tools.json"), "utf8")).tools;

const search: McpTool = {
  name: "search_docs",
  description: "search",
  inputSchema: {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    type: "object",
    additionalProperties: false,
    properties: { query: { type: "string" } },
    required: ["query"]
  }
};

describe("per-runtime adapters", () => {
  it("openai wraps in function envelope", () => {
    const t = toOpenAI(search);
    expect(t.type).toBe("function");
    expect(t.function.name).toBe("search_docs");
    expect(t.function.parameters.required).toEqual(["query"]);
  });

  it("anthropic uses input_schema", () => {
    const t = toAnthropic(search);
    expect(t.name).toBe("search_docs");
    expect(t.input_schema.type).toBe("object");
  });

  it("gemini strips JSON-Schema-only keys recursively", () => {
    const t = toGemini(search);
    expect(t.parameters.$schema).toBeUndefined();
    expect(t.parameters.additionalProperties).toBeUndefined();
    expect(t.parameters.properties).toBeDefined();
  });

  it("vercel exposes description + parameters", () => {
    const t = toVercel(search);
    expect(t.description).toBe("search");
    expect(t.parameters.type).toBe("object");
  });

  it("defaults description and schema when absent", () => {
    const t = toOpenAI({ name: "ping" });
    expect(t.function.description).toBe("MCP tool ping");
    expect(t.function.parameters).toEqual({ type: "object", properties: {} });
  });
});

describe("convert", () => {
  const tools = fixtureTools();

  it("openai/anthropic return arrays", () => {
    expect(Array.isArray(convert(tools, "openai"))).toBe(true);
    expect((convert(tools, "anthropic") as unknown[]).length).toBe(2);
  });

  it("gemini groups functionDeclarations", () => {
    const out = convert(tools, "gemini") as Array<{ functionDeclarations: unknown[] }>;
    expect(out).toHaveLength(1);
    expect(out[0]!.functionDeclarations).toHaveLength(2);
  });

  it("vercel returns a name-keyed record", () => {
    const out = convert(tools, "vercel") as Record<string, unknown>;
    expect(Object.keys(out).sort()).toEqual(["ping", "search_docs"]);
  });

  it("throws on a tool with no name", () => {
    expect(() => convert([{ name: "" }], "openai")).toThrow(/missing a name/);
  });

  it("throws on non-array input", () => {
    expect(() => convert(null as unknown as McpTool[], "openai")).toThrow(/array/);
  });
});

describe("convertList + API", () => {
  it("converts a tools/list result", () => {
    const out = convertList({ tools: fixtureTools() }, "anthropic") as unknown[];
    expect(out).toHaveLength(2);
  });
  it("throws when tools array is missing", () => {
    expect(() => convertList({} as { tools: McpTool[] }, "openai")).toThrow(/tools/);
  });
  it("re-exports the surface and TARGETS", () => {
    expect(typeof api.convert).toBe("function");
    expect(api.TARGETS).toEqual(["openai", "anthropic", "gemini", "vercel"]);
  });
});
