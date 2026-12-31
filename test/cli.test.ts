import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixture = join(root, "fixtures", "tools.json");
let dir: string;

const cli = (args: string[], entry = join(root, "src", "cli.ts")) =>
  spawnSync(process.execPath, ["--import", "tsx", entry, ...args], { cwd: root, encoding: "utf8" });

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "adapt-"));
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe("cli", () => {
  it("writes the schema to --out", () => {
    const out = join(dir, "out.json");
    expect(cli([fixture, "--out", out]).status).toBe(0);
    expect(existsSync(out)).toBe(true);
  });

  it("exits 2 with a message when --out is in a missing directory", () => {
    const r = cli([fixture, "--out", join(dir, "missing", "out.json")]);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/^error: ENOENT/);
  });

  it.each([[["--out"]], [["--out", "--target", "gemini"]]])("rejects --out without a value: %j", (args) => {
    const r = cli([fixture, ...args]);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/--out needs a file path/);
  });

  it("runs when started through a link, as an npm bin is", () => {
    const link = join(dir, "link");
    symlinkSync(join(root, "src"), link, "junction"); // plain directory symlink outside Windows
    const r = cli([fixture], join(link, "cli.ts"));
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toHaveLength(2);
  });
});
