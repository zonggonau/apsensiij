# Remove conflicting favicon.ico
$faviconPath = "src\app\favicon.ico"
if (Test-Path $faviconPath) {
    Remove-Item $faviconPath -Force
    Write-Host "Removed conflicting favicon.ico from src/app/"
}

# Clean up PWA files
$publicDir = "public"
$filesToRemove = @("manifest.json", "sw.js", "favicon-16x16.png", "favicon-32x32.png", "apple-touch-icon.png")

foreach ($file in $filesToRemove) {
    $filePath = Join-Path $publicDir $file
    if (Test-Path $filePath) {
        Remove-Item $filePath -Force
        Write-Host "Removed $file from public/"
    }
}

# Clean up scripts
$scriptsToRemove = @("remove-favicon.js", "fix-favicon.bat", "fix-conflict.ps1")
foreach ($script in $scriptsToRemove) {
    if (Test-Path $script) {
        Remove-Item $script -Force
    }
}

Write-Host "Favicon conflict and PWA files cleaned up successfully!"
