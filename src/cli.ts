#!/usr/bin/env node
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { convertList, type ToolsListResult } from "./convert.js";
import { TARGETS, type RuntimeTarget } from "./types.js";

interface Args {
  source?: string;
  target: RuntimeTarget;
  out?: string;
  help: boolean;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { target: "openai", help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") args.help = true;
    else if (a === "--target") {
      const v = argv[++i] as RuntimeTarget;
      if (!TARGETS.includes(v)) {
        throw new Error(`--target must be one of: ${TARGETS.join(", ")}`);
      }
      args.target = v;
    } else if (a === "--out") {
      const v = argv[++i];
      if (!v || v.startsWith("-")) throw new Error("--out needs a file path");
      args.out = v;
    } else if (!a.startsWith("-")) args.source = a;
    else throw new Error(`Unknown option: ${a}`);
  }
  return args;
}

const HELP = `agent-tool-adapters — convert MCP tools into agent-runtime tool schemas

Usage:
  agent-tool-adapt <tools.json> --target <runtime> [--out <file>]

Input: an MCP "tools/list" result ({ "tools": [{ "name", "description", "inputSchema" }] }).

Options:
  --target <runtime>   openai | anthropic | gemini | vercel   (default openai)
  --out <file>         Write the adapted schema JSON to a file (default: stdout).
  -h, --help           Show this help.

Output: an array of tool/function schemas (openai/anthropic/gemini) or a
name-keyed record (vercel). Exit codes: 0 ok, 2 usage/IO error.`;

export function run(argv: string[]): number {
  let args: Args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\n`);
    return 2;
  }
  if (args.help || !args.source) {
    process.stdout.write(`${HELP}\n`);
    return args.help ? 0 : 2;
  }
  let out: unknown;
  try {
    const list = JSON.parse(readFileSync(args.source, "utf8")) as ToolsListResult;
    out = convertList(list, args.target);
  } catch (e) {
    process.stderr.write(`error: ${(e as Error).message}\n`);
    return 2;
  }
  const json = JSON.stringify(out, null, 2);
  if (args.out) {
    try {
      writeFileSync(args.out, `${json}\n`, "utf8");
    } catch (e) {
      process.stderr.write(`error: ${(e as Error).message}\n`);
      return 2;
    }
    process.stdout.write(`wrote ${args.target} tool schema to ${args.out}\n`);
  } else {
    process.stdout.write(`${json}\n`);
  }
  return 0;
}

// npm installs a bin as a symlink on Linux and macOS, so resolve argv[1] before comparing.
function isMain(entry: string | undefined): boolean {
  if (entry === undefined) return false;
  try {
    return import.meta.url === pathToFileURL(realpathSync(entry)).href;
  } catch {
    return false;
  }
}

if (isMain(process.argv[1])) {
  process.exit(run(process.argv.slice(2)));
}
