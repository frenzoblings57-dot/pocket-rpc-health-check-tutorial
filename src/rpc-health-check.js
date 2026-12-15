export async function checkRpcEndpoint(
  endpoint,
  {
    method = 'eth_blockNumber',
    params = [],
    timeoutMs = 5_000,
    fetchImpl = globalThis.fetch,
  } = {},
) {
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', method, params, id: 1 }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Response was not valid JSON');
  }

  if (!payload || payload.jsonrpc !== '2.0' || payload.id !== 1) {
    throw new Error('Response did not match the JSON-RPC request');
  }

  if (payload.error) {
    const code = Number.isInteger(payload.error.code) ? ` ${payload.error.code}` : '';
    const message = typeof payload.error.message === 'string'
      ? payload.error.message
      : 'Unknown RPC error';
    throw new Error(`RPC error${code}: ${message}`);
  }

  if (!Object.hasOwn(payload, 'result')) {
    throw new Error('JSON-RPC response did not include a result');
  }

  return payload.result;
}

export async function checkWithFallback({
  primaryUrl,
  fallbackUrl,
  method = 'eth_blockNumber',
  params = [],
  timeoutMs = 5_000,
  fetchImpl = globalThis.fetch,
}) {
  const attempts = [];
  const endpoints = [
    { role: 'primary', url: primaryUrl },
    { role: 'backup', url: fallbackUrl },
  ];

  for (const endpoint of endpoints) {
    try {
      const result = await checkRpcEndpoint(endpoint.url, {
        method,
        params,
        timeoutMs,
        fetchImpl,
      });
      attempts.push({ role: endpoint.role, ok: true });
      return {
        ok: true,
        role: endpoint.role,
        method,
        result,
        usedFallback: endpoint.role === 'backup',
        attempts,
      };
    } catch (error) {
      attempts.push({
        role: endpoint.role,
        ok: false,
        error: error instanceof Error ? error.message : 'Unknown request error',
      });
    }
  }

  return { ok: false, method, usedFallback: false, attempts };
}
