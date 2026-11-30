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
gh auth status *> $null
if ($LASTEXITCODE -ne 0) { throw "GitHub CLI is not authenticated; stop before modifying remote state." }
git fetch --quiet origin main
if ($LASTEXITCODE -ne 0) { throw "Could not refresh origin/main; stop rather than classifying against an outdated baseline." }

$riskJson = node scripts/release-risk.mjs --json
if ($LASTEXITCODE -ne 0) { throw "Risk classification failed." }
$risk = $riskJson | ConvertFrom-Json

node scripts/codex-check.mjs
if ($LASTEXITCODE -ne 0) { throw "Focused validation failed. Codex should fix the exact failure and rerun this script." }

git add -A
git diff --cached --quiet
if ($LASTEXITCODE -eq 0) { throw "No staged changes to release." }
git commit -m $CommitMessage
if ($LASTEXITCODE -ne 0) { throw "Commit failed. No push attempted." }
git push -u origin $branch
if ($LASTEXITCODE -ne 0) { throw "Push failed. Stop and diagnose before any retry." }

if (-not $Body) {
  $candidateForBody = (git rev-parse HEAD).Trim()
  $Body = "Fast Release OS`n`nRisk: $($risk.level)`nCandidate commit: $candidateForBody`nFocused local validation: passed before PR creation; script reruns it against the verified PR head.`nBrowser suite: $($risk.browserSuite)`n`nProduction review is handed to ChatGPT after merge."
}
$existingPrOutput = gh pr list --base main --head $branch --state open --json url --jq '.[0].url // ""'
if ($LASTEXITCODE -ne 0) { throw "Could not check for an existing open PR on this branch." }
$prUrl = ($existingPrOutput -join "").Trim()
if (-not $prUrl) {
  $createOutput = gh pr create --base main --head $branch --title $Title --body $Body
  if ($LASTEXITCODE -ne 0) { throw "PR creation failed." }
  $prUrl = ($createOutput -join "").Trim()
  if (-not $prUrl) {
    $lookupOutput = gh pr view $branch --json url --jq .url
    if ($LASTEXITCODE -ne 0) { throw "PR was created but its URL could not be verified." }
    $prUrl = ($lookupOutput -join "").Trim()
  }
}
if (-not $prUrl) { throw "Open PR URL is unavailable; stop before validation or merge." }

$repo = (gh repo view --json nameWithOwner --jq .nameWithOwner).Trim()
if ($LASTEXITCODE -ne 0 -or -not $repo) { throw "Could not identify repository policy target." }
$pr = gh pr view $prUrl --json number,headRefOid --jq '{number:.number,sha:.headRefOid}' | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or -not $pr.sha) { throw "Could not verify the current PR head SHA." }
$candidateSha = $pr.sha
if ((git rev-parse HEAD).Trim() -ne $candidateSha) { throw "Local HEAD does not match the PR candidate SHA; stop before checks or merge." }
$dirtyState = git status --porcelain
if ($LASTEXITCODE -ne 0) { throw "Could not verify the working tree after PR creation." }
if (($dirtyState -join "").Trim()) { throw "Working tree changed after the candidate commit; stop before validation." }
node scripts/codex-check.mjs --base=origin/main
if ($LASTEXITCODE -ne 0) { throw "Focused validation failed against the current PR candidate." }

$gateRan = $false
function Invoke-CriticalGate {
  param([string]$Suite)
  $script:gateRan = $true
  gh workflow run critical-release.yml --ref $branch -f suite=$Suite
  if ($LASTEXITCODE -ne 0) { throw "Critical Release Gate dispatch failed." }
  $gateDeadline = (Get-Date).AddMinutes(5)
  $run = $null
  while (-not $run) {
    $runsOutput = gh run list --workflow critical-release.yml --branch $branch --limit 20 --json databaseId,headSha,status,createdAt
    if ($LASTEXITCODE -ne 0) { throw "Could not read Critical Release Gate run state." }
    $runsText = ($runsOutput -join "").Trim()
    if ($runsText) {
      $runs = @($runsText | ConvertFrom-Json)
      $run = $runs | Where-Object { $_.headSha -eq $candidateSha } | Sort-Object createdAt | Select-Object -Last 1
    }
    if ($run) { break }
    if ((Get-Date) -ge $gateDeadline) { throw "Critical Release Gate run for candidate $candidateSha was not found." }
    Start-Sleep -Seconds 5
  }
  $runId = [string]$run.databaseId
  if (-not $runId) { throw "Critical Release Gate run was not found." }
  if ($run.headSha -ne $candidateSha) { throw "Critical Release Gate run SHA $($run.headSha) does not match candidate $candidateSha." }
  gh run watch $runId --exit-status
  if ($LASTEXITCODE -ne 0) { throw "Critical Release Gate failed. Codex should inspect that exact run, repair, and rerun." }
}

