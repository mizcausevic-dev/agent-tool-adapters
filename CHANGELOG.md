# Changelog

## Unreleased

- **Breaking:** `vercel` output uses `inputSchema`, not `parameters`. AI SDK 5 and later ignore `parameters`, so the model saw no arguments. Wrap it with `jsonSchema()` as the README shows.
- **Breaking:** `gemini` output uses `parametersJsonSchema` and passes the schema through unchanged. The old cleaning removed real properties named `definitions`, `$id` or `additionalProperties`, and left `$ref` pointing at removed `$defs`.
- `convert` throws on duplicate tool names, and a tool named `__proto__` is kept.
- **Breaking:** `convert` throws on a tool name the target provider does not accept and on an `inputSchema` without `type: "object"` at its root. `convertList` and the CLI reject a `tools/list` page with `nextCursor` set.
- README: the `openai` output is the Chat Completions shape, with the conversion for the Responses API.
- CLI: an unwritable `--out` path exits 2 with a message, `--out` without a value is an error, and the command runs when started through a symlink.

## v0.1.0 — 2026-05-25

- Initial release: convert MCP tool definitions (`tools/list`) into agent-runtime tool schemas.
- Adapters for OpenAI (function envelope), Anthropic (`input_schema`), Google Gemini (`functionDeclarations`, OpenAPI-subset schema cleaning), and the Vercel AI SDK (name-keyed record).
- Sensible defaults (description / empty object schema) and recursive stripping of JSON-Schema-only keys for Gemini.
- Library API (`convert`, `convertList`, per-runtime adapters) + CLI (`agent-tool-adapt`) with `--target` selection.
- Node 20/22 CI (lint, typecheck, coverage, build, demo, `npm audit`), AGPL-3.0-or-later, Dependabot.
