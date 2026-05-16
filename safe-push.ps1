Param(
    [string]$RemoteUrl,
    [string]$Branch = "main"
)

function Ensure-GitRepo {
    if (-not (Test-Path -Path .git)) {
        git init
        Write-Host "Initialized empty git repository."
    }
}

function Ensure-GitIgnoreEntries {
    $entries = @("node_modules/","*.md","!/README.md",".env.local",".env.*",".openclaude-profile.json","credentials.json","*.pem","*.key","*.secret",".aws/",".npmrc","*.log","data/jobs.json")
    $changed = $false
    foreach ($e in $entries) {
        if (-not (Test-Path .gitignore) -or -not (Select-String -Path .gitignore -Pattern ([regex]::Escape($e)) -SimpleMatch -Quiet)) {
            Add-Content -Path .gitignore -Value $e
            $changed = $true
        }
    }
    if ($changed) {
        git add .gitignore
        git commit -m "Update .gitignore to exclude docs, node_modules and credentials" -q
        Write-Host "Updated .gitignore and committed the change."
    } else {
        Write-Host "No .gitignore changes needed."
    }
}

function Untrack-Patterns {
    param([string[]]$patterns)
    foreach ($p in $patterns) {
        if ($p -eq '*.md') {
            $files = git ls-files -- '*.md' 2>$null
            if ($files) {
                $files -split "`n" | ForEach-Object {
                    if ($_ -ne "") {
                        $leaf = Split-Path -Leaf $_
                        if ($leaf -ne 'README.md') {
                            git rm --cached --ignore-unmatch -- "$_" 2>$null
                        }
                    }
                }
            }
            continue
        }
        $files = git ls-files -- "${p}" 2>$null
        if ($files) {
            $files -split "`n" | ForEach-Object { if ($_ -ne "") { git rm --cached --ignore-unmatch -- "$_" 2>$null } }
        }
    }
}

try {
    Ensure-GitRepo
    Ensure-GitIgnoreEntries

    # Untrack node_modules and markdown files and common secret patterns
    Untrack-Patterns -patterns @('node_modules', '*.md', '.openclaude-profile.json', '.env', '.env.*', 'credentials.json', '*.pem', '*.key', '*.secret', '.aws/*', '.npmrc', 'data/jobs.json')

    # Stage remaining changes and commit
    git add -A
    $status = git status --porcelain
    if ($status) {
        git commit -m "Prepare repo: remove docs, node_modules and credentials from tracking"
        Write-Host "Committed preparation changes."
    } else {
        Write-Host "No tracked changes to commit."
    }

    if (-not $RemoteUrl) {
        $RemoteUrl = Read-Host "Enter remote repo URL (e.g. https://github.com/varun-codify/job-scout-ai.git)"
    }
    if (-not $RemoteUrl) {
        Write-Error "Remote URL is required to push. Exiting."
        exit 1
    }

    # Add or update origin remote
    $existing = git remote get-url origin 2>$null
    if ($existing) {
        git remote set-url origin $RemoteUrl
        Write-Host "Updated origin remote to $RemoteUrl"
    } else {
        git remote add origin $RemoteUrl
        Write-Host "Added origin remote $RemoteUrl"
    }

    git branch -M $Branch
    Write-Host "Pushing to $RemoteUrl on branch $Branch..."
    git push -u origin $Branch
    Write-Host "Push complete."

    Write-Host "`nIf you previously committed sensitive files and need to remove them from history, use BFG or git filter-repo. Example BFG steps:"
    Write-Host "1) git clone --mirror <repo-url> repo.git"
    Write-Host "2) java -jar bfg.jar --delete-files '.openclaude-profile.json' repo.git"
    Write-Host "3) cd repo.git; git reflog expire --expire=now --all && git gc --prune=now --aggressive"
    Write-Host "4) git push --force"

} catch {
    Write-Error $_.Exception.Message
    exit 1
}
