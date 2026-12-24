$ErrorActionPreference = 'Stop'
pnpm check
pnpm package:win
Write-Host 'Installer written to release\'
