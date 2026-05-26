# Changelog

## v0.1.0 — 2026-05-25

- Initial release: convert MCP tool definitions (`tools/list`) into agent-runtime tool schemas.
- Adapters for OpenAI (function envelope), Anthropic (`input_schema`), Google Gemini (`functionDeclarations`, OpenAPI-subset schema cleaning), and the Vercel AI SDK (name-keyed record).
- Sensible defaults (description / empty object schema) and recursive stripping of JSON-Schema-only keys for Gemini.
- Library API (`convert`, `convertList`, per-runtime adapters) + CLI (`agent-tool-adapt`) with `--target` selection.
- Node 20/22 CI (lint, typecheck, coverage, build, demo, `npm audit`), AGPL-3.0-or-later, Dependabot.
