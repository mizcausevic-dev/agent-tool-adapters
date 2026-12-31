# agent-tool-adapters

Convert **MCP tool definitions** into the tool/function schemas that agent runtimes expect — **OpenAI, Anthropic, Google Gemini, Vercel AI SDK**. Point it at any MCP server's `tools/list` and get back tools ready to drop into the runtime of your choice.

Opens the agent-runtime adapter lane of the [Kinetic Gain](https://suite.kineticgain.com) portfolio. Takes the same `tools/list` shape that the MCP server [`mcp-kinetic-gain`](https://github.com/mizcausevic-dev/mcp-kinetic-gain) returns.

## Why

MCP standardizes how a server advertises its tools, but every agent framework wants that in its own shape: OpenAI nests it under `{ type: "function", function: {...} }`, Anthropic uses `input_schema`, Gemini groups them under `functionDeclarations` and takes JSON Schema in `parametersJsonSchema`, and the Vercel AI SDK keys tools by name and uses `inputSchema`. Teams end up hand-translating the same tool list per provider. This does it once, deterministically, with the per-runtime quirks handled.

It is a pure transform — no network, no LLM calls, no execution of the tools.

## Install

The package is not on npm. Clone the repository and build it:

```bash
git clone https://github.com/mizcausevic-dev/agent-tool-adapters.git
cd agent-tool-adapters
npm ci
npm run build
node dist/cli.js fixtures/tools.json --target gemini
```

In the commands below, `agent-tool-adapt` stands for `node dist/cli.js`.

Requires Node ≥ 20.

## CLI

```bash
agent-tool-adapt tools.json --target openai
agent-tool-adapt tools.json --target gemini --out gemini-tools.json
```

`tools.json` is an MCP `tools/list` result. Exit codes: `0` ok, `2` usage/IO error.

## Library

```ts
// The package is not on npm: import the build from your clone (adjust the path).
import { convert, type OpenAITool, type VercelTool } from "./agent-tool-adapters/dist/index.js";

const openaiTools = convert(mcpTools, "openai") as OpenAITool[]; // [{ type:"function", function:{...} }]
const vercelTools = convert(mcpTools, "vercel") as Record<string, VercelTool>; // { [name]: { description, inputSchema } }
```

`convert` throws instead of returning tools a provider would reject:

- Two tools share a name.
- A name breaks the target's documented rule. OpenAI: letters, digits, `_` and `-`, at most 64 characters. Anthropic: the same characters, at most 128. Gemini: also `:` and `.`, at most 128. For `vercel` names are not checked, because the rule depends on the model provider you use. Names are never rewritten: the name the model calls has to match the MCP tool.
- An `inputSchema` does not have `type: "object"` at its root, which MCP requires.

`convertList` and the CLI also reject a `tools/list` result with `nextCursor` set, because tools are missing from it. Fetch the remaining pages and pass the merged list. The single-tool functions (`toOpenAI` and the others) do not run these checks.

### Vercel AI SDK

The output is plain JSON, so wrap each `inputSchema` with the SDK's `jsonSchema()` helper before use (tested with `ai` 7):

```ts
import { generateText, jsonSchema } from "ai";

const tools = Object.fromEntries(
  Object.entries(vercelTools).map(([name, t]) => [
    name,
    { ...t, inputSchema: jsonSchema(t.inputSchema) }
  ])
);
await generateText({ model, tools, prompt });
```

`jsonSchema()` does not validate model output on its own. Pass it a `validate` function before you execute tool calls.

## Output shapes

| Target | Shape |
|---|---|
| `openai` | array of `{ type: "function", function: { name, description, parameters } }` |
| `anthropic` | array of `{ name, description, input_schema }` |
| `gemini` | `[{ functionDeclarations: [{ name, description, parametersJsonSchema }] }]` |
| `vercel` | record keyed by tool name → `{ description, inputSchema }` |

`openai` is the Chat Completions shape. The OpenAI Responses API takes a flat tool instead: `{ type: "function", name, description, parameters }`. To use the output there, lift the inner object:

```ts
const responsesTools = openaiTools.map((t) => ({ type: "function", ...t.function }));
```

The Responses API also tries to apply strict mode when `strict` is not set. Chat Completions does not.

Missing descriptions default to `MCP tool <name>`; missing input schemas default to an empty object schema. Schemas are passed through unchanged for every target. For Gemini they go in `parametersJsonSchema`, the JSON Schema field of `FunctionDeclaration` in the Gemini API (`v1` and `v1beta`). Gemini may not support every JSON Schema keyword, and this repository does not call the live API to check.

## License

AGPL-3.0-or-later — see [LICENSE](LICENSE).
