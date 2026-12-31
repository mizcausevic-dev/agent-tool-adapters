# agent-tool-adapters

Convert **MCP tool definitions** into the tool/function schemas that agent runtimes expect — **OpenAI, Anthropic, Google Gemini, Vercel AI SDK**. Point it at any MCP server's `tools/list` and get back tools ready to drop into the runtime of your choice.

Opens the agent-runtime adapter lane of the [Kinetic Gain](https://suite.kineticgain.com) portfolio. Takes the same `tools/list` shape as [`mcp-tool-card-generator`](https://github.com/mizcausevic-dev/mcp-tool-card-generator) and [`agent-trace-normalizer`](https://github.com/mizcausevic-dev/agent-trace-normalizer), so one MCP integration feeds governance, observability, **and** runtime wiring.

## Why

MCP standardizes how a server advertises its tools, but every agent framework wants that in its own shape: OpenAI nests it under `{ type: "function", function: {...} }`, Anthropic uses `input_schema`, Gemini wants an OpenAPI-subset under `functionDeclarations` (and rejects `$schema` / `additionalProperties`), and the Vercel AI SDK keys tools by name. Teams end up hand-translating the same tool list per provider. This does it once, deterministically, with the per-runtime quirks handled.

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
import { convert } from "agent-tool-adapters";

const openaiTools = convert(mcpTools, "openai");     // [{ type:"function", function:{...} }]
const vercelTools = convert(mcpTools, "vercel");     // { [name]: { description, parameters } }
```

## Output shapes

| Target | Shape |
|---|---|
| `openai` | array of `{ type: "function", function: { name, description, parameters } }` |
| `anthropic` | array of `{ name, description, input_schema }` |
| `gemini` | `[{ functionDeclarations: [{ name, description, parameters }] }]` (schema cleaned to the OpenAPI subset) |
| `vercel` | record keyed by tool name → `{ description, parameters }` |

Missing descriptions default to `MCP tool <name>`; missing input schemas default to an empty object schema. For Gemini, JSON-Schema-only keys (`$schema`, `additionalProperties`, `$defs`, …) are stripped recursively so the declaration is accepted.

## License

AGPL-3.0-or-later — see [LICENSE](LICENSE).
