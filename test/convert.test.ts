import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { describe, it, expect } from "vitest";

import { convert, convertList } from "../src/convert.js";
import { toOpenAI, toAnthropic, toGemini, toVercel } from "../src/adapters.js";
import * as api from "../src/index.js";
import { TARGETS, type McpTool } from "../src/types.js";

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

  it("gemini passes JSON Schema through parametersJsonSchema without loss", () => {
    const inputSchema = {
      type: "object",
      properties: {
        definitions: { type: "string" },
        $id: { type: "string" },
        additionalProperties: { type: "boolean" },
        address: { $ref: "#/$defs/Address" }
      },
      required: ["definitions", "$id", "additionalProperties"],
      $defs: { Address: { type: "object", properties: { city: { type: "string" } } } }
    };
    const t = toGemini({ name: "t", inputSchema });
    expect(t).toEqual({ name: "t", description: "MCP tool t", parametersJsonSchema: inputSchema });
  });

  it("vercel exposes description + inputSchema", () => {
    const t = toVercel(search);
    expect(t.description).toBe("search");
    expect(t.inputSchema.type).toBe("object");
    expect(t).not.toHaveProperty("parameters");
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

  it.each(TARGETS)("throws on duplicate names for %s", (target) => {
    expect(() => convert([{ name: "a" }, { name: "a" }], target)).toThrow(/duplicate tool name: a/);
  });

  it("vercel keeps a tool named __proto__", () => {
    const out = convert([{ name: "__proto__" }, { name: "b" }], "vercel") as object;
    expect(Object.keys(out)).toEqual(["__proto__", "b"]);
    expect(JSON.stringify(out)).toContain('"__proto__"');
  });

  it.each([
    ["openai", "a.b", false],
    ["openai", "a".repeat(64), true],
    ["openai", "a".repeat(65), false],
    ["anthropic", "a.b", false],
    ["anthropic", "a".repeat(128), true],
    ["anthropic", "a".repeat(129), false],
    ["gemini", "a.b:c-d_e", true],
    ["gemini", "a/b", false],
    ["gemini", "a".repeat(129), false],
    ["vercel", "github.search_repos/v2", true]
  ] as const)("checks the name limit for %s: %s", (target, name, ok) => {
    const run = () => convert([{ name }], target);
    if (ok) expect(run).not.toThrow();
    else expect(run).toThrow(`tool name "${name}" is not valid for ${target}`);
  });

  it.each(TARGETS)("throws on a schema whose root is not an object for %s", (target) => {
    for (const inputSchema of [{}, [], { type: "array" }, { properties: {} }, "object"]) {
      const tools = [{ name: "t", inputSchema }] as unknown as McpTool[];
      expect(() => convert(tools, target)).toThrow(/tool "t": inputSchema must have type "object"/);
    }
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
  it("throws on a partial list", () => {
    const page = { tools: fixtureTools(), nextCursor: "page-2" };
    expect(() => convertList(page, "openai")).toThrow(/nextCursor/);
  });
  it("re-exports the surface and TARGETS", () => {
    expect(typeof api.convert).toBe("function");
    expect(api.TARGETS).toEqual(["openai", "anthropic", "gemini", "vercel"]);
  });
});
