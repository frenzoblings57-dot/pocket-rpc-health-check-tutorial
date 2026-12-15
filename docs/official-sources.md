# Official Pocket source notes

Sources were checked on 2026-12-15. Use the linked Pocket pages as the authority for endpoint details; the live RPC result in `../evidence/live-check.txt` is a captured sample and changes over time.

- [Pocket API Portal](https://docs.pocket.network/foundation/api-portal/): public portal endpoints follow `https://{chain-slug}.api.pocket.network`; Ethereum uses `https://eth.api.pocket.network`. The page provides a JSON-RPC `eth_blockNumber` POST example and says public access does not require an API key.
- [Supported Chains](https://docs.pocket.network/developers/supported-chains/): confirms the Ethereum `eth` slug and endpoint, with an example JSON-RPC POST request. The page lists public networks and testnets.
- [Integration Examples](https://docs.pocket.network/developers/integration-examples/): documents Pocket endpoints as standard JSON-RPC and shows Ethereum examples, plus a resilience pattern using a primary and backup provider.

The tutorial's own live check sends read-only `eth_chainId` and `eth_blockNumber` calls. It does not infer that the public endpoint provides an uptime guarantee. Backup failures in the test suite are simulated locally and are not reports of Pocket outages.
