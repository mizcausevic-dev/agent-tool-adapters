# Security Policy

`agent-tool-adapters` is an offline transformer. It reads an MCP `tools/list`
JSON you provide and emits runtime tool schemas. It performs no network calls
and does not invoke any LLM, MCP server, or the tools it describes.

It reads only tool names, descriptions, and input schemas — never executes a
tool. Review tool descriptions/schemas from untrusted MCP servers before feeding
them to an agent runtime.

## Supported versions

Only the latest tagged release is supported.

## Reporting a vulnerability

Please use GitHub Security Advisories for private disclosure:

- [Open a security advisory](https://github.com/mizcausevic-dev/agent-tool-adapters/security/advisories/new)

Do not file public issues for security reports.