if ($risk.requiresAction) { Invoke-CriticalGate -Suite $risk.browserSuite }
$requiredCheckResult = 'not evaluated'

# Read both classic branch protection and effective rules. A 404 from branch
# protection is an explicit "not protected" result; any other API failure is unknown.
$protectionJson = gh api "repos/$repo/branches/main/protection" 2>&1
$protectionExit = $LASTEXITCODE
$classic = $null
if ($protectionExit -eq 0) { $classic = $protectionJson | ConvertFrom-Json }
elseif (($protectionJson -join "`n") -notmatch 'Branch not protected \(HTTP 404\)') { throw "Branch protection policy is unavailable; refusing to infer that checks are optional: $protectionJson" }
$rulesJson = gh api "repos/$repo/rules/branches/main" 2>&1
if ($LASTEXITCODE -ne 0) { throw "Effective branch rules are unavailable; refusing to infer that checks are optional: $rulesJson" }
$rules = ConvertFrom-Json -InputObject ($rulesJson -join "") -NoEnumerate
if ($null -eq $rules) { throw "Effective branch rules returned no verifiable policy." }
$env:CLASSIC_POLICY = if ($classic) { $classic | ConvertTo-Json -Depth 30 -Compress } else { '' }
$env:RULE_POLICY = ConvertTo-Json -InputObject $rules -Depth 30 -Compress
$requiredJson = node --input-type=module -e "import {requiredNamesFromPolicy,hasUnresolvedRequiredPolicy} from './scripts/required-checks.mjs'; const rules=JSON.parse(process.env.RULE_POLICY); if(hasUnresolvedRequiredPolicy(rules)){console.error('Required workflow policy needs check-context verification');process.exit(2)} const classic=process.env.CLASSIC_POLICY ? JSON.parse(process.env.CLASSIC_POLICY) : null; console.log(JSON.stringify(requiredNamesFromPolicy({classic,rules})))"
if ($LASTEXITCODE -ne 0) { throw "Could not interpret repository check policy." }
$required = @($requiredJson | ConvertFrom-Json)
if (-not $required.Count) {
  $requiredCheckResult = 'none configured; repository policy verified'
  Write-Host "Repository policy confirms no required checks; candidate SHA and focused validation were verified."
} else {
  $deadline = (Get-Date).AddMinutes(30)
  while ($true) {
    $checkJson = gh api "repos/$repo/commits/$candidateSha/check-runs?per_page=100" 2>&1
    if ($LASTEXITCODE -ne 0) { throw "Required check results are unavailable; refusing to merge: $checkJson" }
    $checkData = $checkJson | ConvertFrom-Json
    $statusJson = gh api "repos/$repo/commits/$candidateSha/status" 2>&1
    if ($LASTEXITCODE -ne 0) { throw "Required status results are unavailable; refusing to merge: $statusJson" }
    $statusData = $statusJson | ConvertFrom-Json
    $checkRows = @($checkData.check_runs | ForEach-Object { @{name=$_.name;state=$(if ($_.status -eq 'completed') { $_.conclusion } else { 'pending' })} })
    $checkRows += @($statusData.statuses | ForEach-Object { @{name=$_.context;state=$_.state} })
    $env:REQUIRED_POLICY = @{verified=$true;required=@($required)} | ConvertTo-Json -Compress
    $env:CHECK_ROWS = ConvertTo-Json -InputObject @($checkRows) -Compress
    $decision = node --input-type=module -e "import {classifyRequiredChecks} from './scripts/required-checks.mjs'; console.log(JSON.stringify(classifyRequiredChecks({policy:JSON.parse(process.env.REQUIRED_POLICY),checks:JSON.parse(process.env.CHECK_ROWS)})))" | ConvertFrom-Json
    if ($decision.state -eq 'completed') { $requiredCheckResult = 'all configured checks completed successfully'; break }
    if ($decision.state -eq 'failed') { throw "A required GitHub check failed. Do not bypass branch protection." }
    if ($decision.state -eq 'unavailable') { throw "Required GitHub checks are unavailable. Do not bypass branch protection." }
    if ((Get-Date) -ge $deadline) { throw "Required GitHub checks remained pending past the 30-minute wait." }
    Start-Sleep -Seconds 15
  }
}
$finalPr = gh pr view $prUrl --json headRefOid --jq .headRefOid
if ($LASTEXITCODE -ne 0 -or $finalPr.Trim() -ne $candidateSha) { throw "PR head changed during validation; verify the new candidate before merging." }
# GitHub is authoritative for publication. Local checkout maintenance is
# deliberately non-blocking after an exact, confirmed remote merge.
function Get-ConfirmedMergeSha {
  param([string]$PrUrl, [string]$ExpectedHead)
  $lookup = gh pr view $PrUrl --json state,mergedAt,mergeCommit,headRefOid,baseRefName
  if ($LASTEXITCODE -ne 0) { throw "Remote merge state is unavailable. Inspect the existing PR; do not retry the merge automatically." }
  $merged = ConvertFrom-Json -InputObject ($lookup -join "")
  $sha = [string]$merged.mergeCommit.oid
  if ($merged.state -ne 'MERGED' -or -not $merged.mergedAt -or $merged.headRefOid -ne $ExpectedHead -or $merged.baseRefName -ne 'main' -or $sha -notmatch '^[a-fA-F0-9]{40}$') {
    throw "Remote publication was not confirmed for the exact validated candidate and main base. Inspect the existing PR; do not retry automatically."
  }
  return $sha
}

