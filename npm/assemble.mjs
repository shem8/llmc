// Assembles the npm packages of a release from the built binaries.
//
//   node npm/assemble.mjs <version> <binaries-dir> <out-dir>
//
// <binaries-dir> holds one folder per platform, named after it (darwin-arm64,
// linux-x64, ...), each with an `llmc` binary. A platform without a folder is
// left out. The main package `llmc-cli` lists every platform package as an
// optional dependency, and npm installs only the one matching the machine.

import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PLATFORMS = {
  "darwin-arm64": { os: "darwin", cpu: "arm64", target: "aarch64-apple-darwin" },
  "darwin-x64": { os: "darwin", cpu: "x64", target: "x86_64-apple-darwin" },
  "linux-arm64": { os: "linux", cpu: "arm64", target: "aarch64-unknown-linux-musl" },
  "linux-x64": { os: "linux", cpu: "x64", target: "x86_64-unknown-linux-musl" },
};

const [version, binaries, out] = process.argv.slice(2);
if (!version || !binaries || !out || !/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) {
  console.error("usage: node npm/assemble.mjs <version> <binaries-dir> <out-dir>");
  process.exit(2);
}

const here = dirname(fileURLToPath(import.meta.url));
const common = {
  version,
  license: "MIT",
  homepage: "https://llmc.shem.dev",
  repository: { type: "git", url: "git+https://github.com/shem8/llmc.git" },
  bugs: "https://github.com/shem8/llmc/issues",
};
const write = (dir, file, text) => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, file), text);
};

rmSync(out, { recursive: true, force: true });
const built = [];
for (const [name, p] of Object.entries(PLATFORMS)) {
  const binary = join(binaries, name, "llmc");
  if (!existsSync(binary)) continue;
  const dir = join(out, `llmc-cli-${name}`);
  mkdirSync(join(dir, "bin"), { recursive: true });
  copyFileSync(binary, join(dir, "bin", "llmc"));
  chmodSync(join(dir, "bin", "llmc"), 0o755);
  const pkg = {
    name: `llmc-cli-${name}`,
    description: `The llmc binary for ${p.target}. Install llmc-cli instead.`,
    ...common,
    os: [p.os],
    cpu: [p.cpu],
    files: ["bin/llmc"],
    preferUnplugged: true,
  };
  write(dir, "package.json", `${JSON.stringify(pkg, null, 2)}\n`);
  write(dir, "README.md", `# llmc-cli-${name}\n\nThe \`llmc\` binary for ${p.target}. Install [llmc-cli](https://www.npmjs.com/package/llmc-cli) instead.\n`);
  built.push(name);
}
if (built.length === 0) {
  console.error(`No binaries found in ${binaries}.`);
  process.exit(1);
}

const main = join(out, "llmc-cli");
mkdirSync(join(main, "bin"), { recursive: true });
copyFileSync(join(here, "llmc-cli", "bin", "llmc.js"), join(main, "bin", "llmc.js"));
copyFileSync(join(here, "llmc-cli", "README.md"), join(main, "README.md"));
const pkg = {
  name: "llmc-cli",
  description: "LLMC compiles plain-English Markdown specifications into TypeScript: a React app or a command-line program.",
  ...common,
  keywords: ["compiler", "natural-language", "llm", "typescript", "react", "specification"],
  bin: { llmc: "bin/llmc.js" },
  files: ["bin/llmc.js"],
  engines: { node: ">=18" },
  optionalDependencies: Object.fromEntries(Object.keys(PLATFORMS).map((n) => [`llmc-cli-${n}`, version])),
};
write(main, "package.json", `${JSON.stringify(pkg, null, 2)}\n`);
console.log(`Assembled llmc-cli ${version} with ${built.join(", ")}.`);
if (built.length < Object.keys(PLATFORMS).length) console.log("Warning: some platforms have no binary.");
// Read back so a malformed file fails here, not at publish time.
for (const dir of [main, ...built.map((n) => join(out, `llmc-cli-${n}`))]) JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
