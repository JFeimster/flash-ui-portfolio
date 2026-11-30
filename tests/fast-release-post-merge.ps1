param([Parameter(Mandatory=$true)][string]$ShipPath)
$ErrorActionPreference = 'Stop'
$tokens = $null
$parseErrors = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile($ShipPath, [ref]$tokens, [ref]$parseErrors)
if ($parseErrors.Count -gt 0) { throw ($parseErrors | Out-String) }
$definitions = @($ast.FindAll({
  param($node)
  $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and
    $node.Name -in @('Get-ConfirmedMergeSha','Sync-LocalMainAfterMerge')
}, $true))
if ($definitions.Count -ne 2) { throw 'Expected both post-merge routines.' }
foreach ($definition in $definitions) { . ([ScriptBlock]::Create($definition.Extent.Text)) }

$script:Candidate = 'a' * 40
$script:Merge = 'b' * 40
$script:PrInfo = @{
  state='MERGED'; mergedAt='2026-11-30T00:00:00Z'; mergeCommit=@{oid=$script:Merge}
  headRefOid=$script:Candidate; baseRefName='main'
}
$script:PrLookupExit = 0
$script:Mode = 'clean'
$script:Calls = [System.Collections.Generic.List[string]]::new()
function gh {
  $global:LASTEXITCODE = $script:PrLookupExit
  if (($args -join ' ') -notmatch '^pr view ') { throw 'Unexpected gh mutation in regression fixture.' }
  if ($script:PrLookupExit -eq 0) { $script:PrInfo | ConvertTo-Json -Depth 5 -Compress }
}
function git {
  $call = $args -join ' '
  $script:Calls.Add($call)
  $global:LASTEXITCODE = 0
  switch -Regex ($call) {
    '^fetch --quiet origin ' { if ($script:Mode -eq 'fetch-error') { $global:LASTEXITCODE = 1 }; return }
    '^merge-base --is-ancestor ' { if ($script:Mode -eq 'ancestry-error') { $global:LASTEXITCODE = 1 }; return }
    '^worktree list --porcelain$' {
      'worktree mock-feature'; 'branch refs/heads/feature'
      if ($script:Mode -eq 'other-worktree') { 'worktree mock-main'; 'branch refs/heads/main' }
      return
    }
    '^status --porcelain$' { if ($script:Mode -eq 'dirty') { ' M preserved-smoke.json' }; return }
    '^show-ref --verify --quiet refs/heads/main$' { if ($script:Mode -eq 'no-main') { $global:LASTEXITCODE = 1 }; return }
    '^switch main$' { if ($script:Mode -eq 'switch-error') { $global:LASTEXITCODE = 1 }; return }
    '^merge --ff-only refs/remotes/origin/main$' { if ($script:Mode -eq 'diverged') { $global:LASTEXITCODE = 1 }; return }
    default { throw "Unexpected git command: $call" }
  }
}
function Assert-True { param([bool]$Condition,[string]$Message) if (-not $Condition) { throw $Message } }
function Assert-Throws {
  param([scriptblock]$Action,[string]$Message)
  $thrown=$false
  try { & $Action | Out-Null } catch { $thrown=$true }
  if (-not $thrown) { throw $Message }
}
function Set-MockMode { param([string]$Mode) $script:Mode=$Mode; $script:Calls.Clear() }

$url='https://github.com/example/repo/pull/1'
Assert-True ((Get-ConfirmedMergeSha -PrUrl $url -ExpectedHead $script:Candidate) -eq $script:Merge) 'Must report GitHub merge SHA.'
Assert-Throws { Get-ConfirmedMergeSha -PrUrl $url -ExpectedHead ('c' * 40) } 'Wrong candidate must fail closed.'
$script:PrInfo.state='OPEN'
Assert-Throws { Get-ConfirmedMergeSha -PrUrl $url -ExpectedHead $script:Candidate } 'Open PR must fail closed.'
$script:PrInfo.state='MERGED'
$script:PrLookupExit=1
Assert-Throws { Get-ConfirmedMergeSha -PrUrl $url -ExpectedHead $script:Candidate } 'Unavailable merge evidence must fail closed.'
$script:PrLookupExit=0

Set-MockMode 'other-worktree'
$r=Sync-LocalMainAfterMerge -MergeSha $script:Merge
Assert-True ($r -match 'another worktree') 'Must detect main in another worktree.'
Assert-True (-not $script:Calls.Contains('switch main')) 'Must not switch another worktree branch.'
Set-MockMode 'dirty'
$r=Sync-LocalMainAfterMerge -MergeSha $script:Merge
Assert-True ($r -match 'not clean') 'Must preserve unrelated changes.'
Assert-True (-not $script:Calls.Contains('switch main')) 'Dirty checkout must not switch.'
Set-MockMode 'clean'
$r=Sync-LocalMainAfterMerge -MergeSha $script:Merge -SkipCheckout
Assert-True ($r -match 'checkout skipped') 'Merge-command warning must skip checkout.'
Assert-True (-not $script:Calls.Contains('switch main')) 'No checkout after merge-command warning.'
Set-MockMode 'fetch-error'
$r=Sync-LocalMainAfterMerge -MergeSha $script:Merge
Assert-True ($r -match 'remote merge confirmed') 'Fetch error is a synchronization warning, not a publication failure.'
Assert-True (-not $script:Calls.Contains('switch main')) 'Fetch failure must not switch.'
Set-MockMode 'ancestry-error'
$r=Sync-LocalMainAfterMerge -MergeSha $script:Merge
Assert-True ($r -match 'ancestry') 'Unverified ancestry must be reported.'
Assert-True (-not $script:Calls.Contains('switch main')) 'Unverified ancestry must not switch.'
Set-MockMode 'no-main'
$r=Sync-LocalMainAfterMerge -MergeSha $script:Merge
Assert-True ($r -match 'no available local main') 'Absent local main must be reported.'
Set-MockMode 'switch-error'
$r=Sync-LocalMainAfterMerge -MergeSha $script:Merge
Assert-True ($r -match 'checkout failed') 'A racing checkout error must be reported without forcing.'
Assert-True (-not $script:Calls.Contains('merge --ff-only refs/remotes/origin/main')) 'Do not merge into an unexpected current branch.'
Set-MockMode 'diverged'
$r=Sync-LocalMainAfterMerge -MergeSha $script:Merge
Assert-True ($r -match 'could not fast-forward') 'Divergence must not be reset.'
Set-MockMode 'clean'
$r=Sync-LocalMainAfterMerge -MergeSha $script:Merge
Assert-True ($r -match 'local main fast-forwarded') 'Safe local main synchronization should succeed.'
Assert-True ($script:Calls.Contains('merge --ff-only refs/remotes/origin/main')) 'Only fast-forward synchronization is allowed.'
Write-Output 'POST-MERGE REGRESSION PASSED'
