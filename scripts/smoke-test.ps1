#Requires -Version 5.1
<#
.SYNOPSIS
  HC-010 Windows smoke test. Runs automated checks, walks through the manual checks,
  and writes a dated evidence report to docs/evidence/.

.DESCRIPTION
  Automated checks run first. Then you run `pnpm dev` in a second terminal and answer
  Y or N for each manual line. A line that is not confirmed Y is a FAIL.
  Exit code 0 means every line passed.

.PARAMETER TestFolder
  Folder that must be byte-identical before and after you use the app (HC-012).
  Defaults to samples\demo-portfolio. Use a copy if you want to be safe.

.PARAMETER Package
  Also run `pnpm package:win` and the packaged-build checks.
#>
param(
  [string]$TestFolder = (Join-Path $PSScriptRoot '..\samples\demo-portfolio'),
  [switch]$Package
)

$ErrorActionPreference = 'Continue'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $root

$script:results = New-Object System.Collections.Generic.List[object]

function Add-Result {
  param([string]$Id, [string]$Text, [bool]$Pass, [string]$Detail)
  $script:results.Add([pscustomobject]@{ Id = $Id; Text = $Text; Pass = $Pass; Detail = $Detail }) | Out-Null
  $mark = if ($Pass) { 'PASS' } else { 'FAIL' }
  Write-Host ("[{0}] {1} {2} - {3}" -f $mark, $Id, $Text, $Detail)
}

function Invoke-Check {
  param([string]$Id, [string]$Text, [string]$Command)
  Write-Host ""
  Write-Host ">> $Id  $Text" -ForegroundColor Cyan
  $output = Invoke-Expression "$Command 2>&1" | Out-String
  $code = $LASTEXITCODE
  $tail = (($output.Trim() -split "`r?`n") | Select-Object -Last 2) -join ' | '
  if ($code -eq 0) {
    Add-Result $Id $Text $true "exit 0"
  } else {
    Add-Result $Id $Text $false "exit $code : $tail"
  }
  return $output
}

function Confirm-Manual {
  param([string]$Id, [string]$Text)
  while ($true) {
    $answer = (Read-Host "  $Id  $Text   [Y/N]").Trim().ToUpper()
    if ($answer -eq 'Y') { Add-Result $Id $Text $true 'confirmed by tester'; return }
    if ($answer -eq 'N') { Add-Result $Id $Text $false 'tester reported failure'; return }
  }
}

