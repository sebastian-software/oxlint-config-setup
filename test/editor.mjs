// Minimal push-mode language server client. Run from an installed reference workspace.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const file = resolve("packages/app/src/orders.mts");
const uri = pathToFileURL(file).href;
const rootUri = pathToFileURL(process.cwd()).href;
const server = spawn(process.execPath, ["node_modules/oxlint/bin/oxlint", "--lsp"], { stdio: ["pipe", "pipe", "inherit"] });
const timeout = setTimeout(() => server.kill(), 20_000);

function send(message) {
  const body = JSON.stringify({ jsonrpc: "2.0", ...message });
  server.stdin.write(`Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`);
}

async function* messages() {
  let buffer = Buffer.alloc(0);
  for await (const chunk of server.stdout) {
    buffer = Buffer.concat([buffer, chunk]);
    let headerEnd;
    while ((headerEnd = buffer.indexOf("\r\n\r\n")) !== -1) {
      const length = Number(/Content-Length: (\d+)/i.exec(buffer.toString("ascii", 0, headerEnd))[1]);
      const start = headerEnd + 4;
      if (buffer.length < start + length) break;
      yield JSON.parse(buffer.toString("utf8", start, start + length));
      buffer = buffer.subarray(start + length);
    }
  }
}

let reported = false;
try {
  send({ id: 1, method: "initialize", params: {
    processId: process.pid, rootUri, capabilities: {},
    workspaceFolders: [{ uri: rootUri, name: "references" }],
    initializationOptions: [{ workspaceUri: rootUri, options: { run: "onType" } }],
  } });
  for await (const msg of messages()) {
    if (msg.id === 1 && !msg.method) {
      assert.ok(msg.result?.capabilities);
      send({ method: "initialized", params: {} });
      send({ method: "textDocument/didOpen", params: { textDocument: {
        uri, languageId: "typescript", version: 1, text: readFileSync(file, "utf8"),
      } } });
    } else if (msg.method === "textDocument/publishDiagnostics" && msg.params.uri === uri) {
      const ids = msg.params.diagnostics.map(d => d.code);
      if (!reported && ids.includes("typescript(no-floating-promises)")) {
        assert.ok(ids.includes("eslint(no-debugger)"));
        reported = true;
        send({ id: 2, method: "shutdown", params: null });
      }
    } else if (msg.id === 2 && !msg.method) {
      send({ method: "exit" });
      server.stdin.end();
    } else if (msg.method && msg.id !== undefined) {
      send({ id: msg.id, result: null });
    }
  }
  assert.ok(reported, "Expected native and cross-package type-aware diagnostics on the opened file");
} finally {
  clearTimeout(timeout);
  server.kill();
}
