// Convert MCP tool definitions (the `tools/list` shape) into the tool/function
// schemas used by common agent runtimes. Pure, serializable transforms.

/** A tool as returned by an MCP server's `tools/list`. */
export interface McpTool {
  name: string;
  description?: string;
  /** JSON Schema for the tool's arguments. */
  inputSchema?: JsonSchema;
}

/** A permissive JSON Schema object. */
export type JsonSchema = {
  type?: string;
  properties?: Record<string, unknown>;
  required?: string[];
  [key: string]: unknown;
};

export type RuntimeTarget = "openai" | "anthropic" | "gemini" | "vercel";

export const TARGETS: RuntimeTarget[] = ["openai", "anthropic", "gemini", "vercel"];

/** OpenAI chat-completions tool. */
export interface OpenAITool {
  type: "function";
  function: { name: string; description: string; parameters: JsonSchema };
}

/** Anthropic Messages API tool. */
export interface AnthropicTool {
  name: string;
  description: string;
  input_schema: JsonSchema;
}

/** Google Gemini functionDeclaration. */
export interface GeminiFunctionDeclaration {
  name: string;
  description: string;
  parametersJsonSchema: JsonSchema;
}

/**
 * Vercel AI SDK tool entry (keyed by tool name in a record). `inputSchema` is plain
 * JSON Schema; wrap it with the SDK's `jsonSchema()` before passing it to a model call.
 */
export interface VercelTool {
  description: string;
  inputSchema: JsonSchema;
}
