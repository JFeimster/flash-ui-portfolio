param(
  [Parameter(Mandatory=$true)][string]$Title,
  [string]$CommitMessage = "",
  [string]$Body = "",
  [string[]]$Paths = @(),
  [switch]$RunLocalTests
)
$ErrorActionPreference = 'Stop'
if (-not $CommitMessage) { $CommitMessage = $Title }
function Invoke-Checked([string]$Name,[string[]]$CommandArguments) {
  & $Name @CommandArguments
  if ($LASTEXITCODE -ne 0) { throw "$Name failed ($LASTEXITCODE): $($CommandArguments -join ' ')" }
}
function Git-Lines([string[]]$GitArguments) {
  $lines = @(& git @GitArguments)
  if ($LASTEXITCODE -ne 0) { throw "Git inspection failed: $($GitArguments -join ' ')" }
  return @($lines | Where-Object { $_ -and $_.Trim() })
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js is required for release classification.' }
$remote = @(Git-Lines @('remote','get-url','origin'))[0]
if ($remote -notmatch '(^|[:/])JFeimster/flash-ui-portfolio(?:\.git)?$') { throw 'Wrong Git remote; expected JFeimster/flash-ui-portfolio.' }
$branch = @(Git-Lines @('branch','--show-current'))[0]
if (-not $branch) { throw 'Detached HEAD; select a branch before shipping.' }
Invoke-Checked 'git' @('fetch','--quiet','origin','main')
$base = @(Git-Lines @('rev-parse','origin/main'))[0]
$head = @(Git-Lines @('rev-parse','HEAD'))[0]
if ($branch -eq 'main') {
  if ($head -ne $base) { throw 'Local main does not match origin/main. Reconcile changes before shipping.' }
} else {
  & git merge-base --is-ancestor origin/main HEAD
  if ($LASTEXITCODE -ne 0) { throw 'Branch does not contain latest origin/main; reconcile first. No remote mutation attempted.' }
}
$preStaged = @(Git-Lines @('diff','--cached','--name-only'))
if ($preStaged.Count -gt 0) { throw 'Pre-staged changes detected; unstage or inspect them before using this script.' }
$dirty = @(Git-Lines @('status','--porcelain'))
if ($dirty.Count -gt 0) {
  if (-not $Paths -or $Paths.Count -eq 0) { throw 'Specify task-owned files using -Paths; never stage the whole repo.' }
  foreach ($file in $Paths) {
    $path = $file.Replace('\','/')
    if (-not $path -or $path.StartsWith('-') -or $path.StartsWith('/') -or
      $path -match '(^|/)\.\.(/|$)' -or $path -match '[*?\[\]]' -or
      [IO.Path]::IsPathRooted($file)) {
      throw "Unsafe or ambiguous release path: $file"
    }
    if (Test-Path -LiteralPath $file -PathType Container) { throw "Specify exact files rather than directories: $file" }
    if ($path -match '(^|/)\.env($|\.)' -or $path -in @('data/site-registry.json','data/transferable-design-themes.json')) {
      throw "Protected registry or credential cannot be shipped by this script: $file"
    }
  }
  Invoke-Checked 'git' (@('add','-A','--') + $Paths)
}
$staged = @(Git-Lines @('diff','--cached','--name-only'))
$allow = @($Paths | ForEach-Object { $_.Replace('\','/') })
foreach ($file in $staged) {
  if ($file -notin $allow) { throw "Unexpected staged file: $file; no commit created." }
}
$committed = @()
if ($head -ne $base) {
  $committed = @(Git-Lines @('diff','--name-only','--diff-filter=ACMRT','origin/main...HEAD'))
}
$changed = @($committed + $staged | Sort-Object -Unique)
if ($changed.Count -eq 0) { throw 'No task changes to release.' }
$env:RELEASE_FILES = ConvertTo-Json -InputObject @($changed) -Compress
$riskJson = & node --input-type=module -e "import {classify} from './scripts/release-risk.mjs'; console.log(JSON.stringify(classify(JSON.parse(process.env.RELEASE_FILES))))"
if ($LASTEXITCODE -ne 0 -or -not $riskJson) { throw 'Release risk classification failed.' }
$risk = $riskJson | ConvertFrom-Json
$highRisk = $risk.level -in @('high','critical')
Write-Host "BETA RELEASE | $($risk.level) | $($changed.Count) task files"
Write-Host "Files: $($changed -join ', ')"
if ($RunLocalTests) {
  Invoke-Checked 'node' @('scripts/codex-check.mjs')
} else {
  Write-Host 'Focused tests deferred to GitHub Actions; no local browser/CI/deployment waiting.'
}
if ($highRisk -and $branch -eq 'main') {
  $slug = ($Title.ToLower() -replace '[^a-z0-9]+','-' -replace '(^-|-$)','')
  if ($slug.Length -gt 32) { $slug = $slug.Substring(0,32).TrimEnd('-') }
  $releaseBranch = 'batch-release-' + $slug + '-' + (Get-Date -Format 'yyyyMMddHHmmss')
  Invoke-Checked 'git' @('switch','-c',$releaseBranch)
  $branch = $releaseBranch
}
if ($staged.Count -gt 0) { Invoke-Checked 'git' @('commit','-m',$CommitMessage) }
$candidateSha = @(Git-Lines @('rev-parse','HEAD'))[0]
if ($highRisk) {
  if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'GitHub CLI is required to open a high-risk PR.' }
  Invoke-Checked 'gh' @('auth','status')
  Invoke-Checked 'git' @('push','-u','origin',$branch)
  $existing = & gh pr list --base main --head $branch --state open --json url --jq '.[0].url // ""'
  if ($LASTEXITCODE -ne 0) { throw 'Could not inspect existing PR; stop before another remote change.' }
  $prUrl = ($existing -join '').Trim()
  if (-not $prUrl) {
    if (-not $Body) { $Body = "High-risk release. Candidate: $candidateSha. CI runs independently. Requires owner/ChatGPT review and manual merge." }
    $created = & gh pr create --base main --head $branch --title $Title --body $Body
    if ($LASTEXITCODE -ne 0) { throw 'PR creation failed; verify remote state before attempting another mutation.' }
    $prUrl = ($created -join '').Trim()
  }
  if (-not $prUrl) { throw 'PR URL unavailable; inspect GitHub before any further changes.' }
  Write-Host "HANDOFF | PR: $prUrl | Candidate: $candidateSha | CI: pending | Merge: owner/ChatGPT"
} else {
  Invoke-Checked 'git' @('push','origin','HEAD:main')
  Write-Host "HANDOFF | Direct main: $candidateSha | GitHub CI: pending | Vercel: pending"
}
Write-Host 'END SESSION. Do not poll CI, dispatch release gates, merge PRs, or browse production.'
