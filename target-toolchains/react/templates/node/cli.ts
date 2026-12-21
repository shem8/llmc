#!/usr/bin/env node
// Compiler-owned entry point of the command-line program.
import { main } from "{{specifier}}";

const output = main(process.argv.slice(2));
if (output !== "") process.stdout.write(`${output}\n`);
