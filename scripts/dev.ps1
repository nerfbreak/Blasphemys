<#
.SYNOPSIS
    Runs local development services for NP-Next.
.DESCRIPTION
    Launches Backend API, Worker, and Next.js frontend concurrently.
#>

param (
    [switch]$ApiOnly,
    [switch]$WorkerOnly,
    [switch]$WebOnly,
    [switch]$NoClean
)

& "$PSScriptRoot\start.ps1" @PSBoundParameters
