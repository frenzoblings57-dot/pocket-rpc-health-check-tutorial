import test from "node:test";
import assert from "node:assert/strict";
import { checkRpc } from "../src/rpc-health-check.mjs";

function rpcResponse(result, id) {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id, result }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

function healthyFetch(endpoint) {
  return async (_url, init) => {
    const request = JSON.parse(init.body);
    if (request.method === "eth_chainId") return rpcResponse("0x1", request.id);
    return rpcResponse("0x123456", request.id);
  };
}

test("returns chain ID and latest block from the first healthy endpoint", async () => {
  const result = await checkRpc(["primary"], { fetchImpl: healthyFetch("primary") });
  assert.equal(result.endpoint, "primary");
  assert.equal(result.chainId, "0x1");
  assert.equal(result.latestBlock, "0x123456");
  assert.equal(result.failures.length, 0);
});

test("uses the backup when the primary returns an HTTP error", async () => {
  const fetchImpl = async (url, init) => {
    if (url === "primary") return new Response("unavailable", { status: 503 });
    return healthyFetch(url)(url, init);
  };
  const result = await checkRpc(["primary", "backup"], { fetchImpl });
  assert.equal(result.endpoint, "backup");
  assert.equal(result.failures[0].reason, "HTTP 503");
});

test("uses the backup after a timeout-like network error", async () => {
  const fetchImpl = async (url, init) => {
    if (url === "primary") throw new Error("simulated timeout");
    return healthyFetch(url)(url, init);
  };
  const result = await checkRpc(["primary", "backup"], { fetchImpl });
  assert.equal(result.endpoint, "backup");
  assert.match(result.failures[0].reason, /timeout/);
});

test("uses the backup when the primary returns malformed JSON-RPC data", async () => {
  const fetchImpl = async (url, init) => {
    const request = JSON.parse(init.body);
    if (url === "primary") return rpcResponse("0x1", 999);
    return healthyFetch(url)(url, init);
  };
  const result = await checkRpc(["primary", "backup"], { fetchImpl });
  assert.equal(result.endpoint, "backup");
  assert.equal(result.failures[0].reason, "Invalid JSON-RPC response");
});

test("fails with a clear aggregate error when every endpoint is down", async () => {
  await assert.rejects(
    checkRpc(["primary"], { fetchImpl: async () => new Response("down", { status: 503 }) }),
    /All RPC endpoints failed/,
  );
});
