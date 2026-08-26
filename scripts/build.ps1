<#
.SYNOPSIS
    Builds NP-Next Docker images and frontend artifacts.
.DESCRIPTION
    Builds Next.js frontend production output and optionally Docker containers.
#>

param (
    [switch]$Docker,
    [switch]$WebOnly
)

$ErrorActionPreference = "Stop"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " Building NP-Next Artifacts               " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

$Root = Split-Path -Parent $PSScriptRoot

Write-Host "Building Next.js Frontend Production Bundle..." -ForegroundColor Yellow
Set-Location "$Root\frontend"
npm run build

if ($Docker) {
    Write-Host "Building Docker containers via docker compose..." -ForegroundColor Yellow
    Set-Location $Root
    docker compose build
}

Write-Host "==========================================" -ForegroundColor Green
Write-Host " Build Finished Successfully!             " -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
