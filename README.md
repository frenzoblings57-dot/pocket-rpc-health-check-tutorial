# Pocket RPC health check and fallback

[![Tests](https://github.com/frenzoblings57-dot/pocket-rpc-health-check-tutorial/actions/workflows/test.yml/badge.svg)](https://github.com/frenzoblings57-dot/pocket-rpc-health-check-tutorial/actions/workflows/test.yml)

Build a small Node.js program that sends a read-only Ethereum JSON-RPC request to Pocket’s public endpoint. If Pocket does not answer, it tries a second public Ethereum endpoint. Automated tests simulate every response, so the test suite does not need an internet connection.

![Passing automated tests](screenshots/tests-pass.png)

![Health check using the primary or backup endpoint](screenshots/health-check.png)

## What you will build

The program calls `eth_blockNumber`, a read-only Ethereum JSON-RPC method. The primary URL is Pocket’s public Ethereum endpoint. The backup is PublicNode’s public Ethereum endpoint, which serves the same network. If both fail, the program exits with an error status.

This is a connectivity check, not a guarantee that every RPC method or historical query will work. Public endpoints can apply fair-use limits or experience interruptions. The program does not create wallets, sign messages, send transactions, stake tokens, or need API keys.

## Requirements

Install Node.js 20 or later. The project uses Node’s built-in fetch API and test runner, so it has no third-party packages to install.

Check your versions:

```bash
node --version
npm --version
```

## Run the automated tests

Clone the public repository and change into its directory:

```bash
git clone https://github.com/frenzoblings57-dot/pocket-rpc-health-check-tutorial.git
cd pocket-rpc-health-check-tutorial
```

The repository is published at `https://github.com/frenzoblings57-dot/pocket-rpc-health-check-tutorial`.

Run the tests:

```bash
npm test
```

The tests use fake fetch responses. They cover a successful JSON-RPC result, an HTTP error, a JSON-RPC error, malformed JSON, a timeout, primary-to-backup fallback, and the case where the primary succeeds. They do not contact a live RPC server.

A passing test run ends with output like this:

```text
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

The test runner’s timing lines vary from run to run.

## Run the live health check

Run the program with the default endpoints:

```bash
npm start
```

A successful primary request prints output like this:

```text
Pocket RPC health check (read-only)
OK  Pocket primary responded to eth_blockNumber
Latest block: 0x...
```

The block number changes as Ethereum produces blocks. If the primary endpoint fails and the backup answers, the program reports an error for the primary, then confirms that the Ethereum backup responded. A live check needs internet access and sends one read-only request to each endpoint it tries.

### Successful live request through Pocket

This captured request received an `eth_blockNumber` response from Pocket’s public Ethereum endpoint. The [timestamped transcript](evidence/live-check.txt) records the UTC capture time and result. This live request is separate from the simulated tests above.

![Successful read-only eth_blockNumber request through Pocket public RPC](screenshots/pocket-live-check.png)

## Choose different endpoint URLs

The defaults are `https://eth.api.pocket.network` and `https://ethereum-rpc.publicnode.com`. Pocket lists its public endpoints in the [Pocket public endpoint directory](https://api.pocket.network/). Its [Ethereum endpoint documentation](https://api.pocket.network/docs/eth.html) identifies Ethereum Mainnet and documents a free public endpoint. PublicNode lists its Ethereum JSON-RPC URL and a matching `eth_blockNumber` request on its [Ethereum RPC page](https://ethereum.publicnode.com/).

To use another pair of Ethereum Mainnet endpoints, set these environment variables before running the program.

macOS or Linux:

```bash
export POCKET_RPC_PRIMARY_URL="https://eth.api.pocket.network"
export POCKET_RPC_BACKUP_URL="https://ethereum-rpc.publicnode.com"
export POCKET_RPC_TIMEOUT_MS="5000"
npm start
```

PowerShell:

```powershell
$env:POCKET_RPC_PRIMARY_URL = "https://eth.api.pocket.network"
$env:POCKET_RPC_BACKUP_URL = "https://ethereum-rpc.publicnode.com"
$env:POCKET_RPC_TIMEOUT_MS = "5000"
npm start
```

Keep the primary and backup on the same chain. A `eth_blockNumber` response confirms that an endpoint answered; it does not verify the chain ID. Use trusted URLs and do not commit private endpoint URLs or tokens. The sample defaults do not require secrets.

## How the code works

`src/rpc-health-check.js` sends a JSON-RPC 2.0 POST request. It adds a timeout with `AbortSignal.timeout`, checks the HTTP status, parses the JSON body, and rejects malformed or error responses. `checkWithFallback` tries the backup only after the primary request fails.

`src/cli.js` reads endpoint URLs and timeout values from environment variables. It prints endpoint labels rather than full URLs, which helps avoid exposing credentials if you later configure a private endpoint. It exits with status code `1` if neither endpoint answers.

`test/rpc-health-check.test.js` injects simulated fetch responses. The tests run the same request and fallback logic without network calls. `.github/workflows/test.yml` runs `npm test` on pushes and pull requests.

## Common errors

- **`node` or `npm` is not recognized:** Install Node.js 20 or later, then open a new terminal and run `node --version` again.
- **`HTTP 429` or `HTTP 503`:** The endpoint is rate-limiting requests or is temporarily unavailable. Wait and try again, or use another endpoint for the same chain.
- **`Request timed out`:** The endpoint did not answer before the configured timeout. Increase `POCKET_RPC_TIMEOUT_MS` or try a different URL.
- **Both endpoints fail:** Check internet access, URL spelling, and whether both providers are available. The live check needs access to both public endpoints.
- **`Response did not match the JSON-RPC request`:** The server returned a response with an unexpected JSON-RPC version or request ID. Confirm that the URL is a JSON-RPC endpoint for Ethereum Mainnet.
- **The tests fail after editing:** Run `npm test` and read the first failing test. You do not need a working internet connection to run the test suite.

## Official references

- [Pocket public RPC information](https://pocket.network/support-public-rpc/)
- [Pocket public endpoint directory](https://api.pocket.network/)
- [Pocket Ethereum endpoint documentation](https://api.pocket.network/docs/eth.html)
- [PublicNode Ethereum RPC documentation](https://ethereum.publicnode.com/)
