param(
  [Parameter(Mandatory=$true)][string]$Title,
  [string]$CommitMessage = "",
  [string]$Body = ""
)
$ErrorActionPreference = "Stop"
if (-not $CommitMessage) { $CommitMessage = $Title }
$branch = (git branch --show-current).Trim()
if (-not $branch -or $branch -eq "main") { throw "Run from a focused feature branch, not main." }
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw "GitHub CLI (gh) is required for automated PR/merge." }

$riskJson = node scripts/release-risk.mjs --json
if ($LASTEXITCODE -ne 0) { throw "Risk classification failed." }
$risk = $riskJson | ConvertFrom-Json

node scripts/codex-check.mjs
if ($LASTEXITCODE -ne 0) { throw "Focused validation failed. Codex should fix the exact failure and rerun this script." }

git add -A
git diff --cached --quiet
if ($LASTEXITCODE -eq 0) { throw "No staged changes to release." }
git commit -m $CommitMessage
git push -u origin $branch

if (-not $Body) {
  $Body = "Fast Release OS`n`nRisk: $($risk.level)`nFocused local validation: passed`nBrowser suite: $($risk.browserSuite)`n`nProduction review is handed to ChatGPT after merge."
}
$prUrl = (gh pr create --base main --head $branch --title $Title --body $Body).Trim()
if ($LASTEXITCODE -ne 0) { throw "PR creation failed." }

$gateRan = $false
function Invoke-CriticalGate {
  param([string]$Suite)
  $script:gateRan = $true
  gh workflow run critical-release.yml --ref $branch -f suite=$Suite
  if ($LASTEXITCODE -ne 0) { throw "Critical Release Gate dispatch failed." }
  Start-Sleep -Seconds 3
  $runId = (gh run list --workflow critical-release.yml --branch $branch --limit 1 --json databaseId --jq '.[0].databaseId').Trim()
  if (-not $runId) { throw "Critical Release Gate run was not found." }
  gh run watch $runId --exit-status
  if ($LASTEXITCODE -ne 0) { throw "Critical Release Gate failed. Codex should inspect that exact run, repair, and rerun." }
}

if ($risk.requiresAction) { Invoke-CriticalGate -Suite $risk.browserSuite }

gh pr merge $prUrl --squash --delete-branch
if ($LASTEXITCODE -ne 0 -and -not $gateRan) {
  Write-Host "Merge blocked. Running the single Critical Release Gate and retrying once."
  Invoke-CriticalGate -Suite $risk.browserSuite
  gh pr merge $prUrl --squash --delete-branch
}
if ($LASTEXITCODE -ne 0) { throw "Merge remains blocked after one deterministic gate. Report the repository blocker." }

git switch main
git pull --ff-only origin main
$mergeSha = (git rev-parse HEAD).Trim()
Write-Host ""
Write-Host "FAST RELEASE HANDOFF"
Write-Host "PR: $prUrl"
Write-Host "Merge SHA: $mergeSha"
Write-Host "Risk: $($risk.level)"
Write-Host "Critical gate: $gateRan"
Write-Host "Browser suite: $($risk.browserSuite)"
Write-Host "Vercel: main auto-deploy triggered; production review intentionally handed to ChatGPT."
