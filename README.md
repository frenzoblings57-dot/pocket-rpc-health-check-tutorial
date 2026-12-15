# Pocket RPC health check and fallback

[![Tests](https://github.com/frenzoblings57-dot/pocket-rpc-health-check-tutorial/actions/workflows/test.yml/badge.svg)](https://github.com/frenzoblings57-dot/pocket-rpc-health-check-tutorial/actions/workflows/test.yml)

A small, dependency-free Node.js example that checks Pocket's public Ethereum RPC endpoint with two read-only JSON-RPC calls: `eth_chainId` and `eth_blockNumber`. If the primary endpoint fails, it tries an optional backup URL.

This example does not create a wallet, send a transaction, stake, use an API key, or make a paid request. The automated failure tests use simulated responses; they are not evidence of live Pocket outages.

## What you need

- Node.js 20 or newer. The project was run with Node.js 22 and CI tests Node.js 20 and 22.
- Git, if you want to clone the repository.
- Internet access only for the optional live RPC check. The automated tests run offline.

The program uses Node's built-in `fetch`, `Response`, and test runner. It has no third-party npm dependencies, so there is no `npm install` step.

## Get the project and run the tests

```bash
git clone https://github.com/frenzoblings57-dot/pocket-rpc-health-check-tutorial.git
cd pocket-rpc-health-check-tutorial
node --version
npm test
```

The test command should report five passing tests. They cover a healthy response, an HTTP error, a timeout-like network error, an invalid JSON-RPC response ID, and all endpoints failing. Tests use simulated responses, so results are repeatable and do not depend on Pocket availability.

## Run the live, read-only check

```bash
npm start
```

By default, the program queries Pocket's public Ethereum endpoint, `https://eth.api.pocket.network`. It sends `eth_chainId` and `eth_blockNumber`, validates each JSON-RPC response, and prints the responding endpoint and results.

A successful run looks like this; the latest block value changes over time:

```text
Pocket RPC health check: OK
Endpoint: https://eth.api.pocket.network
Ethereum chain ID: 0x1
Latest block: 0x19664e3
```

The recorded successful live check in [`evidence/live-check.txt`](evidence/live-check.txt) was captured at `2026-12-15T04:55:36Z`. The chain ID was `0x1`; the block number is a time-specific sample, not a fixed expected value.

## Configure the primary and backup endpoints

You can override the primary endpoint with `POCKET_RPC_URL` and optionally set `POCKET_RPC_BACKUP`. The backup should serve the same chain and support the same JSON-RPC methods.

macOS/Linux:

```bash
POCKET_RPC_URL=https://eth.api.pocket.network \
POCKET_RPC_BACKUP=https://your-authorized-backup.example \
npm start
```

PowerShell:

```powershell
$env:POCKET_RPC_URL = "https://eth.api.pocket.network"
$env:POCKET_RPC_BACKUP = "https://your-authorized-backup.example"
npm start
```

Replace the placeholder with an endpoint you are allowed to use. Do not commit private endpoint URLs or credentials to a public repository. The public Pocket endpoint used by this sample does not require an API key.

## How fallback works

`src/rpc-health-check.mjs` tries the configured endpoints in order. For each endpoint, it requests the chain ID and latest block. It returns the first endpoint that provides valid JSON-RPC responses. If an endpoint fails, the function records the error and tries the next one. If every endpoint fails, it throws an `AggregateError` with the endpoint failures.

The timeout defaults to five seconds. A backup is only useful if it supports the same chain and request methods. This sample does not claim an uptime guarantee or automatically discover backup providers.

## Expected errors and troubleshooting

- **`HTTP 503` or another HTTP error:** the endpoint returned an unsuccessful status. Check the URL and network connection, or configure a suitable backup.
- **`Invalid JSON-RPC response`:** the response version, request ID, or result did not match the expected JSON-RPC response. Confirm that the endpoint supports the requested method.
- **`All RPC endpoints failed`:** every configured endpoint failed. Check endpoint URLs and connectivity. The local tests simulate this case; they do not indicate a live outage.
- **No fallback attempt:** set `POCKET_RPC_BACKUP` in the same shell where you run `npm start`.

## GitHub Actions

The workflow in [`.github/workflows/test.yml`](.github/workflows/test.yml) runs `npm test` for Node.js 20 and 22 on pushes, pull requests, and manual runs. It uses simulated responses and does not send requests to Pocket, so CI remains repeatable and does not need secrets.

## Recorded evidence and walkthrough

- [Successful live check transcript](evidence/live-check.txt) — current read-only Pocket response with capture time.
- [Test run transcript](evidence/tests.txt) — output from the local automated suite.
- The images below are terminal-style renderings of the recorded command outputs. The exact transcripts are also included as text files above; these are not screenshots of a Windows or WSL desktop.
- [Pocket RPC health-check walkthrough video](media/pocket-rpc-health-check.mp4) — 16:9 narrated walkthrough. Test failures are identified as simulated.

### Successful live request

![Terminal-style capture of the successful live Pocket RPC check](docs/screenshots/live-check.png)

### Simulated test results

![Terminal-style capture of five passing local tests](docs/screenshots/simulated-tests.png)

## Official Pocket references

- [API Portal](https://docs.pocket.network/foundation/api-portal/) — public endpoint format and JSON-RPC usage.
- [Supported Chains](https://docs.pocket.network/developers/supported-chains/) — current endpoint list, including Ethereum.
- [Integration Examples](https://docs.pocket.network/developers/integration-examples/) — JSON-RPC and fallback examples.

See [`docs/official-sources.md`](docs/official-sources.md) for the specific facts used from these pages and the verification date.
