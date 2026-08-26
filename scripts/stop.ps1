<#
.SYNOPSIS
    Stops all running NP-Next development services and clears Next.js cache.
.DESCRIPTION
    Kills processes on ports 3001, 3000, 8000 and clears frontend/.next cache.
#>

param (
    [switch]$KeepCache
)

$ErrorActionPreference = "SilentlyContinue"

Write-Host "==========================================" -ForegroundColor Red
Write-Host " Stopping NP-Next Development Services   " -ForegroundColor Red
Write-Host "==========================================" -ForegroundColor Red

$Root = Split-Path -Parent $PSScriptRoot
$Ports = @(3001, 3000, 8000)

foreach ($port in $Ports) {
    $connections = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
    if ($connections) {
        $pids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
        foreach ($procId in $pids) {
            if ($procId -gt 0) {
                Write-Host "Killing process on port $port (PID: $procId)..." -ForegroundColor Yellow
                Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
            }
        }
    }
}

# Kill python uvicorn and worker processes if matching
$pythonProcs = Get-Process -Name "python", "pythonw", "uv", "node" -ErrorAction SilentlyContinue
foreach ($proc in $pythonProcs) {
    try {
        $cmdLine = (Get-CimInstance Win32_Process -Filter "ProcessId = $($proc.Id)").CommandLine
        if ($cmdLine -and ($cmdLine -match "np_next" -or $cmdLine -match "Blasphemys" -or $cmdLine -match "uvicorn" -or $cmdLine -match "app.worker")) {
            Write-Host "Killing background process (PID: $($proc.Id), Name: $($proc.ProcessName))..." -ForegroundColor Yellow
            Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
        }
    } catch {
        # Ignore access denied on system procs
    }
}

if (-not $KeepCache) {
    Write-Host "Clearing Next.js cache (frontend/.next)..." -ForegroundColor Cyan
    Remove-Item -Path "$Root\frontend\.next" -Recurse -Force -ErrorAction SilentlyContinue
}

Write-Host "All NP-Next services stopped cleanly." -ForegroundColor Green