function Sync-LocalMainAfterMerge {
  param([string]$MergeSha, [switch]$SkipCheckout)
  try {
    git fetch --quiet origin refs/heads/main:refs/remotes/origin/main | Out-Host
    if ($LASTEXITCODE -ne 0) { return 'Warning: remote merge confirmed; origin/main refresh failed. No checkout attempted.' }
    git merge-base --is-ancestor $MergeSha refs/remotes/origin/main | Out-Host
    if ($LASTEXITCODE -ne 0) { return 'Warning: remote merge confirmed; refreshed origin/main does not establish merge ancestry. No checkout attempted.' }
    if ($SkipCheckout) { return 'origin/main refreshed; local checkout skipped following merge-command warning.' }
    $worktrees = @(git worktree list --porcelain)
    if ($LASTEXITCODE -ne 0) { return 'Warning: origin/main refreshed; worktree state unavailable. No checkout attempted.' }
    if ($worktrees -contains 'branch refs/heads/main') { return 'origin/main refreshed; main is checked out in another worktree. Local branches left untouched.' }
    $status = @(git status --porcelain)
    if ($LASTEXITCODE -ne 0) { return 'Warning: origin/main refreshed; working-tree state unavailable. No checkout attempted.' }
    if (($status -join "").Trim()) { return 'origin/main refreshed; working tree is not clean. Local branches left untouched.' }
    git show-ref --verify --quiet refs/heads/main | Out-Host
    if ($LASTEXITCODE -ne 0) { return 'origin/main refreshed; no available local main branch. Checkout skipped.' }
    git switch main | Out-Host
    if ($LASTEXITCODE -ne 0) { return 'Warning: origin/main refreshed; local main checkout failed. No force-switch attempted.' }
    git merge --ff-only refs/remotes/origin/main | Out-Host
    if ($LASTEXITCODE -ne 0) { return 'Warning: origin/main refreshed; local main could not fast-forward. No reset attempted.' }
    return 'origin/main refreshed; local main fast-forwarded.'
  } catch {
    return "Warning: remote merge confirmed; local synchronization stopped: $($_.Exception.Message)"
  }
}

$mergeCommandExit = 0
try {
  # Do not request CLI branch deletion: it can switch local worktrees.
  # The server also checks the exact validated head atomically at merge time.
  gh pr merge $prUrl --squash --match-head-commit $candidateSha
  $mergeCommandExit = $LASTEXITCODE
} catch {
  $mergeCommandExit = 1
  Write-Warning "Merge command returned an error; inspect the remote PR state without retrying."
}
$mergeSha = Get-ConfirmedMergeSha -PrUrl $prUrl -ExpectedHead $candidateSha
if ($mergeCommandExit -ne 0) {
  Write-Warning "The merge command returned an error, but GitHub confirms the exact PR merged. No merge retry or local checkout will be attempted."
}
$localSync = Sync-LocalMainAfterMerge -MergeSha $mergeSha -SkipCheckout:($mergeCommandExit -ne 0)

Write-Host ""
Write-Host "FAST RELEASE HANDOFF"
Write-Host "PR: $prUrl"
Write-Host "Merge SHA: $mergeSha"
Write-Host "Candidate SHA: $candidateSha"
Write-Host "Risk: $($risk.level)"
Write-Host "Critical gate: $gateRan"
Write-Host "Required checks: $requiredCheckResult"
Write-Host "Browser suite: $($risk.browserSuite)"
Write-Host "Remote publication: confirmed"
Write-Host "Local synchronization: $localSync"
Write-Host "Vercel: main merge triggers auto-deploy; production review intentionally handed to ChatGPT."
exit 0
