#!/usr/bin/env node
// mcp-server.mjs — Last Bell precedence engine exposed over MCP.
// Newline-delimited JSON-RPC 2.0 on stdio. No dependencies, no DOM, no network.
//
// Methods: initialize, notifications/initialized (no reply), tools/list,
// tools/call, resources/list, resources/read. Anything else is -32601.
// Tool failures come back as results with isError: true, not protocol errors,
// so a client can read the message.

import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { CARDS, rulingAt, traceAt } from "./engine.mjs";
import { FOG_SHIFT } from "./shifts.mjs";

const PROTOCOL_VERSION = "2024-11-05";
const RESOURCE_URI = "last-bell://records";

const TOOLS = [
  {
    name: "resolve_at",
    description:
      "Decide which official record controls the station clock at an hour. " +
      "Returns the ruling status, reason, the full controlling set and a one-sentence explanation.",
    inputSchema: {
      type: "object",
      properties: {
        hour: { type: "integer", minimum: 0, description: "Station clock hour, 0-23." },
        records: {
          type: "array",
          description: "Optional record deck. Defaults to the station's CARDS deck.",
          items: { type: "object" },
        },
        shift: {
          type: "string",
          enum: ["station", "fog"],
          description: "Optional named shift whose cards should be used: 'station' or 'fog'.",
        },
      },
      required: ["hour"],
    },
  },
  {
    name: "explain_at",
    description:
      "The ruling at an hour plus the per-record trace: every record classified as " +
      "future, expired, rumour, active or controlling.",
    inputSchema: {
      type: "object",
      properties: {
        hour: { type: "integer", minimum: 0, description: "Station clock hour, 0-23." },
        records: {
          type: "array",
          description: "Optional record deck. Defaults to the station's CARDS deck.",
          items: { type: "object" },
        },
        shift: {
          type: "string",
          enum: ["station", "fog"],
          description: "Optional named shift whose cards should be used: 'station' or 'fog'.",
        },
      },
      required: ["hour"],
    },
  },
  {
    name: "list_records",
    description: "List every record in the current deck, official and rumour alike.",
    inputSchema: {
      type: "object",
      properties: {
        shift: {
          type: "string",
          enum: ["station", "fog"],
          description: "Optional named shift whose cards should be listed: 'station' or 'fog'.",
        },
      },
    },
  },
];

function deckFor(args = {}) {
  if (args.shift === "fog") return FOG_SHIFT.cards;
  if (args.shift === "station") return CARDS;
  if (Array.isArray(args.records) && args.records.length > 0) return args.records;
  return CARDS;
}

function coerceHour(value) {
  const hour = Number(value);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new Error(`hour must be an integer from 0 to 23, got ${JSON.stringify(value)}`);
  }
  return hour;
}

function textResult(payload) {
  return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
}

function callTool(name, args) {
  if (name === "resolve_at") {
    const hour = coerceHour(args.hour);
    const { status, reason, controlling, explain } = rulingAt(hour, deckFor(args));
    return textResult({ hour, status, reason, controlling, explain });
  }
  if (name === "explain_at") {
    const hour = coerceHour(args.hour);
    const { status, reason, controlling, explain } = rulingAt(hour, deckFor(args));
    const trace = traceAt(hour, deckFor(args)).map((r) => ({
      id: r.id, issuer: r.issuer, kind: r.kind, from: r.from, until: r.until,
      slot: r.slot, state: r.state,
    }));
    return textResult({ hour, status, reason, controlling, explain, trace });
  }
  if (name === "list_records") {
    const deck = deckFor(args);
    return textResult({ count: deck.length, records: deck });
  }
  throw new Error(`unknown tool: ${name}`);
}

