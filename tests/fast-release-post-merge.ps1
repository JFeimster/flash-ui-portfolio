param([Parameter(Mandatory=$true)][string]$ShipPath)
$ErrorActionPreference = 'Stop'
$tokens = $null
$parseErrors = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile($ShipPath, [ref]$tokens, [ref]$parseErrors)
if ($parseErrors.Count -gt 0) { throw ($parseErrors | Out-String) }
$definitions = @($ast.FindAll({
  param($node)
  $node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and
    $node.Name -in @('Invoke-Checked','Git-Lines')
}, $true))
if ($definitions.Count -ne 2) { throw 'Expected both beta release helpers.' }
foreach ($definition in $definitions) { . ([ScriptBlock]::Create($definition.Extent.Text)) }

$script:Calls = [System.Collections.Generic.List[string]]::new()
$script:ExitCode = 0
function git {
  $script:Calls.Add(($args -join '|'))
  $global:LASTEXITCODE = $script:ExitCode
  if ($script:ExitCode -eq 0) { 'mock-result' }
}
function Assert-True { param([bool]$Condition,[string]$Message) if (-not $Condition) { throw $Message } }
function Assert-Throws {
  param([scriptblock]$Action,[string]$Message)
  $thrown = $false
  try { & $Action | Out-Null } catch { $thrown = $true }
  if (-not $thrown) { throw $Message }
}

$lines = @(Git-Lines @('remote','get-url','origin'))
Assert-True ($script:Calls[0] -eq 'remote|get-url|origin') 'Git-Lines must pass all arguments in order.'
Assert-True ($lines.Count -eq 1 -and $lines[0] -eq 'mock-result') 'Git-Lines must return command output.'
Invoke-Checked 'git' @('fetch','--quiet','origin','main') | Out-Null
Assert-True ($script:Calls[1] -eq 'fetch|--quiet|origin|main') 'Invoke-Checked must pass all arguments in order.'
$script:ExitCode = 1
Assert-Throws { Git-Lines @('status','--porcelain') } 'Git-Lines must reject failed inspection.'
Assert-Throws { Invoke-Checked 'git' @('push','origin','HEAD:main') } 'Invoke-Checked must reject failed commands.'
Write-Output 'BETA RELEASE HELPER REGRESSION PASSED'
