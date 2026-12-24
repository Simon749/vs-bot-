# First-time setup for HumanCode Studio (Windows PowerShell).
# Stops at the first failure. Nothing is skipped silently.
$ErrorActionPreference = 'Stop'

function Require-Command($name, $hint) {
  if (-not (Get-Command $name -ErrorAction SilentlyContinue)) {
    throw "$name was not found. $hint"
  }
}

Write-Host '1/4 Checking Node.js...'
Require-Command node 'Install Node.js 24 LTS from https://nodejs.org'
$nodeMajor = (node -p 'process.versions.node.split(".")[0]')
if ([int]$nodeMajor -ne 24) { throw "Node.js 24 is required. Found major version $nodeMajor." }

Write-Host '2/4 Enabling pnpm through Corepack...'
Require-Command corepack 'Corepack ships with Node.js 24. Reinstall Node.js if missing.'
corepack enable
corepack prepare pnpm@latest --activate
Require-Command pnpm 'pnpm did not activate. Re-run this script.'

Write-Host '3/4 Installing dependencies...'
pnpm install

Write-Host '4/4 Running typecheck and tests...'
pnpm typecheck
pnpm test

Write-Host 'Setup complete. Start the app with: pnpm dev'
