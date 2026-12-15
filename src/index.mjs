import { checkRpc } from "./rpc-health-check.mjs";

const endpoints = [
  process.env.POCKET_RPC_URL || "https://eth.api.pocket.network",
  process.env.POCKET_RPC_BACKUP,
].filter(Boolean);

try {
  const result = await checkRpc(endpoints);
  console.log("Pocket RPC health check: OK");
  console.log(`Endpoint: ${result.endpoint}`);
  console.log(`Ethereum chain ID: ${result.chainId}`);
  console.log(`Latest block: ${result.latestBlock}`);
  for (const failure of result.failures) {
    console.log(`Fallback used after ${failure.endpoint}: ${failure.reason}`);
  }
} catch (error) {
  console.error(`Pocket RPC health check: FAILED — ${error.message}`);
  process.exitCode = 1;
}
