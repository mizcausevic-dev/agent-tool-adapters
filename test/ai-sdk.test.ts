import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { convert } from "../src/convert.js";
import type { McpTool, VercelTool } from "../src/types.js";

const mcpTools: McpTool[] = [
  {
    name: "search_docs",
    description: "search",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string" } },
      required: ["query"]
    }
  }
];

// Read the supported range from the installed package. `ai` is imported inside the test,
// so an unsupported Node version never loads it.
const { engines } = JSON.parse(
  readFileSync(new URL("../node_modules/ai/package.json", import.meta.url), "utf8")
) as { engines: { node: string } };
const minimum = /^>=(\d+)$/.exec(engines.node)?.[1];
if (!minimum) throw new Error(`unexpected engines.node in ai: ${engines.node}`);
const supported = Number(process.versions.node.split(".")[0]) >= Number(minimum);
const skipped = `skipped: ai needs Node ${engines.node}, this is ${process.versions.node}`;
if (!supported) console.warn(`AI SDK test ${skipped}`);

describe("vercel output with the real AI SDK", () => {
  const name = "shows the model the tool's parameters when wrapped as the README says";
  it.skipIf(!supported)(supported ? name : `${name} (${skipped})`, async () => {
    const { generateText, jsonSchema } = await import("ai");
    const { MockLanguageModelV4 } = await import("ai/test");
    const model = new MockLanguageModelV4({
      doGenerate: {
        content: [{ type: "text", text: "ok" }],
        finishReason: { unified: "stop", raw: undefined },
        usage: {
          inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
          outputTokens: { total: 1, text: 1, reasoning: 0 }
        },
        warnings: []
      }
    });
    const vercelTools = convert(mcpTools, "vercel") as Record<string, VercelTool>;
    const tools = Object.fromEntries(
      Object.entries(vercelTools).map(([name, t]) => [
        name,
        { ...t, inputSchema: jsonSchema(t.inputSchema) }
      ])
    );
    await generateText({ model, tools, prompt: "hi" });
    expect(model.doGenerateCalls[0]!.tools).toMatchObject([
      { type: "function", name: "search_docs", inputSchema: mcpTools[0]!.inputSchema }
    ]);
  });
});
