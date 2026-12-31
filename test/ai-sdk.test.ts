import { generateText, jsonSchema } from "ai";
import { MockLanguageModelV4 } from "ai/test";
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

describe("vercel output with the real AI SDK", () => {
  it("shows the model the tool's parameters when wrapped as the README says", async () => {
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
