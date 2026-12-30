# Run TaxEase on this laptop: backend on port 8001, site on port 3000, each in its own window.
#   powershell -ExecutionPolicy Bypass -File D:\TaxAssist\run-local.ps1
# Close the two windows (or press Ctrl+C in them) to stop.
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$backend = Join-Path $root "backend"
$ui = Join-Path $root "taxeaseui"
$python = Join-Path $backend "myenv\Scripts\python.exe"
$apiPort = 8001          # 8000 is used by something else on this machine
$uiPort = 3000

function Test-Port($port) {
    [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
}

if (-not (Test-Path $python)) { throw "Python environment not found at $python. Create it and run: pip install -r backend\requirements.txt" }
if (-not (Test-Path (Join-Path $backend ".env"))) { throw "backend\.env is missing. Copy backend\.env.example and fill in DATABASE_URL, GROQ_API_KEY and SECRET_KEY." }
if (-not (Test-Path (Join-Path $ui "node_modules"))) { throw "Run 'npm install' in taxeaseui first." }
if (-not (Test-Port 5432)) { Write-Warning "PostgreSQL does not seem to be running on port 5432. Sign-in will fail until it is started." }

if (Test-Port $apiPort) {
    Write-Host "Port $apiPort is already in use: assuming the backend is running."
} else {
    Start-Process powershell -WorkingDirectory $backend -ArgumentList @("-NoExit", "-Command",
        "`$host.UI.RawUI.WindowTitle = 'TaxEase backend'; `$env:PYTHONUTF8 = '1'; & '$python' -m uvicorn api.app:app --host 127.0.0.1 --port $apiPort")
}

if (Test-Port $uiPort) {
    Write-Host "Port $uiPort is already in use: assuming the site is running."
} else {
    Start-Process powershell -WorkingDirectory $ui -ArgumentList @("-NoExit", "-Command",
        "`$host.UI.RawUI.WindowTitle = 'TaxEase site'; `$env:API_URL = 'http://127.0.0.1:$apiPort'; npm run dev -- --port $uiPort")
}

Write-Host "Waiting for both to start (up to 3 minutes)..."
$ready = $false
foreach ($i in 1..90) {
    try {
        Invoke-WebRequest "http://127.0.0.1:$apiPort/api/health" -UseBasicParsing -TimeoutSec 3 | Out-Null
        Invoke-WebRequest "http://localhost:$uiPort/login" -UseBasicParsing -TimeoutSec 30 | Out-Null
        $ready = $true
        break
    } catch {
        Start-Sleep -Seconds 2
    }
}

if ($ready) {
    Write-Host "Ready: http://localhost:$uiPort"
    if (-not $env:TAXEASE_NO_BROWSER) { Start-Process "http://localhost:$uiPort" }
} else {
    Write-Warning "Not ready yet. Check the two windows for errors."
    exit 1
}