function handleRequest(message) {
  const { id, method, params } = message;
  const hasId = id !== undefined && id !== null;

  if (method === "notifications/initialized") return null; // notification: no reply
  if (!hasId) return null; // any other notification: no reply

  try {
    if (method === "initialize") {
      return {
        jsonrpc: "2.0", id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: {}, resources: {} },
          serverInfo: { name: "last-bell-precedence", version: "1.0.0" },
        },
      };
    }
    if (method === "tools/list") {
      return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
    }
    if (method === "tools/call") {
      const { name, arguments: args } = params || {};
      try {
        return { jsonrpc: "2.0", id, result: callTool(name, args || {}) };
      } catch (error) {
        // A tool failure is a result, not a protocol error.
        return {
          jsonrpc: "2.0", id,
          result: {
            isError: true,
            content: [{ type: "text", text: String(error && error.message ? error.message : error) }],
          },
        };
      }
    }
    if (method === "resources/list") {
      return {
        jsonrpc: "2.0", id,
        result: {
          resources: [{
            uri: RESOURCE_URI,
            name: "Last Bell station deck",
            description: "Every record on the station board, official and rumour, as JSON.",
            mimeType: "application/json",
          }],
        },
      };
    }
    if (method === "resources/read") {
      const uri = params && params.uri;
      if (uri !== RESOURCE_URI) {
        return {
          jsonrpc: "2.0", id,
          error: { code: -32002, message: `unknown resource: ${uri}` },
        };
      }
      return {
        jsonrpc: "2.0", id,
        result: {
          contents: [{
            uri: RESOURCE_URI,
            mimeType: "application/json",
            text: JSON.stringify(CARDS, null, 2),
          }],
        },
      };
    }
    return { jsonrpc: "2.0", id, error: { code: -32601, message: `method not found: ${method}` } };
  } catch (error) {
    return {
      jsonrpc: "2.0", id,
      error: { code: -32603, message: String(error && error.message ? error.message : error) },
    };
  }
}

function serve() {
  const stdout = process.stdout;
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity });

  input.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let message;
    try {
      message = JSON.parse(trimmed);
    } catch {
      const id = null;
      stdout.write(JSON.stringify({
        jsonrpc: "2.0", id,
        error: { code: -32700, message: "parse error" },
      }) + "\n");
      return;
    }
    const response = handleRequest(message);
    if (response) stdout.write(JSON.stringify(response) + "\n");
  });

  input.on("close", () => process.exit(0));
}

// --self-test: spawn this file as a server, drive it over stdio, verify.
function selfTest() {
  const self = fileURLToPath(import.meta.url);
  const lines = [
    JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
    JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
    JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
    JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "resolve_at", arguments: { hour: 21 } } }),
    JSON.stringify({ jsonrpc: "2.0", id: 4, method: "resources/read", params: { uri: RESOURCE_URI } }),
    JSON.stringify({ jsonrpc: "2.0", id: 5, method: "bogus/method" }),
  ].join("\n") + "\n";

  const run = spawnSync(process.execPath, [self], { input: lines, encoding: "utf8" });
  if (run.status !== 0) {
    console.error("FAIL server exited with status", run.status);
    console.error(run.stderr);
    process.exit(1);
  }

  const replies = run.stdout.split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
  const byId = new Map(replies.map((r) => [r.id, r]));
  let failures = 0;
  const check = (label, ok) => {
    if (ok) console.log(`PASS ${label}`);
    else { console.log(`FAIL ${label}`); failures += 1; }
  };

  const init = byId.get(1);
  check("initialize returns protocolVersion and tools capability",
    Boolean(init && init.result && init.result.protocolVersion && init.result.capabilities.tools));

  check("notifications/initialized gets no reply",
    replies.length === 5); // five requests with ids, one of which is an error

  const list = byId.get(2);
  const names = list && list.result && list.result.tools ? list.result.tools.map((t) => t.name) : [];
  check("tools/list exposes resolve_at, explain_at, list_records",
    names.includes("resolve_at") && names.includes("explain_at") && names.includes("list_records") && names.length === 3);

  const call = byId.get(3);
  let payload = null;
  try { payload = JSON.parse(call.result.content[0].text); } catch { /* leave null */ }
  check("resolve_at at 21 is resolved with the correction controlling",
    Boolean(payload && payload.status === "resolved" && payload.controlling.length === 1 &&
      payload.controlling[0].id === "correction" && payload.reason === "latest-effective"));

  const read = byId.get(4);
  let deck = null;
  try { deck = JSON.parse(read.result.contents[0].text); } catch { /* leave null */ }
  check("resources/read returns the records deck as JSON",
    Boolean(deck && Array.isArray(deck) && deck.length === 3 &&
      deck.every((r) => r.id && r.issuer && r.kind && typeof r.from === "number")));

  const bogus = byId.get(5);
  check("unknown method returns error -32601",
    Boolean(bogus && bogus.error && bogus.error.code === -32601));

  if (failures > 0) process.exit(1);
  process.exit(0);
}

if (process.argv.includes("--self-test")) selfTest();
else serve();
