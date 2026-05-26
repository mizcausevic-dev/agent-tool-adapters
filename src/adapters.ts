import type {
  AnthropicTool,
  GeminiFunctionDeclaration,
  JsonSchema,
  McpTool,
  OpenAITool,
  VercelTool
} from "./types.js";

const emptySchema = (): JsonSchema => ({ type: "object", properties: {} });

const schemaOf = (t: McpTool): JsonSchema => t.inputSchema ?? emptySchema();
const descOf = (t: McpTool): string =>
  (t.description ?? "").trim() || `MCP tool ${t.name}`;

// Gemini accepts only an OpenAPI 3.0 schema subset — strip JSON-Schema-only
// keys (recursively) that its function declarations reject.
const GEMINI_STRIP = new Set(["$schema", "additionalProperties", "$id", "definitions", "$defs"]);

function cleanForGemini(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cleanForGemini);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (GEMINI_STRIP.has(k)) continue;
      out[k] = cleanForGemini(v);
    }
    return out;
  }
  return value;
}

export function toOpenAI(tool: McpTool): OpenAITool {
  return {
    type: "function",
    function: { name: tool.name, description: descOf(tool), parameters: schemaOf(tool) }
  };
}

export function toAnthropic(tool: McpTool): AnthropicTool {
  return { name: tool.name, description: descOf(tool), input_schema: schemaOf(tool) };
}

export function toGemini(tool: McpTool): GeminiFunctionDeclaration {
  return {
    name: tool.name,
    description: descOf(tool),
    parameters: cleanForGemini(schemaOf(tool)) as JsonSchema
  };
}

export function toVercel(tool: McpTool): VercelTool {
  return { description: descOf(tool), parameters: schemaOf(tool) };
}
