<#
.SYNOPSIS
    Runs test suites for NP-Next.
.DESCRIPTION
    Executes backend tests, worker tests, schema validation, and end-to-end tests.
#>

param (
    [switch]$Backend,
    [switch]$Frontend,
    [switch]$Worker,
    [switch]$E2E,
    [string]$Filter = ""
)

$ErrorActionPreference = "Stop"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " Running NP-Next Test Suite               " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

$Root = Split-Path -Parent $PSScriptRoot

if ($Frontend) {
    Write-Host "Running Frontend Typecheck & Tests..." -ForegroundColor Yellow
    Set-Location "$Root\frontend"
    npm run test
    exit 0
}

if ($Backend) {
    Write-Host "Running Backend Core & API Tests..." -ForegroundColor Yellow
    Set-Location "$Root\backend"
    if ($Filter) {
        uv run pytest -k $Filter -v
    } else {
        uv run pytest ../tests/test_backend_core.py ../tests/test_domain_services.py ../tests/test_api_endpoints.py -v
    }
    exit 0
}

if ($Worker) {
    Write-Host "Running Worker Tests..." -ForegroundColor Yellow
    Set-Location "$Root\workers"
    uv run pytest ../tests/test_worker_engine.py -v
    exit 0
}

if ($E2E) {
    Write-Host "Running End-to-End Flow Tests..." -ForegroundColor Yellow
    Set-Location "$Root\backend"
    uv run pytest ../tests/test_e2e_flow.py -v
    exit 0
}

# Run all suites
Write-Host "[1/5] Testing Backend Core..." -ForegroundColor Yellow
Set-Location "$Root\backend"
uv run pytest ../tests/test_backend_core.py -v

Write-Host "[2/5] Testing Domain Services..." -ForegroundColor Yellow
uv run pytest ../tests/test_domain_services.py -v

Write-Host "[3/5] Testing API Endpoints..." -ForegroundColor Yellow
uv run pytest ../tests/test_api_endpoints.py -v

Write-Host "[4/5] Testing Worker Engine..." -ForegroundColor Yellow
Set-Location "$Root\workers"
uv run pytest ../tests/test_worker_engine.py -v

Write-Host "[5/5] Testing End-to-End Simulation Flow..." -ForegroundColor Yellow
Set-Location "$Root\backend"
uv run pytest ../tests/test_e2e_flow.py -v

Write-Host "==========================================" -ForegroundColor Green
Write-Host " All NP-Next Test Suites PASSED!         " -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
