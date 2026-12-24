// WebMCP: offers the read-only tools of the LLMC MCP server to agents built
// into the browser. Each tool forwards to https://llmc-api.shem.dev/mcp, so
// the page and the server answer the same way. Nothing happens in a browser
// without WebMCP: the tool list is fetched only when one of the APIs exists.
(() => {
  const MCP = "https://llmc-api.shem.dev/mcp";
  const manager = window.isSecureContext && window.toolManager; // current draft
  const legacy = navigator.modelContext; // earlier drafts and previews
  if (!manager && !(legacy && legacy.registerTool)) return;

  const rpc = async (method, params) => {
    const res = await fetch(MCP, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    const body = await res.json();
    if (body.error) throw new Error(body.error.message);
    return body.result;
  };
  const call = async (name, input) => {
    const result = await rpc("tools/call", { name, arguments: input ?? {} });
    const text = result.content.map((c) => c.text ?? "").join("\n");
    if (result.isError) throw new Error(text);
    return text;
  };

  const ready = rpc("tools/list", {}).then(({ tools }) =>
    Promise.allSettled(
      tools.map((t) => {
        if (manager) {
          return manager.registerTool({
            name: t.name,
            execute: async (input) => ({ text: await call(t.name, input) }),
            naturalLanguageProperties: {
              title: t.title,
              description: t.description,
              inputSchema: t.inputSchema,
              outputSchema: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
              annotations: { effectHint: "none", outputTrustHint: "trusted", audienceHint: "developer" },
            },
          });
        }
        return legacy.registerTool({
          name: t.name,
          title: t.title,
          description: t.description,
          inputSchema: t.inputSchema,
          annotations: t.annotations,
          execute: async (input) => ({ content: [{ type: "text", text: await call(t.name, input) }] }),
        });
      }),
    ),
  );
  if (manager && manager.waitForToolsUntil) manager.waitForToolsUntil(ready);
})();
