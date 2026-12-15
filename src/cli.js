import { checkWithFallback } from './rpc-health-check.js';

const primaryUrl = process.env.POCKET_RPC_PRIMARY_URL
  ?? 'https://eth.api.pocket.network';
const fallbackUrl = process.env.POCKET_RPC_BACKUP_URL
  ?? 'https://ethereum-rpc.publicnode.com';
const timeoutMs = Number(process.env.POCKET_RPC_TIMEOUT_MS ?? 5_000);

function label(role) {
  return role === 'primary' ? 'Pocket primary' : 'Ethereum backup';
}

const report = await checkWithFallback({
  primaryUrl,
  fallbackUrl,
  timeoutMs,
});

console.log('Pocket RPC health check (read-only)');
for (const attempt of report.attempts) {
  if (attempt.ok) {
    console.log(`OK  ${label(attempt.role)} responded to ${report.method}`);
  } else {
    console.log(`ERR ${label(attempt.role)}: ${attempt.error}`);
  }
}

if (report.ok) {
  console.log(`Latest block: ${report.result}`);
  if (report.usedFallback) {
    console.log('The backup endpoint answered after the Pocket endpoint failed.');
  }
} else {
  console.error('Both endpoints failed. Check your connection and endpoint settings.');
  process.exitCode = 1;
}
