param(
    [switch]$SelfContained = $true,
    [string]$Runtime = "win-x64",
    [string]$OutputDir = "publish\cashier-desktop"
)

$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$AbsOutput = Join-Path $RepoRoot $OutputDir

Write-Host "=== Packaging cashier Offline Desktop App ===" -ForegroundColor Cyan
Write-Host "Output: $AbsOutput"
Write-Host "SelfContained: $SelfContained | Runtime: $Runtime"

# 1. Clean output directory
if (Test-Path $AbsOutput) {
    Remove-Item $AbsOutput -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $AbsOutput | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $AbsOutput "wwwroot") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $AbsOutput "print-agent") | Out-Null

# 2. Build Angular Platform + GeneralCashier SPA (single bundle)
Write-Host "`n[1/5] Building Angular SPA (cashier + GeneralCashier)..." -ForegroundColor Yellow
Push-Location (Join-Path $RepoRoot "Platform\Frontend")
try {
    npm.cmd run build:prod
    if ($LASTEXITCODE -ne 0) { throw "Angular production build failed." }
}
finally {
    Pop-Location
}

$BrowserDist = Join-Path $RepoRoot "Platform\Frontend\dist\cashier-platform-web\browser"
if (-not (Test-Path $BrowserDist)) {
    throw "Expected Angular browser output not found at: $BrowserDist"
}
Copy-Item -Path (Join-Path $BrowserDist "*") -Destination (Join-Path $AbsOutput "wwwroot") -Recurse -Force

# 3. Publish Platform.Api (single backend hosting /api/platform + /api/v1 + wwwroot + SQLite)
Write-Host "`n[2/5] Publishing CashierPlatform.Api..." -ForegroundColor Yellow
$ApiProject = Join-Path $RepoRoot "Platform\Backend\Platform.Api\Platform.Api.csproj"
$PublishArgs = @("publish", $ApiProject, "-c", "Release", "-r", $Runtime, "-o", $AbsOutput, "--no-self-contained")
if ($SelfContained) {
    $PublishArgs = @("publish", $ApiProject, "-c", "Release", "-r", $Runtime, "--self-contained", "true", "-p:PublishSingleFile=false", "-o", $AbsOutput)
}
dotnet @PublishArgs
if ($LASTEXITCODE -ne 0) { throw "Platform.Api publish failed." }

# Remove Development settings from shipped desktop package
Remove-Item (Join-Path $AbsOutput "appsettings.Development.json") -Force -ErrorAction SilentlyContinue

# 4. Generate OfflineClient appsettings.Production.json with a unique strong JWT secret
Write-Host "`n[3/5] Writing OfflineClient configuration (SQLite)..." -ForegroundColor Yellow
$OfflineTemplate = Get-Content (Join-Path $RepoRoot "Platform\Backend\Platform.Api\appsettings.Offline.json") -Raw
$Bytes = New-Object byte[] 48
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($Bytes)
$SecretKey = [Convert]::ToBase64String($Bytes)
$OfflineConfig = $OfflineTemplate.Replace("REPLACE_WITH_UNIQUE_DESKTOP_SECRET_AT_PACKAGE_TIME", $SecretKey)
Set-Content -Path (Join-Path $AbsOutput "appsettings.Production.json") -Value $OfflineConfig -Encoding UTF8

# 5. Publish local PrintAgent (thermal & barcode direct printing)
Write-Host "`n[4/5] Publishing PrintAgent..." -ForegroundColor Yellow
$PrintAgentProj = Join-Path $RepoRoot "Modules\GeneralCashier\Backend\src\PosSystem.PrintAgent\PosSystem.PrintAgent.csproj"
if (Test-Path $PrintAgentProj) {
    dotnet publish $PrintAgentProj -c Release -r $Runtime --self-contained:$SelfContained -o (Join-Path $AbsOutput "print-agent")
    if ($LASTEXITCODE -ne 0) {
        Write-Warning "PrintAgent publish failed — continuing without bundled PrintAgent."
    }
}

# 6. Create Windows Desktop Launcher & Shortcut helper
Write-Host "`n[5/5] Creating Start-Cashier.bat & Desktop Shortcut helper..." -ForegroundColor Yellow

$Launcher = @'
@echo off
title cashier - Offline Desktop
setlocal
set "APP_DIR=%~dp0"
set "ASPNETCORE_ENVIRONMENT=Production"
set "APP_URL=http://127.0.0.1:5200"

if exist "%APP_DIR%print-agent\Younes.PrintAgent.exe" (
    start "cashier PrintAgent" /min "%APP_DIR%print-agent\Younes.PrintAgent.exe"
)

start "cashier Server" /min "%APP_DIR%CashierPlatform.Api.exe"

echo Starting cashier desktop server at %APP_URL% ...
timeout /t 3 /nobreak >nul

where msedge >nul 2>nul
if %errorlevel%==0 (
    start "" msedge --app=%APP_URL%
    exit /b 0
)

where chrome >nul 2>nul
if %errorlevel%==0 (
    start "" chrome --app=%APP_URL%
    exit /b 0
)

start "" "%APP_URL%"
exit /b 0
'@
Set-Content -Path (Join-Path $AbsOutput "Start-Cashier.bat") -Value $Launcher -Encoding ASCII

$ShortcutScript = @'
$AppDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$Desktop = [Environment]::GetFolderPath("Desktop")
$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut((Join-Path $Desktop "cashier.lnk"))
$Shortcut.TargetPath = Join-Path $AppDir "Start-Cashier.bat"
$Shortcut.WorkingDirectory = $AppDir
$Shortcut.Description = "cashier - Offline POS Desktop App"
$Shortcut.Save()
Write-Host "Created Desktop shortcut: cashier.lnk" -ForegroundColor Green
'@
Set-Content -Path (Join-Path $AbsOutput "Create-Desktop-Shortcut.ps1") -Value $ShortcutScript -Encoding UTF8

$Readme = @'
cashier - Offline Desktop Package (Windows x64)
================================================
1. Run `Create-Desktop-Shortcut.ps1` (optional) to put a "cashier" icon on the Desktop.
2. Double-click `Start-Cashier.bat` to launch the app at http://127.0.0.1:5200.
3. All offline SQLite databases are stored safely in:
   %LocalAppData%\CashierPlatform\data\cashier-platform.db
   %LocalAppData%\CashierPlatform\data\cashier-pos.db
4. When connecting to a cloud server for Sync, update `Platform:RunMode` / Sync endpoints as needed.
'@
Set-Content -Path (Join-Path $AbsOutput "README.txt") -Value $Readme -Encoding UTF8

$SizeMb = [math]::Round(((Get-ChildItem $AbsOutput -Recurse -File | Measure-Object -Property Length -Sum).Sum / 1MB), 1)
Write-Host "`nDONE! Packaged cashier desktop app at: $AbsOutput ($SizeMb MB)" -ForegroundColor Green
