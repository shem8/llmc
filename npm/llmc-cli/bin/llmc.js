#!/usr/bin/env node
// Runs the prebuilt llmc binary that npm installed for this platform.
"use strict";

const { spawnSync } = require("node:child_process");

const key = `${process.platform}-${process.arch}`;
let binary;
try {
  binary = require.resolve(`llmc-cli-${key}/bin/llmc`);
} catch {
  console.error(
    `llmc: there is no prebuilt binary for ${key}.\n` +
      "Prebuilt binaries exist for macOS and Linux on arm64 and x64.\n" +
      "Build it from source instead: cargo install --git https://github.com/shem8/llmc llmc-cli",
  );
  process.exit(1);
}

const result = spawnSync(binary, process.argv.slice(2), { stdio: "inherit" });
if (result.error) {
  console.error(`llmc: could not start ${binary}: ${result.error.message}`);
  process.exit(1);
}
if (result.signal) process.kill(process.pid, result.signal);
process.exit(result.status ?? 1);
