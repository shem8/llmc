#!/bin/bash
# Compiles the demo and the three edits shown on the website, each from a clean
# copy of HEAD, and writes them to the given directory. Needs Ollama.
#   website/examples/build.sh /tmp/llmc-examples && node website/collect.mjs /tmp/llmc-examples
set -euo pipefail
repo=$(cd "$(dirname "$0")/../.." && pwd); out=$1; work=$(mktemp -d)
git clone -q "$repo" "$work/repo"
cp -R "$repo/target-toolchains/react/node_modules" "$work/repo/target-toolchains/react/"
cd "$work/repo"; demo=examples/task-manager
export LLMC_BASE=./
build() {
  mkdir -p "$out/$1"
  "$repo/target/release/llmc" -p $demo build 2>&1 | tee "$out/$1/log.txt"
  rm -rf "$out/$1"/{dist,spec,generated}; cp -R $demo/{dist,spec,generated} "$out/$1/"
  git checkout -q .
}
build base
perl -0pi -e 's/(visible text "Delete"\.\n)/$1- Show the delete button only if the task is completed.\n/' $demo/spec/components/task-card.md
build rule
perl -0pi -e 's/showing the completed and total task counts in the\n  form "1 of 3 tasks completed"/showing how many tasks are not completed yet, in the\n  form "2 tasks to go"/' $demo/spec/components/dashboard-header.md
build words
perl -pi -e 's/primary is #3454d1/primary is #b4235a/; s/primary-hover is #2741a8/primary-hover is #8f1a46/' $demo/spec/styles/theme.md
build look
