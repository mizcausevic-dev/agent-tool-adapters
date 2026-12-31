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

export function toOpenAI(tool: McpTool): OpenAITool {
  return {
    type: "function",
    function: { name: tool.name, description: descOf(tool), parameters: schemaOf(tool) }
  };
}

export function toAnthropic(tool: McpTool): AnthropicTool {
  return { name: tool.name, description: descOf(tool), input_schema: schemaOf(tool) };
}

// `parametersJsonSchema` takes JSON Schema as is. The older `parameters` field takes
// an OpenAPI subset, which would mean rewriting (and losing) parts of the schema.
export function toGemini(tool: McpTool): GeminiFunctionDeclaration {
  return {
    name: tool.name,
    description: descOf(tool),
    parametersJsonSchema: schemaOf(tool)
  };
}

// Plain JSON. The AI SDK needs `inputSchema` wrapped in its `jsonSchema()` helper (see README).
export function toVercel(tool: McpTool): VercelTool {
  return { description: descOf(tool), inputSchema: schemaOf(tool) };
}
