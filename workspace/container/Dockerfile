# The LLMC workspace container: the compiler, the React toolchain and a
# prepared copy of the task manager. Build context: the repository root.

# Build LLMC natively and cross-compile when the target is another architecture.
FROM --platform=$BUILDPLATFORM rust:1-bookworm AS llmc
ARG TARGETARCH
WORKDIR /src
RUN if [ "$TARGETARCH" = "amd64" ] && [ "$(uname -m)" != "x86_64" ]; then \
      apt-get update && apt-get install -y --no-install-recommends gcc-x86-64-linux-gnu libc6-dev-amd64-cross && \
      rustup target add x86_64-unknown-linux-gnu; fi
COPY Cargo.toml Cargo.lock ./
COPY crates crates
COPY benchmarks/runner benchmarks/runner
COPY prompts prompts
COPY target-toolchains/react target-toolchains/react
RUN if [ "$TARGETARCH" = "amd64" ] && [ "$(uname -m)" != "x86_64" ]; then \
      export CARGO_TARGET_X86_64_UNKNOWN_LINUX_GNU_LINKER=x86_64-linux-gnu-gcc CC_x86_64_unknown_linux_gnu=x86_64-linux-gnu-gcc && \
      cargo build --release -p llmc-cli --target x86_64-unknown-linux-gnu && cp target/x86_64-unknown-linux-gnu/release/llmc /llmc; \
    else cargo build --release -p llmc-cli && cp target/release/llmc /llmc; fi

FROM node:22-bookworm-slim
RUN corepack enable && corepack prepare pnpm@10 --activate
WORKDIR /app
COPY target-toolchains/react toolchain
RUN cd toolchain && pnpm install --frozen-lockfile
COPY --from=llmc /llmc /usr/local/bin/llmc
COPY examples/task-manager/spec project/spec
COPY examples/task-manager/tests project/tests
COPY workspace/container/compiler.toml project/compiler.toml
COPY workspace/container/base/compiler.lock project/compiler.lock
COPY workspace/container/base/cache project/.llmc/cache
# Without credentials LLMC falls back to the lockfile, so this build only
# reuses the prepared cache. It fails if any module would need the model.
RUN llmc -p project build
COPY workspace/container/server.mjs server.mjs
ENV NODE_ENV=production
EXPOSE 8080
CMD ["node", "server.mjs"]
