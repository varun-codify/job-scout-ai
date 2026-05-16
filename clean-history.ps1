<#
Helper to produce BFG / git-filter-repo commands for removing sensitive files from history.
This script will NOT run BFG for you unless you have BFG and Java installed and choose to run.
#>
Param(
    [string]$RepoUrl,
    [switch]$RunBFG,
    [switch]$DeleteMd,
    [string[]]$ExtraFiles = @()
)

if (-not $RepoUrl) {
    $RepoUrl = Read-Host "Enter repo URL or local path for mirror (e.g. https://github.com/varun-codify/job-scout-ai.git)"
}

$patterns = @('.openclaude-profile.json','*.env','*.env.*','credentials.json','*.pem','*.key','*.secret')
if ($DeleteMd) { $patterns += '*.md' }
if ($ExtraFiles.Count -gt 0) { $patterns += $ExtraFiles }

Write-Host "Planned delete patterns: $($patterns -join ', ')`n"

Write-Host "BFG (mirror) commands to run locally:`n"
Write-Host "git clone --mirror $RepoUrl repo.git"

$bfgArgs = $patterns | ForEach-Object { "--delete-files '$_'" } | Out-String
Write-Host "java -jar bfg.jar $($bfgArgs.Trim()) repo.git"
Write-Host "cd repo.git"
Write-Host "git reflog expire --expire=now --all && git gc --prune=now --aggressive"
Write-Host "git push --force"

Write-Host "`nAlternative: git-filter-repo commands (in repo folder):`n"
Write-Host "git clone $RepoUrl repo"
Write-Host "cd repo"

$frArgs = "--invert-paths"
foreach ($p in $patterns) { $frArgs += " --paths-glob '$p'" }
Write-Host "git filter-repo $frArgs"
Write-Host "git push origin --force --all"
Write-Host "git push origin --force --tags"

if ($RunBFG) {
    Write-Host "\nRunning BFG steps now..."
    if (-not (Get-Command java -ErrorAction SilentlyContinue)) { Write-Error "Java not found in PATH. Install Java to run BFG."; exit 1 }
    if (-not (Test-Path .\bfg.jar)) { Write-Host "Please download bfg.jar to the current folder as bfg.jar and re-run with -RunBFG"; exit 1 }
    git clone --mirror $RepoUrl repo.git
    $args = $patterns | ForEach-Object { "--delete-files $_" }
    & java -jar .\bfg.jar $args repo.git
    Push-Location repo.git
    git reflog expire --expire=now --all
    git gc --prune=now --aggressive
    git push --force
    Pop-Location
    Write-Host "BFG run completed (check output for errors)."
}

Write-Host "\nAfter cleanup, recreate any secret files locally and ensure .gitignore includes them. See BFG_INSTRUCTIONS.md for more details."
