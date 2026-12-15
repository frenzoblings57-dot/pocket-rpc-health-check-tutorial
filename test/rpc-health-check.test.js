import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRpcEndpoint, checkWithFallback } from '../src/rpc-health-check.js';

const endpoint = 'https://rpc.example.test';
const jsonResponse = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json' },
});
const successPayload = { jsonrpc: '2.0', id: 1, result: '0x1234' };

function makeFetch(responses) {
  const requested = [];
  const fetchImpl = async (url, options) => {
    requested.push({ url, options });
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return next;
  };
  return { fetchImpl, requested };
}

test('sends a read-only JSON-RPC request and returns its result', async () => {
  const { fetchImpl, requested } = makeFetch([jsonResponse(successPayload)]);
  const result = await checkRpcEndpoint(endpoint, { fetchImpl });

  assert.equal(result, '0x1234');
  assert.equal(requested[0].options.method, 'POST');
  assert.deepEqual(JSON.parse(requested[0].options.body), {
    jsonrpc: '2.0', method: 'eth_blockNumber', params: [], id: 1,
  });
  assert.equal(requested[0].options.signal instanceof AbortSignal, true);
});

test('rejects non-success HTTP responses', async () => {
  const { fetchImpl } = makeFetch([new Response('unavailable', { status: 503 })]);
  await assert.rejects(checkRpcEndpoint(endpoint, { fetchImpl }), /HTTP 503/);
});

test('rejects JSON-RPC error objects', async () => {
  const { fetchImpl } = makeFetch([jsonResponse({
    jsonrpc: '2.0', id: 1, error: { code: -32601, message: 'Method not found' },
  })]);
  await assert.rejects(checkRpcEndpoint(endpoint, { fetchImpl }), /RPC error -32601: Method not found/);
});

test('rejects malformed JSON and mismatched response ids', async () => {
  const malformedFetch = async () => new Response('{broken', { status: 200 });
  await assert.rejects(checkRpcEndpoint(endpoint, { fetchImpl: malformedFetch }), /valid JSON/);

  const mismatchFetch = async () => jsonResponse({ ...successPayload, id: 9 });
  await assert.rejects(checkRpcEndpoint(endpoint, { fetchImpl: mismatchFetch }), /did not match/);
});

test('reports timeout errors from fetch', async () => {
  const timeout = new DOMException('The operation was aborted due to timeout', 'TimeoutError');
  const { fetchImpl } = makeFetch([timeout]);
  const report = await checkWithFallback({
    primaryUrl: endpoint,
    fallbackUrl: 'https://backup.example.test',
    fetchImpl,
  });

  assert.equal(report.ok, false);
  assert.match(report.attempts[0].error, /timeout/i);
  assert.equal(report.attempts[1].role, 'backup');
});

test('uses the backup when the primary request fails', async () => {
  const { fetchImpl, requested } = makeFetch([
    new Error('network unavailable'),
    jsonResponse(successPayload),
  ]);
  const report = await checkWithFallback({
    primaryUrl: 'https://primary.example.test',
    fallbackUrl: 'https://backup.example.test',
    fetchImpl,
  });

  assert.equal(report.ok, true);
  assert.equal(report.role, 'backup');
  assert.equal(report.usedFallback, true);
  assert.equal(report.result, '0x1234');
  assert.deepEqual(requested.map(({ url }) => url), [
    'https://primary.example.test', 'https://backup.example.test',
  ]);
});

test('does not call the backup when the primary succeeds', async () => {
  const { fetchImpl, requested } = makeFetch([jsonResponse(successPayload)]);
  const report = await checkWithFallback({
    primaryUrl: 'https://primary.example.test',
    fallbackUrl: 'https://backup.example.test',
    fetchImpl,
  });

  assert.equal(report.ok, true);
  assert.equal(report.role, 'primary');
  assert.equal(report.usedFallback, false);
  assert.equal(requested.length, 1);
});

test('reports both failures without throwing', async () => {
  const { fetchImpl } = makeFetch([new Error('offline'), new Error('offline')]);
  const report = await checkWithFallback({
    primaryUrl: 'https://primary.example.test',
    fallbackUrl: 'https://backup.example.test',
    fetchImpl,
  });

  assert.equal(report.ok, false);
  assert.deepEqual(report.attempts.map(({ ok }) => ok), [false, false]);
});
