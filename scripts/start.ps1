<#
.SYNOPSIS
    Starts all NP-Next development services (Backend API, Worker, and Next.js Frontend).
.DESCRIPTION
    Stops old services, cleans cache, and starts all services in separate windows.
#>

param (
    [switch]$ApiOnly,
    [switch]$WorkerOnly,
    [switch]$WebOnly,
    [switch]$NoClean
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

if (-not $NoClean) {
    & "$PSScriptRoot\stop.ps1"
}

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " Starting NP-Next Development Environment " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

if ($ApiOnly) {
    Write-Host "Starting API on http://localhost:8000..." -ForegroundColor Green
    Set-Location "$Root\backend"
    uv run uvicorn app.main:app --reload --port 8000
    exit 0
}

if ($WorkerOnly) {
    Write-Host "Starting ARQ Worker..." -ForegroundColor Green
    Set-Location "$Root\workers"
    uv run python -m app.worker
    exit 0
}

if ($WebOnly) {
    Write-Host "Starting Web Frontend on http://localhost:3001..." -ForegroundColor Green
    Set-Location "$Root\frontend"
    npm run dev
    exit 0
}

# Start full stack via separate windows
Write-Host "Launching Backend API, Worker, and Next.js Frontend..." -ForegroundColor Yellow

Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd '$Root\backend'; uv run uvicorn app.main:app --reload --port 8000"
Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd '$Root\workers'; uv run python -m app.worker"
Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd '$Root\frontend'; npm run dev"

Write-Host "==========================================" -ForegroundColor Green
Write-Host " Backend API   : http://localhost:8000/docs" -ForegroundColor Green
Write-Host " Web Frontend  : http://localhost:3001" -ForegroundColor Green
Write-Host " Worker Engine : Running" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