function Get-FolderSnapshot {
  param([string]$Path)
  Get-ChildItem -LiteralPath $Path -Recurse -File | Sort-Object FullName | ForEach-Object {
    $rel = $_.FullName.Substring((Resolve-Path $Path).Path.Length)
    '{0}|{1}' -f $rel, (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash
  }
}

Write-Host "HC-010 smoke test - $root" -ForegroundColor Green
$tester = Read-Host 'Tester initials'
$osInfo = Get-CimInstance Win32_OperatingSystem
$windowsBuild = "$($osInfo.Caption) build $($osInfo.BuildNumber)"

# ---- Automated checks -------------------------------------------------------
$nodeVersion = (node -p "process.versions.node") 2>&1 | Out-String
$nodeVersion = $nodeVersion.Trim()
Add-Result 'S-01' 'node --version prints 24.x' ($nodeVersion -match '^24\.') "node $nodeVersion"

Invoke-Check 'S-02' 'pnpm available' 'pnpm --version' | Out-Null

Invoke-Check 'S-03' 'pnpm install --frozen-lockfile' 'pnpm install --frozen-lockfile' | Out-Null
$lockExists = Test-Path (Join-Path $root 'pnpm-lock.yaml')
Add-Result 'S-03b' 'pnpm-lock.yaml present' $lockExists $(if ($lockExists) { 'found' } else { 'missing' })

Invoke-Check 'S-04' 'pnpm typecheck' 'pnpm typecheck' | Out-Null

$testOut = Invoke-Check 'S-05' 'pnpm test' 'pnpm test'
# Strip terminal colour codes first, so the summary line can be matched.
$plain = $testOut -replace '\x1b\[[0-9;]*[A-Za-z]', ''
$count = if ($plain -match 'Tests\s+(\d+)\s+passed') { $Matches[1] } else { 'unknown' }
Add-Result 'S-05b' 'pnpm test reports a count' ($count -ne 'unknown') "$count tests passed"

Invoke-Check 'S-06' 'pnpm build' 'pnpm build' | Out-Null

if ($Package) {
  Invoke-Check 'S-07' 'pnpm package:win' 'pnpm package:win' | Out-Null
}

# ---- Manual app session -----------------------------------------------------
Write-Host ""
Write-Host "Manual checks. In a second terminal, run:  pnpm dev" -ForegroundColor Yellow
Write-Host "Snapshotting test folder: $TestFolder" -ForegroundColor Yellow
$before = Get-FolderSnapshot -Path $TestFolder
Read-Host 'Press Enter once the app is open and you are ready to start the manual checks'

Confirm-Manual 'M-01' 'Window opens within 30 seconds'
Confirm-Manual 'M-02' 'Dashboard shows version, platform, and "Packaged: no (development)"'
Confirm-Manual 'M-03' 'No errors in the DevTools console (Ctrl+Shift+I)'
Confirm-Manual 'M-04' 'DevTools: typeof require and typeof process are both "undefined"'
Confirm-Manual 'M-05' 'Projects > Add project folder opens the native folder picker'
Confirm-Manual 'M-06' 'Cancelling the picker changes nothing and shows no error'
Confirm-Manual 'M-07' 'Choosing a folder adds it to the list'
Confirm-Manual 'M-08' 'Choosing a drive root (e.g. C:\) shows a clear error and does not add it'
Confirm-Manual 'M-09' 'Choosing your user profile folder shows a clear error and does not add it'
Confirm-Manual 'M-10' 'Removing a project removes it from the list'
Confirm-Manual 'M-11' 'Closing and reopening the app keeps the project list and settings (restart now)'
Confirm-Manual 'M-12' 'Typing Studio: Characters per minute 450 is rejected with a message; stored value unchanged'

Read-Host 'Close the app completely, then press Enter'

# ---- Post-session checks ----------------------------------------------------
$after = Get-FolderSnapshot -Path $TestFolder
$same = ($before -join "`n") -eq ($after -join "`n")
Add-Result 'S-08' 'Test folder unchanged by app use (HC-012)' $same $(if ($same) { "$($after.Count) files identical" } else { 'contents differ' })

# Electron's userData folder: 'humancode-studio' (package name, dev build) or 'HumanCode Studio' (product name).
$dataDir = @('humancode-studio', 'HumanCode Studio') |
  ForEach-Object { Join-Path $env:APPDATA $_ } |
  Where-Object { (Test-Path (Join-Path $_ 'state.json')) -or (Test-Path (Join-Path $_ 'logs\app.log')) } |
  Select-Object -First 1
if (-not $dataDir) { $dataDir = Join-Path $env:APPDATA 'humancode-studio' }
$logFile = Join-Path (Join-Path $dataDir 'logs') 'app.log'
$stateFile = Join-Path $dataDir 'state.json'
$logExists = Test-Path $logFile
Add-Result 'S-09' 'app.log exists' $logExists $logFile

if ($logExists) {
  $badLines = 0
  $leaky = 0
  $lines = Get-Content -LiteralPath $logFile
  foreach ($line in $lines) {
    if ([string]::IsNullOrWhiteSpace($line)) { continue }
    try {
      $obj = $line | ConvertFrom-Json
      if ($obj.PSObject.Properties.Name -contains 'content' -or $obj.PSObject.Properties.Name -contains 'source') { $leaky++ }
    } catch { $badLines++ }
  }
  Add-Result 'S-10' 'app.log lines are JSON' ($badLines -eq 0) "$($lines.Count) lines, $badLines unparseable"
  Add-Result 'S-11' 'app.log has no file-content fields' ($leaky -eq 0) "$leaky lines with content/source fields"
}

Add-Result 'S-12' 'state.json written' (Test-Path $stateFile) $stateFile

# ---- Packaged build ---------------------------------------------------------
if ($Package) {
  Write-Host ""
  Write-Host "Packaged build: run the installer from release\ and install it to a chosen folder." -ForegroundColor Yellow
  Confirm-Manual 'P-01' 'Installer runs and installs to a chosen folder'
  Confirm-Manual 'P-02' 'Installed app opens and the dashboard is visible (not blank)'
  Confirm-Manual 'P-03' 'DevTools shows no Content-Security-Policy violations (or record the error below)'
}

# ---- Report -----------------------------------------------------------------
$failed = @($script:results | Where-Object { -not $_.Pass })
$date = Get-Date -Format 'yyyy-MM-dd'
$reportDir = Join-Path $root 'docs\evidence'
New-Item -ItemType Directory -Force -Path $reportDir | Out-Null
$reportPath = Join-Path $reportDir ("HC-010-{0}.md" -f $date)

$md = New-Object System.Text.StringBuilder
[void]$md.AppendLine("# HC-010 Windows smoke test - $date")
[void]$md.AppendLine("")
[void]$md.AppendLine("- Tester: $tester")
[void]$md.AppendLine("- Date: $date")
[void]$md.AppendLine("- Windows: $windowsBuild")
[void]$md.AppendLine("- Packaged checks run: $($Package.IsPresent)")
[void]$md.AppendLine("")
[void]$md.AppendLine("| ID | Check | Result | Detail |")
[void]$md.AppendLine("|---|---|---|---|")
foreach ($r in $script:results) {
  $res = if ($r.Pass) { 'PASS' } else { 'FAIL' }
  [void]$md.AppendLine("| $($r.Id) | $($r.Text) | $res | $($r.Detail -replace '\|', '/') |")
}
[void]$md.AppendLine("")
$verdict = if ($failed.Count -eq 0) { 'PASS - HC-010 can be marked DONE' } else { "FAIL - $($failed.Count) line(s) failed; HC-010 stays open" }
[void]$md.AppendLine("**Verdict:** $verdict")
Set-Content -LiteralPath $reportPath -Value $md.ToString() -Encoding UTF8

Write-Host ""
Write-Host "Report written: $reportPath" -ForegroundColor Green
Write-Host "Verdict: $verdict" -ForegroundColor $(if ($failed.Count -eq 0) { 'Green' } else { 'Red' })
exit $(if ($failed.Count -eq 0) { 0 } else { 1 })
