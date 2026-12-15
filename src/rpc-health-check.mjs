const RPC_REQUESTS = [
  { jsonrpc: "2.0", method: "eth_chainId", params: [], id: 1 },
  { jsonrpc: "2.0", method: "eth_blockNumber", params: [], id: 2 },
];

async function callRpc(fetchImpl, endpoint, body, timeoutMs) {
  const response = await fetchImpl(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const payload = await response.json();
  if (payload.error) {
    throw new Error(payload.error.message || "JSON-RPC error");
  }
  if (payload.jsonrpc !== "2.0" || payload.id !== body.id || typeof payload.result !== "string") {
    throw new Error("Invalid JSON-RPC response");
  }
  return payload.result;
}

export async function checkRpc(endpoints, { fetchImpl = fetch, timeoutMs = 5000 } = {}) {
  if (!Array.isArray(endpoints) || endpoints.length === 0) {
    throw new Error("Provide at least one RPC endpoint");
  }

  const failures = [];
  for (const endpoint of endpoints) {
    try {
      const [chainId, latestBlock] = await Promise.all(
        RPC_REQUESTS.map((body) => callRpc(fetchImpl, endpoint, body, timeoutMs)),
      );
      return { endpoint, chainId, latestBlock, failures };
    } catch (error) {
      failures.push({ endpoint, reason: error.message });
    }
  }

  throw new AggregateError(
    failures.map((item) => new Error(`${item.endpoint}: ${item.reason}`)),
    "All RPC endpoints failed",
  );
}
