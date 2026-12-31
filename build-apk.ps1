# Syncs the latest BIZORA web app into android/app/src/main/assets/www and builds the APK
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$wwwDir = Join-Path $root "android\app\src\main\assets\www"
$apkDir = Join-Path $root "apk"

New-Item -ItemType Directory -Path $wwwDir -Force | Out-Null
New-Item -ItemType Directory -Path $apkDir -Force | Out-Null

# Clean old copied web assets
Get-ChildItem -Path $wwwDir -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force

# Copy BIZORA web app files into Android assets
$extensions = @("*.html", "*.css", "*.js", "*.svg", "*.jpg", "*.png", "manifest.json")
foreach ($pattern in $extensions) {
    Get-ChildItem -Path $root -File -Filter $pattern | Where-Object {
        $_.Name -ne "sw.js" -and $_.Name -ne "build-apk.ps1"
    } | ForEach-Object {
        Copy-Item -Path $_.FullName -Destination (Join-Path $wwwDir $_.Name) -Force
    }
}

Write-Host "Synced BIZORA web assets into $wwwDir"

if (-not (Get-Command gradle -ErrorAction SilentlyContinue)) {
    Write-Host ""
    Write-Host "Gradle / Android SDK not found on this PC." -ForegroundColor Yellow
    Write-Host "Push to GitHub main to trigger automatic cloud APK compilation:"
    Write-Host "  https://github.com/dharshanak26bscit-dev/bizora.app/actions"
    Write-Host "Or open the android/ folder in Android Studio -> Build APK(s)."
    exit 0
}

Push-Location (Join-Path $root "android")
try {
    gradle assembleRelease
    $builtApk = Join-Path $root "android\app\build\outputs\apk\release\app-release.apk"
    $destApk = Join-Path $apkDir "bizora-1.0.0.apk"
    if (Test-Path $builtApk) {
        Copy-Item -Path $builtApk -Destination $destApk -Force
        Write-Host "SUCCESS! APK saved to: $destApk" -ForegroundColor Green
    } else {
        throw "Expected APK not found at $builtApk"
    }
} finally {
    Pop-Location
}
