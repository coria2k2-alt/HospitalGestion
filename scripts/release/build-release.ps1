[CmdletBinding()]
param(
    [string]$Configuration = 'Release',
    [string]$OutputRoot = 'artifacts',
    [string]$ViteApiBaseUrl = '/api',
    [string]$ViteWhatsAppNumber = $env:VITE_WHATSAPP_NUMBER,
    [switch]$SkipNpmCi
)

$ErrorActionPreference = 'Stop'

$whatsappDigits = ($ViteWhatsAppNumber -replace '\D', '')
if (-not [string]::IsNullOrWhiteSpace($ViteWhatsAppNumber) -and ($whatsappDigits.Length -lt 8 -or $whatsappDigits.Length -gt 15)) {
    Write-Warning "VITE_WHATSAPP_NUMBER no tiene entre 8 y 15 digitos; el boton de WhatsApp no se mostrara en el frontend compilado."
}

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$outputPath = if ([System.IO.Path]::IsPathRooted($OutputRoot)) {
    $OutputRoot
} else {
    Join-Path $repoRoot $OutputRoot
}

$apiProject = Join-Path $repoRoot 'backend\src\HospitalGestion.API\HospitalGestion.API.csproj'
$frontendDir = Join-Path $repoRoot 'frontend'
$backendOut = Join-Path $outputPath 'backend'
$frontendOut = Join-Path $outputPath 'frontend'

if (Test-Path -LiteralPath $outputPath) {
    Remove-Item -LiteralPath $outputPath -Recurse -Force
}
New-Item -ItemType Directory -Path $outputPath -Force | Out-Null

Write-Host "Publicando backend ($Configuration) en $backendOut..."
& dotnet publish $apiProject -c $Configuration -o $backendOut
if ($LASTEXITCODE -ne 0) {
    throw "dotnet publish falló con código $LASTEXITCODE."
}

Push-Location $frontendDir
try {
    if ($SkipNpmCi) {
        Write-Host 'Omitiendo npm ci (-SkipNpmCi): se usan las dependencias ya instaladas.'
    }
    else {
        Write-Host 'Instalando dependencias del frontend (npm ci)...'
        & npm ci
        if ($LASTEXITCODE -ne 0) {
            throw "npm ci falló con código $LASTEXITCODE. Si un servidor Vite sigue en ejecución, detenelo o usá -SkipNpmCi."
        }
    }

    $previousApiBaseUrl = $env:VITE_API_BASE_URL
    $previousWhatsAppNumber = $env:VITE_WHATSAPP_NUMBER
    $env:VITE_API_BASE_URL = $ViteApiBaseUrl
    $env:VITE_WHATSAPP_NUMBER = $ViteWhatsAppNumber
    try {
        $whatsappLog = if ([string]::IsNullOrWhiteSpace($ViteWhatsAppNumber)) { '(vacio)' } else { $ViteWhatsAppNumber }
        Write-Host "Compilando frontend con VITE_API_BASE_URL='$ViteApiBaseUrl' y VITE_WHATSAPP_NUMBER='$whatsappLog'..."
        & npm run build
        if ($LASTEXITCODE -ne 0) {
            throw "npm run build falló con código $LASTEXITCODE."
        }
    }
    finally {
        if ($null -eq $previousApiBaseUrl) {
            Remove-Item Env:VITE_API_BASE_URL -ErrorAction SilentlyContinue
        }
        else {
            $env:VITE_API_BASE_URL = $previousApiBaseUrl
        }
        if ($null -eq $previousWhatsAppNumber) {
            Remove-Item Env:VITE_WHATSAPP_NUMBER -ErrorAction SilentlyContinue
        }
        else {
            $env:VITE_WHATSAPP_NUMBER = $previousWhatsAppNumber
        }
    }

    Copy-Item -LiteralPath (Join-Path $frontendDir 'dist') -Destination $frontendOut -Recurse -Force
}
finally {
    Pop-Location
}

if (-not (Test-Path -LiteralPath (Join-Path $backendOut 'HospitalGestion.API.dll'))) {
    throw "No se encontró HospitalGestion.API.dll en $backendOut."
}
if (-not (Test-Path -LiteralPath (Join-Path $frontendOut 'index.html'))) {
    throw "No se encontró index.html en $frontendOut."
}

Write-Host ''
Write-Host 'Build de release completado.' -ForegroundColor Green
Write-Host "Backend:  $backendOut"
Write-Host "Frontend: $frontendOut"
