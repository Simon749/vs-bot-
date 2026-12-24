# Runs the full verification sequence and stops at the first failure.
$ErrorActionPreference = 'Stop'
pnpm typecheck
pnpm test
pnpm build
Write-Host 'All checks passed.'
