import { toAnthropic, toGemini, toOpenAI, toVercel } from "./adapters.js";
import type { McpTool, RuntimeTarget, VercelTool } from "./types.js";

export interface ToolsListResult {
  tools: McpTool[];
}

function assertTool(t: McpTool, i: number): void {
  if (!t || typeof t.name !== "string" || t.name.length === 0) {
    throw new Error(`tool at index ${i} is missing a name`);
  }
}

/**
 * Convert MCP tools to a target runtime's tool schema.
 * Most targets return an array; "vercel" returns a name-keyed record (the
 * shape the Vercel AI SDK's `tools` option expects).
 */
export function convert(
  tools: McpTool[],
  target: RuntimeTarget
): unknown {
  if (!Array.isArray(tools)) {
    throw new Error("expected an array of MCP tools");
  }
  tools.forEach(assertTool);
  const names = new Set<string>();
  for (const { name } of tools) {
    if (names.has(name)) throw new Error(`duplicate tool name: ${name}`);
    names.add(name);
  }

  switch (target) {
    case "openai":
      return tools.map(toOpenAI);
    case "anthropic":
      return tools.map(toAnthropic);
    case "gemini":
      // Gemini expects functionDeclarations grouped under a tools entry.
      return [{ functionDeclarations: tools.map(toGemini) }];
    case "vercel": {
      // No prototype, so a tool named `__proto__` is kept as an ordinary key.
      const record = Object.create(null) as Record<string, VercelTool>;
      for (const t of tools) record[t.name] = toVercel(t);
      return record;
    }
    default: {
      const exhaustive: never = target;
      throw new Error(`unknown target: ${String(exhaustive)}`);
    }
  }
}

/** Convert a full `tools/list` result for a target runtime. */
export function convertList(list: ToolsListResult, target: RuntimeTarget): unknown {
  if (!list || !Array.isArray(list.tools)) {
    throw new Error("input must have a `tools` array (an MCP tools/list result)");
  }
  return convert(list.tools, target);
}
