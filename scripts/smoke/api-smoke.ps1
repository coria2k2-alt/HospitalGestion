# Smoke tests HTTP de cierre — Tareas #14, #17, #20 y #22.
# Requiere la API en ejecución (por defecto http://localhost:5207) y LocalDB migrada.
# Los datos de prueba usan el prefijo configurado (por defecto qa23.) y se limpian al finalizar.
#
# Autenticación:
# - Si existe -AdminPassword o la variable HG_ADMIN_PASSWORD, se usa el admin seed (solo lectura).
# - Si no existe, el script crea un administrador temporal con prefijo QA directamente en LocalDB
#   (no modifica el seed) y lo elimina en la limpieza final.
[CmdletBinding()]
param(
    [string]$BaseUrl = 'http://localhost:5207',
    [string]$AdminEmail = 'admin@hospital.local',
    [string]$AdminPassword = $env:HG_ADMIN_PASSWORD,
    [string]$Server = '(localdb)\MSSQLLocalDB',
    [string]$Database = 'HospitalGestionDb',
    [string]$Prefix = 'qa23.',
    [switch]$KeepData
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }
Add-Type -AssemblyName System.Net.Http

$script:Total = 0
$script:Passed = 0
$script:Failed = 0
$script:Failures = @()
$script:BaseUrl = $BaseUrl.TrimEnd('/')
$script:Client = $null
$script:Server = $Server
$script:Database = $Database
$script:Prefix = $Prefix
$script:SqlcmdPath = $null
$script:AdminEmail = $AdminEmail
$script:AdminPassword = $AdminPassword
$script:DniSeed = [int](Get-Random -Minimum 10000000 -Maximum 99999999)

function Write-Section {
    param([string]$Title)
    Write-Host ''
    Write-Host "== $Title ==" -ForegroundColor Cyan
}

function Check {
    param(
        [string]$Name,
        [bool]$Condition,
        [string]$Detail = ''
    )

    $script:Total++

    if ($Condition) {
        $script:Passed++
        Write-Host "PASS  $Name" -ForegroundColor Green
    }
    else {
        $script:Failed++
        $script:Failures += "$Name $Detail"
        Write-Host "FAIL  $Name $Detail" -ForegroundColor Red
    }
}

function Check-Status {
    param(
        [string]$Name,
        $Response,
        [int]$Expected
    )

    $detail = "esperado=$Expected obtenido=$($Response.Status) mediaType=$($Response.MediaType) body=$($Response.Content)"
    Check $Name ($Response.Status -eq $Expected) $detail
}

function Check-ProblemDetails {
    param(
        [string]$Name,
        $Response,
        [int]$ExpectedStatus
    )

    $ok = $false
    $detail = "mediaType=$($Response.MediaType) body=$($Response.Content)"

    if ($Response.MediaType -eq 'application/problem+json') {
        try {
            $data = $Response.Content | ConvertFrom-Json
            $ok = ($data.status -eq $ExpectedStatus) -and (-not [string]::IsNullOrWhiteSpace($data.title))
        }
        catch {
            $ok = $false
        }
    }

    Check $Name $ok $detail
}

function Get-SqlcmdPath {
    $command = Get-Command sqlcmd -ErrorAction SilentlyContinue
    if (-not $command) {
        throw 'No se encontró sqlcmd. Instalá las herramientas de SQL Server o agregá sqlcmd al PATH.'
    }

    return $command.Source
}

function Invoke-SqlcmdChecked {
    param(
        [string]$Sql,
        [switch]$Scalar
    )

    $sqlcmdArgs = @(
        '-S', $script:Server,
        '-d', $script:Database,
        '-b',
        '-h', '-1',
        '-W',
        '-Q', "SET NOCOUNT ON; SET QUOTED_IDENTIFIER ON; SET ANSI_NULLS ON; $Sql"
    )

    $raw = & $script:SqlcmdPath @sqlcmdArgs 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "sqlcmd falló: $($raw -join [Environment]::NewLine)"
    }

    if (-not $Scalar) {
        return $raw
    }

    $line = @($raw | Where-Object { $_ -match '^\s*-?\d+\s*$' }) | Select-Object -First 1
    if (-not $line) {
        throw "No se pudo leer un valor numérico. Salida: $($raw -join [Environment]::NewLine)"
    }

    return [int]$line.Trim()
}

function New-QaDni {
    $script:DniSeed++
    return '22' + $script:DniSeed.ToString('00000000')
}

function New-PasswordHash {
    param([string]$Password)

    $salt = New-Object byte[] 16
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($salt)
    }
    finally {
        $rng.Dispose()
    }

    $kdf = New-Object System.Security.Cryptography.Rfc2898DeriveBytes(
        $Password,
        $salt,
        100000,
        [System.Security.Cryptography.HashAlgorithmName]::SHA256)
    try {
        $hash = $kdf.GetBytes(32)
    }
    finally {
        $kdf.Dispose()
    }

    return 'PBKDF2$100000$' + [Convert]::ToBase64String($salt) + '$' + [Convert]::ToBase64String($hash)
}

function ConvertTo-UtcDateTime {
    param([string]$Value)
    return ([DateTimeOffset]::Parse(
        $Value,
        [System.Globalization.CultureInfo]::InvariantCulture)).UtcDateTime
}

function New-ApiRequest {
    param(
        [string]$Method,
        [string]$Path,
        [object]$Body = $null,
        [string]$Token = $null,
        [hashtable]$Headers = $null
    )

    $uri = if ($Path -match '^https?://') { $Path } else { "$script:BaseUrl$Path" }

    $httpMethod = New-Object System.Net.Http.HttpMethod($Method.ToUpperInvariant())
    $request = New-Object System.Net.Http.HttpRequestMessage($httpMethod, $uri)
    [void]$request.Headers.Accept.ParseAdd('application/json')

    if ($Token) {
        $request.Headers.Authorization =
            New-Object System.Net.Http.Headers.AuthenticationHeaderValue('Bearer', $Token)
    }

    if ($Headers) {
        foreach ($key in $Headers.Keys) {
            [void]$request.Headers.TryAddWithoutValidation($key, [string]$Headers[$key])
        }
    }

    if ($null -ne $Body) {
        $json = if ($Body -is [string]) { $Body } else { $Body | ConvertTo-Json -Depth 8 -Compress }
        $request.Content = New-Object System.Net.Http.StringContent(
            $json,
            [System.Text.Encoding]::UTF8,
            'application/json')
    }

    return $request
}

function Convert-ApiResponse {
    param($Response)

    try {
        $content = $Response.Content.ReadAsStringAsync().GetAwaiter().GetResult()

        $responseHeaders = @{}
        foreach ($header in $Response.Headers) {
            $responseHeaders[$header.Key] = ($header.Value -join ',')
        }

        $mediaType = ''
        if ($null -ne $Response.Content.Headers.ContentType) {
            $mediaType = $Response.Content.Headers.ContentType.MediaType
        }

        return [pscustomobject]@{
            Status = [int]$Response.StatusCode
            Content = $content
            MediaType = $mediaType
            Headers = $responseHeaders
        }
    }
    finally {
        $Response.Dispose()
    }
}

function Invoke-Api {
    param(
        [string]$Method,
        [string]$Path,
        [object]$Body = $null,
        [string]$Token = $null,
        [hashtable]$Headers = $null
    )

    $request = $null
    try {
        $request = New-ApiRequest -Method $Method -Path $Path -Body $Body -Token $Token -Headers $Headers
        $response = $script:Client.SendAsync($request).GetAwaiter().GetResult()
        return Convert-ApiResponse $response
    }
    finally {
        if ($request) {
            $request.Dispose()
        }
    }
}

function Invoke-ApiParallel {
    param(
        [hashtable]$First,
        [hashtable]$Second
    )

    $request1 = $null
    $request2 = $null
    try {
        $request1 = New-ApiRequest @First
        $request2 = New-ApiRequest @Second

        $task1 = $script:Client.SendAsync($request1)
        $task2 = $script:Client.SendAsync($request2)

        $task1.Wait()
        $task2.Wait()

        return @(
            (Convert-ApiResponse $task1.Result),
            (Convert-ApiResponse $task2.Result)
        )
    }
    finally {
        if ($request1) {
            $request1.Dispose()
        }
        if ($request2) {
            $request2.Dispose()
        }
    }
}

function Get-JsonField {
    param(
        $Response,
        [string]$Field
    )

    if ([string]::IsNullOrWhiteSpace($Response.Content)) {
        return $null
    }

    $data = $Response.Content | ConvertFrom-Json
    return $data.$Field
}

function Remove-QaData {
    $cleanupPath = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\qa\cleanup-localdb.ps1'))

    if (-not (Test-Path -LiteralPath $cleanupPath)) {
        Check 'Limpieza QA: script cleanup-localdb.ps1 disponible' $false $cleanupPath
        return
    }

    try {
        $cleanupArgs = @(
            '-NoProfile',
            '-ExecutionPolicy', 'Bypass',
            '-File', $cleanupPath,
            '-Server', $script:Server,
            '-Database', $script:Database,
            '-Prefixes', $script:Prefix
        )

        $output = & powershell @cleanupArgs 2>&1
        $exitCode = $LASTEXITCODE

        if ($output) {
            $output | ForEach-Object { Write-Host ([string]$_) }
        }

        Check "Limpieza $($script:Prefix) (exit 0)" ($exitCode -eq 0) "exit=$exitCode"
    }
    catch {
        Check 'Limpieza QA ejecutada' $false $_.Exception.Message
    }
}

try {
    if ($script:Prefix -notmatch '^(front|qa)\d{2}\.$') {
        throw "Prefijo inválido: '$($script:Prefix)'. Se esperaba frontNN. o qaNN. (por ejemplo qa22.)."
    }

    $script:SqlcmdPath = Get-SqlcmdPath

    $handler = New-Object System.Net.Http.HttpClientHandler
    $handler.AllowAutoRedirect = $false
    $script:Client = New-Object System.Net.Http.HttpClient($handler)
    $script:Client.Timeout = [TimeSpan]::FromSeconds(30)

    $suffix = [Guid]::NewGuid().ToString('N').Substring(0, 8)
    $paciente1Email = "${Prefix}paciente1.$suffix@example.com"
    $paciente2Email = "${Prefix}paciente2.$suffix@example.com"
    $medico1Email = "${Prefix}medico1.$suffix@example.com"
    $medico2Email = "${Prefix}medico2.$suffix@example.com"
    $pacientePassword = 'Paciente12345'
    $medicoPassword = 'Medico12345'

    if ([string]::IsNullOrWhiteSpace($script:AdminPassword)) {
        $tempAdminEmail = "${Prefix}admin.$suffix@example.com"
        $tempAdminPassword = 'AdminQa22!' + $suffix
        $tempAdminHash = New-PasswordHash -Password $tempAdminPassword
        $tempAdminDni = New-QaDni

        Invoke-SqlcmdChecked -Sql @"
INSERT INTO [dbo].[Usuarios] ([Nombre], [Apellido], [Email], [Dni], [PasswordHash], [Estado], [RolId])
VALUES (N'Admin', N'Temporal QA22', N'$tempAdminEmail', N'$tempAdminDni', N'$tempAdminHash', 1, 1);
DECLARE @usuarioId int = SCOPE_IDENTITY();
INSERT INTO [dbo].[Administradores] ([UsuarioId], [Cargo])
VALUES (@usuarioId, N'Administrador temporal QA22');
"@ | Out-Null

        $script:AdminEmail = $tempAdminEmail
        $script:AdminPassword = $tempAdminPassword
        Write-Host "HG_ADMIN_PASSWORD no definida: se creó un admin temporal $tempAdminEmail (se elimina en la limpieza)." -ForegroundColor Yellow
    }

    Write-Section 'OpenAPI y Swagger UI'

    $openApi = Invoke-Api -Method GET -Path '/openapi/v1.json'
    Check-Status 'GET /openapi/v1.json' $openApi 200
    $openApiJson = $openApi.Content | ConvertFrom-Json
    Check 'OpenAPI declara securitySchemes.Bearer' ($null -ne $openApiJson.components.securitySchemes.Bearer)
    Check 'OpenAPI Bearer es http/bearer' (
        $openApiJson.components.securitySchemes.Bearer.type -eq 'http' -and
        $openApiJson.components.securitySchemes.Bearer.scheme -eq 'bearer')
    Check 'OpenAPI aplica seguridad global' ($openApiJson.security.Count -ge 1)

    $swagger = Invoke-Api -Method GET -Path '/swagger/index.html'
    Check-Status 'GET /swagger/index.html' $swagger 200

    Write-Section 'CORS'

    $preflightAllowed = Invoke-Api -Method OPTIONS -Path '/api/usuarios' -Headers @{
        Origin = 'http://localhost:5173'
        'Access-Control-Request-Method' = 'GET'
        'Access-Control-Request-Headers' = 'authorization'
    }
    Check-Status 'Preflight origen permitido' $preflightAllowed 204
    Check 'Preflight devuelve Access-Control-Allow-Origin' (
        $preflightAllowed.Headers['Access-Control-Allow-Origin'] -eq 'http://localhost:5173')
    Check 'Preflight devuelve métodos permitidos' (
        $preflightAllowed.Headers['Access-Control-Allow-Methods'] -match 'GET')

    $preflightBlocked = Invoke-Api -Method OPTIONS -Path '/api/usuarios' -Headers @{
        Origin = 'http://origen-no-permitido.example'
        'Access-Control-Request-Method' = 'GET'
    }
    Check 'Preflight origen no permitido no recibe ACAO' (
        -not $preflightBlocked.Headers.ContainsKey('Access-Control-Allow-Origin'))

    Write-Section 'Autenticación y usuarios QA'

    $adminLogin = Invoke-Api -Method POST -Path '/api/auth/login' -Body @{
        email = $script:AdminEmail
        password = $script:AdminPassword
    }
    Check-Status 'Login admin' $adminLogin 200
    $adminToken = Get-JsonField $adminLogin 'token'
    Check 'Login admin devuelve token' (-not [string]::IsNullOrWhiteSpace($adminToken))
    Check 'Login admin devuelve rol Administrador' ((Get-JsonField $adminLogin 'rol') -eq 'Administrador')

    $badLogin = Invoke-Api -Method POST -Path '/api/auth/login' -Body @{
        email = $script:AdminEmail
        password = 'PasswordIncorrecta123'
    }
    Check-Status 'Login con contraseña inválida' $badLogin 401
    Check-ProblemDetails 'Login inválido responde ProblemDetails' $badLogin 401

    $register1 = Invoke-Api -Method POST -Path '/api/auth/register' -Body @{
        nombre = 'Paciente'
        apellido = 'QA22 Uno'
        email = $paciente1Email
        dni = New-QaDni
        password = $pacientePassword
        fechaNacimiento = '1990-05-10'
        direccion = 'Calle QA22 123'
        telefono = '1144556677'
        obraSocial = 'OSDE'
        numeroAfiliado = 'QA22-001'
    }
    Check-Status 'Registro de paciente QA 1' $register1 201
    $paciente1Token = Get-JsonField $register1 'token'
    Check 'Registro paciente QA 1 devuelve token' (-not [string]::IsNullOrWhiteSpace($paciente1Token))
    Check 'Registro paciente QA 1 devuelve rol Paciente' ((Get-JsonField $register1 'rol') -eq 'Paciente')

    $paciente1Login = Invoke-Api -Method POST -Path '/api/auth/login' -Body @{
        email = $paciente1Email
        password = $pacientePassword
    }
    Check-Status 'Login del paciente QA 1' $paciente1Login 200

    $register2 = Invoke-Api -Method POST -Path '/api/auth/register' -Body @{
        nombre = 'Paciente'
        apellido = 'QA22 Dos'
        email = $paciente2Email
        dni = New-QaDni
        password = $pacientePassword
        fechaNacimiento = '1992-08-20'
        direccion = 'Calle QA22 456'
        telefono = '1144556688'
        obraSocial = 'Swiss Medical'
        numeroAfiliado = 'QA22-002'
    }
    Check-Status 'Registro de paciente QA 2' $register2 201
    $paciente2Token = Get-JsonField $register2 'token'
    Check 'Registro paciente QA 2 devuelve token' (-not [string]::IsNullOrWhiteSpace($paciente2Token))

    $mePaciente1 = Invoke-Api -Method GET -Path '/api/usuarios/me' -Token $paciente1Token
    Check-Status 'GET /api/usuarios/me con paciente QA 1' $mePaciente1 200
    Check 'Perfil paciente QA 1 corresponde al email registrado' (
        (Get-JsonField $mePaciente1 'email') -eq $paciente1Email)
    $paciente1UsuarioId = Get-JsonField $mePaciente1 'id'
    $paciente1Id = Get-JsonField $mePaciente1 'pacienteId'
    Check 'Perfil paciente QA 1 devuelve pacienteId' ($paciente1Id -gt 0)

    $mePaciente2 = Invoke-Api -Method GET -Path '/api/usuarios/me' -Token $paciente2Token
    Check-Status 'GET /api/usuarios/me con paciente QA 2' $mePaciente2 200
    $paciente2UsuarioId = Get-JsonField $mePaciente2 'id'
    $paciente2Id = Get-JsonField $mePaciente2 'pacienteId'
    Check 'Perfil paciente QA 2 devuelve pacienteId' ($paciente2Id -gt 0)

    $crearMedico1 = Invoke-Api -Method POST -Path '/api/usuarios' -Token $adminToken -Body @{
        nombre = 'Médico'
        apellido = 'QA22 Uno'
        email = $medico1Email
        dni = New-QaDni
        password = $medicoPassword
        rolId = 2
        matricula = "MP-QA22-1-$suffix"
        telefonoContacto = '1144550001'
    }
    Check-Status 'POST /api/usuarios (Médico QA 1)' $crearMedico1 201
    $medico1UsuarioId = Get-JsonField $crearMedico1 'id'
    Check 'Alta de médico QA 1 devuelve Id' ($medico1UsuarioId -gt 0)

    $crearMedico2 = Invoke-Api -Method POST -Path '/api/usuarios' -Token $adminToken -Body @{
        nombre = 'Médico'
        apellido = 'QA22 Dos'
        email = $medico2Email
        dni = New-QaDni
        password = $medicoPassword
        rolId = 2
        matricula = "MP-QA22-2-$suffix"
        telefonoContacto = '1144550002'
    }
    Check-Status 'POST /api/usuarios (Médico QA 2)' $crearMedico2 201
    $medico2UsuarioId = Get-JsonField $crearMedico2 'id'

    $medico1Login = Invoke-Api -Method POST -Path '/api/auth/login' -Body @{
        email = $medico1Email
        password = $medicoPassword
    }
    Check-Status 'Login del médico QA 1' $medico1Login 200
    $medico1Token = Get-JsonField $medico1Login 'token'

    $meMedico1 = Invoke-Api -Method GET -Path '/api/usuarios/me' -Token $medico1Token
    Check-Status 'GET /api/usuarios/me con médico QA 1' $meMedico1 200
    $medicoId1 = Get-JsonField $meMedico1 'medicoId'
    Check 'Perfil médico QA 1 devuelve medicoId' ($medicoId1 -gt 0)

    $medico2Login = Invoke-Api -Method POST -Path '/api/auth/login' -Body @{
        email = $medico2Email
        password = $medicoPassword
    }
    Check-Status 'Login del médico QA 2' $medico2Login 200
    $medico2Token = Get-JsonField $medico2Login 'token'

    $meMedico2 = Invoke-Api -Method GET -Path '/api/usuarios/me' -Token $medico2Token
    Check-Status 'GET /api/usuarios/me con médico QA 2' $meMedico2 200
    $medicoId2 = Get-JsonField $meMedico2 'medicoId'
    Check 'Perfil médico QA 2 devuelve medicoId' ($medicoId2 -gt 0)

    Write-Section 'Usuarios, roles y perfiles (regresión 001)'

    $sinToken = Invoke-Api -Method GET -Path '/api/usuarios'
    Check-Status 'GET /api/usuarios sin token' $sinToken 401
    Check-ProblemDetails '401 sin token responde ProblemDetails' $sinToken 401

    $tokenInvalido = Invoke-Api -Method GET -Path '/api/usuarios/me' -Token 'esto.no.es.un.jwt'
    Check-Status 'GET /api/usuarios/me con token inválido' $tokenInvalido 401

    $listadoPaciente = Invoke-Api -Method GET -Path '/api/usuarios' -Token $paciente1Token
    Check-Status 'GET /api/usuarios con paciente (403)' $listadoPaciente 403
    Check-ProblemDetails '403 por rol responde ProblemDetails' $listadoPaciente 403

    $listadoMedico = Invoke-Api -Method GET -Path '/api/usuarios' -Token $medico1Token
    Check-Status 'GET /api/usuarios con médico (403)' $listadoMedico 403

    $listadoAdmin = Invoke-Api -Method GET -Path '/api/usuarios' -Token $adminToken
    Check-Status 'GET /api/usuarios con admin' $listadoAdmin 200

    $updateMePaciente = Invoke-Api -Method PUT -Path '/api/usuarios/me' -Token $paciente1Token -Body @{
        nombre = 'Paciente'
        apellido = 'QA22 Uno'
        email = $paciente1Email
        dni = (Get-JsonField $mePaciente1 'dni')
        fechaNacimiento = '1990-05-10'
        direccion = 'Direccion QA22 Actualizada 789'
        telefono = '1144556677'
        obraSocial = 'OSDE'
        numeroAfiliado = 'QA22-001'
    }
    Check-Status 'PUT /api/usuarios/me con paciente QA 1' $updateMePaciente 200
    Check 'PUT /me persiste la dirección' (
        (Get-JsonField $updateMePaciente 'direccion') -eq 'Direccion QA22 Actualizada 789')

    $duplicadoEmail = Invoke-Api -Method POST -Path '/api/usuarios' -Token $adminToken -Body @{
        nombre = 'Médico'
        apellido = 'Duplicado'
        email = $medico1Email
        dni = New-QaDni
        password = $medicoPassword
        rolId = 2
        matricula = "MP-QA22-DUP-$suffix"
        telefonoContacto = '1144550000'
    }
    Check-Status 'POST /api/usuarios con email duplicado' $duplicadoEmail 409
    Check-ProblemDetails '409 por email duplicado responde ProblemDetails' $duplicadoEmail 409

    $passwordCorta = Invoke-Api -Method POST -Path '/api/usuarios' -Token $adminToken -Body @{
        nombre = 'Médico'
        apellido = 'PasswordCorta'
        email = "${Prefix}corta.$suffix@example.com"
        dni = New-QaDni
        password = '123'
        rolId = 2
        matricula = "MP-QA22-CORTA-$suffix"
        telefonoContacto = '1144550000'
    }
    Check-Status 'POST /api/usuarios con contraseña corta' $passwordCorta 400

    $crearPacienteAdmin = Invoke-Api -Method POST -Path '/api/usuarios' -Token $adminToken -Body @{
        nombre = 'Paciente'
        apellido = 'No Permitido'
        email = "${Prefix}adminpac.$suffix@example.com"
        dni = New-QaDni
        password = $pacientePassword
        rolId = 3
        fechaNacimiento = '1990-01-01'
    }
    Check-Status 'POST /api/usuarios rechaza alta de Paciente' $crearPacienteAdmin 400

    $actualizarMedico = Invoke-Api -Method PUT -Path "/api/usuarios/$medico1UsuarioId" -Token $adminToken -Body @{
        nombre = 'Médico'
        apellido = 'QA22 Uno Actualizado'
        email = $medico1Email
        dni = (Get-JsonField $meMedico1 'dni')
        estado = 'Activo'
        matricula = "MP-QA22-1-$suffix"
        telefonoContacto = '1144550000'
    }
    Check-Status 'PUT /api/usuarios/{id}' $actualizarMedico 200
    Check 'PUT actualiza el apellido' (
        (Get-JsonField $actualizarMedico 'apellido') -eq 'QA22 Uno Actualizado')

    $usuarioInexistente = Invoke-Api -Method GET -Path '/api/usuarios/999999' -Token $adminToken
    Check-Status 'GET /api/usuarios/{id} inexistente' $usuarioInexistente 404
    Check-ProblemDetails '404 de usuario responde ProblemDetails' $usuarioInexistente 404

    $estadoInvalido = Invoke-Api -Method PATCH -Path "/api/usuarios/$medico1UsuarioId/estado" -Token $adminToken -Body @{
        estado = 'Pendiente'
    }
    Check-Status 'PATCH estado de usuario inválido' $estadoInvalido 400

    Write-Section 'Especialidades (002)'

    $especialidades = Invoke-Api -Method GET -Path '/api/especialidades' -Token $paciente1Token
    Check-Status 'GET /api/especialidades autenticado' $especialidades 200
    $especialidadesRaw = $especialidades.Content | ConvertFrom-Json
    $especialidadesData = @($especialidadesRaw)
    $seedEspecialidades = @($especialidadesData | Where-Object { $_.id -in @(1, 2, 3, 4) })
    Check 'Catálogo conserva las 4 especialidades seed' ($seedEspecialidades.Count -eq 4)

    $crearEspecialidadPaciente = Invoke-Api -Method POST -Path '/api/especialidades' -Token $paciente1Token -Body @{
        nombre = "${Prefix}No permitido $suffix"
        descripcion = 'Sin permiso'
        duracionTurnoMinutos = 30
        activa = $true
    }
    Check-Status 'POST /api/especialidades con paciente (403)' $crearEspecialidadPaciente 403

    $especialidadNombre = "${Prefix}Especialidad QA $suffix"
    $crearEspecialidad = Invoke-Api -Method POST -Path '/api/especialidades' -Token $adminToken -Body @{
        nombre = $especialidadNombre
        descripcion = 'Especialidad temporal QA22'
        duracionTurnoMinutos = 30
        activa = $true
    }
    Check-Status 'POST /api/especialidades (Administrador)' $crearEspecialidad 201
    $especialidadId = Get-JsonField $crearEspecialidad 'id'
    Check 'Alta de especialidad QA devuelve Id' ($especialidadId -gt 0)

    $especialidadDuplicada = Invoke-Api -Method POST -Path '/api/especialidades' -Token $adminToken -Body @{
        nombre = $especialidadNombre
        descripcion = 'Duplicada'
        duracionTurnoMinutos = 30
        activa = $true
    }
    Check-Status 'POST /api/especialidades duplicada (409)' $especialidadDuplicada 409

    $especialidadDuracionInvalida = Invoke-Api -Method POST -Path '/api/especialidades' -Token $adminToken -Body @{
        nombre = "${Prefix}Duración inválida $suffix"
        descripcion = 'Duración fuera de rango'
        duracionTurnoMinutos = 1
        activa = $true
    }
    Check-Status 'POST /api/especialidades con duración inválida (400)' $especialidadDuracionInvalida 400

    $actualizarEspecialidad = Invoke-Api -Method PUT -Path "/api/especialidades/$especialidadId" -Token $adminToken -Body @{
        nombre = $especialidadNombre
        descripcion = 'Especialidad temporal QA22 actualizada'
        duracionTurnoMinutos = 30
        activa = $true
    }
    Check-Status 'PUT /api/especialidades/{id}' $actualizarEspecialidad 200

    $desactivarEspecialidad = Invoke-Api -Method PATCH -Path "/api/especialidades/$especialidadId/estado" -Token $adminToken -Body @{
        activa = $false
    }
    Check-Status 'PATCH /api/especialidades/{id}/estado (Inactiva)' $desactivarEspecialidad 204

    $disponiblesEspecialidadInactiva = Invoke-Api -Method GET -Path "/api/turnos/disponibles?medicoId=$medicoId1&especialidadId=$especialidadId&fecha=2099-01-07" -Token $paciente1Token
    Check-Status 'GET /api/turnos/disponibles con especialidad inactiva (400)' $disponiblesEspecialidadInactiva 400

    $reservarEspecialidadInactiva = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente1Token -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        fechaHoraInicio = '2099-01-07T12:00:00Z'
        motivoConsulta = 'Especialidad inactiva'
    }
    Check-Status 'POST /api/turnos con especialidad inactiva (400)' $reservarEspecialidadInactiva 400

    $reactivarEspecialidad = Invoke-Api -Method PATCH -Path "/api/especialidades/$especialidadId/estado" -Token $adminToken -Body @{
        activa = $true
    }
    Check-Status 'PATCH /api/especialidades/{id}/estado (Activa)' $reactivarEspecialidad 204

    $especialidadInexistente = Invoke-Api -Method GET -Path '/api/especialidades/999999' -Token $adminToken
    Check-Status 'GET /api/especialidades/{id} inexistente' $especialidadInexistente 404

    Write-Section 'Disponibilidades (002)'

    $tz = [TimeZoneInfo]::FindSystemTimeZoneById('Argentina Standard Time')
    $localNow = [TimeZoneInfo]::ConvertTimeFromUtc([DateTime]::UtcNow, $tz)
    $fechaLocal = $localNow.Date.AddDays(14)
    $diaSemanaId = [int]$fechaLocal.DayOfWeek
    if ($diaSemanaId -eq 0) { $diaSemanaId = 7 }
    $diaNombre = switch ($diaSemanaId) {
        1 { 'Lunes' }
        2 { 'Martes' }
        3 { 'Miercoles' }
        4 { 'Jueves' }
        5 { 'Viernes' }
        6 { 'Sabado' }
        7 { 'Domingo' }
    }
    $fechaLocalTexto = $fechaLocal.ToString('yyyy-MM-dd')

    $slotLocal09 = [DateTime]::SpecifyKind($fechaLocal.AddHours(9), [DateTimeKind]::Unspecified)
    $slotLocal0930 = [DateTime]::SpecifyKind($fechaLocal.AddHours(9).AddMinutes(30), [DateTimeKind]::Unspecified)
    $slotLocal10 = [DateTime]::SpecifyKind($fechaLocal.AddHours(10), [DateTimeKind]::Unspecified)
    $slotLocal1030 = [DateTime]::SpecifyKind($fechaLocal.AddHours(10).AddMinutes(30), [DateTimeKind]::Unspecified)
    $slotLocal11 = [DateTime]::SpecifyKind($fechaLocal.AddHours(11), [DateTimeKind]::Unspecified)
    $slotLocal1130 = [DateTime]::SpecifyKind($fechaLocal.AddHours(11).AddMinutes(30), [DateTimeKind]::Unspecified)
    $slotLocal13 = [DateTime]::SpecifyKind($fechaLocal.AddHours(13), [DateTimeKind]::Unspecified)

    $slotUtc09 = [TimeZoneInfo]::ConvertTimeToUtc($slotLocal09, $tz)
    $slotUtc0930 = [TimeZoneInfo]::ConvertTimeToUtc($slotLocal0930, $tz)
    $slotUtc10 = [TimeZoneInfo]::ConvertTimeToUtc($slotLocal10, $tz)
    $slotUtc1030 = [TimeZoneInfo]::ConvertTimeToUtc($slotLocal1030, $tz)
    $slotUtc11 = [TimeZoneInfo]::ConvertTimeToUtc($slotLocal11, $tz)
    $slotUtc1130 = [TimeZoneInfo]::ConvertTimeToUtc($slotLocal1130, $tz)
    $slotUtc13 = [TimeZoneInfo]::ConvertTimeToUtc($slotLocal13, $tz)
    $slotIso09 = $slotUtc09.ToString('yyyy-MM-ddTHH:mm:ssZ')
    $slotIso0930 = $slotUtc0930.ToString('yyyy-MM-ddTHH:mm:ssZ')
    $slotIso10 = $slotUtc10.ToString('yyyy-MM-ddTHH:mm:ssZ')
    $slotIso1030 = $slotUtc1030.ToString('yyyy-MM-ddTHH:mm:ssZ')
    $slotIso11 = $slotUtc11.ToString('yyyy-MM-ddTHH:mm:ssZ')
    $slotIso1130 = $slotUtc1130.ToString('yyyy-MM-ddTHH:mm:ssZ')
    $slotIso13 = $slotUtc13.ToString('yyyy-MM-ddTHH:mm:ssZ')

    $crearDisponibilidadPaciente = Invoke-Api -Method POST -Path '/api/disponibilidades' -Token $paciente1Token -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        dia = $diaNombre
        horaInicio = '09:00:00'
        horaFin = '12:00:00'
        activa = $true
    }
    Check-Status 'POST /api/disponibilidades con paciente (403)' $crearDisponibilidadPaciente 403

    $crearDisponibilidad = Invoke-Api -Method POST -Path '/api/disponibilidades' -Token $adminToken -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        dia = $diaNombre
        horaInicio = '09:00:00'
        horaFin = '12:00:00'
        activa = $true
    }
    Check-Status 'POST /api/disponibilidades (Administrador)' $crearDisponibilidad 201
    $disponibilidadId = Get-JsonField $crearDisponibilidad 'id'
    Check 'Alta de disponibilidad QA devuelve Id' ($disponibilidadId -gt 0)

    $disponibilidadSuperpuesta = Invoke-Api -Method POST -Path '/api/disponibilidades' -Token $adminToken -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        dia = $diaNombre
        horaInicio = '10:00:00'
        horaFin = '11:00:00'
        activa = $true
    }
    Check-Status 'POST /api/disponibilidades superpuesta (409)' $disponibilidadSuperpuesta 409

    $disponibilidadAjeno = Invoke-Api -Method POST -Path '/api/disponibilidades' -Token $medico2Token -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        dia = $diaNombre
        horaInicio = '13:00:00'
        horaFin = '14:00:00'
        activa = $true
    }
    Check-Status 'POST /api/disponibilidades de otro médico (403)' $disponibilidadAjeno 403

    $listarDisponibilidades = Invoke-Api -Method GET -Path "/api/disponibilidades?medicoId=$medicoId1&soloActivas=true" -Token $paciente1Token
    Check-Status 'GET /api/disponibilidades por médico' $listarDisponibilidades 200
    $disponibilidadesRaw = $listarDisponibilidades.Content | ConvertFrom-Json
    $disponibilidadesData = @($disponibilidadesRaw)
    Check 'Listado de disponibilidades incluye la franja QA' (
        @($disponibilidadesData | Where-Object { $_.id -eq $disponibilidadId }).Count -eq 1)

    $actualizarDisponibilidad = Invoke-Api -Method PUT -Path "/api/disponibilidades/$disponibilidadId" -Token $adminToken -Body @{
        especialidadId = $especialidadId
        dia = $diaNombre
        horaInicio = '09:00:00'
        horaFin = '12:00:00'
        activa = $true
    }
    Check-Status 'PUT /api/disponibilidades/{id}' $actualizarDisponibilidad 200

    $desactivarDisponibilidad = Invoke-Api -Method PATCH -Path "/api/disponibilidades/$disponibilidadId/estado" -Token $adminToken -Body @{
        activa = $false
    }
    Check-Status 'PATCH /api/disponibilidades/{id}/estado (Inactiva)' $desactivarDisponibilidad 204

    $reactivarDisponibilidad = Invoke-Api -Method PATCH -Path "/api/disponibilidades/$disponibilidadId/estado" -Token $adminToken -Body @{
        activa = $true
    }
    Check-Status 'PATCH /api/disponibilidades/{id}/estado (Activa)' $reactivarDisponibilidad 204

    Write-Section 'Turnos (002)'

    $turnosDisponibles = Invoke-Api -Method GET -Path "/api/turnos/disponibles?medicoId=$medicoId1&especialidadId=$especialidadId&fecha=$fechaLocalTexto" -Token $paciente1Token
    Check-Status 'GET /api/turnos/disponibles' $turnosDisponibles 200
    $turnosDisponiblesRaw = $turnosDisponibles.Content | ConvertFrom-Json
    $turnosDisponiblesData = @($turnosDisponiblesRaw)
    $slotEncontrado = $false
    foreach ($disponible in $turnosDisponiblesData) {
        $inicio = ConvertTo-UtcDateTime $disponible.fechaHoraInicio
        if ([Math]::Abs(($inicio - $slotUtc09).TotalMinutes) -lt 1) {
            $slotEncontrado = $true
        }
    }
    Check 'Franjas disponibles incluyen el slot esperado' $slotEncontrado

    $disponiblesMedicoIdInvalido = Invoke-Api -Method GET -Path "/api/turnos/disponibles?medicoId=0&especialidadId=$especialidadId&fecha=$fechaLocalTexto" -Token $paciente1Token
    Check-Status 'GET /api/turnos/disponibles con medicoId invalido (400)' $disponiblesMedicoIdInvalido 400

    $disponiblesMedicoInexistente = Invoke-Api -Method GET -Path "/api/turnos/disponibles?medicoId=999999&especialidadId=$especialidadId&fecha=$fechaLocalTexto" -Token $paciente1Token
    Check-Status 'GET /api/turnos/disponibles con medico inexistente (404)' $disponiblesMedicoInexistente 404

    $disponiblesEspecialidadIdInvalida = Invoke-Api -Method GET -Path "/api/turnos/disponibles?medicoId=$medicoId1&especialidadId=0&fecha=$fechaLocalTexto" -Token $paciente1Token
    Check-Status 'GET /api/turnos/disponibles con especialidadId invalido (400)' $disponiblesEspecialidadIdInvalida 400

    $disponiblesEspecialidadInexistente = Invoke-Api -Method GET -Path "/api/turnos/disponibles?medicoId=$medicoId1&especialidadId=999999&fecha=$fechaLocalTexto" -Token $paciente1Token
    Check-Status 'GET /api/turnos/disponibles con especialidad inexistente (404)' $disponiblesEspecialidadInexistente 404

    $reservarComoMedico = Invoke-Api -Method POST -Path '/api/turnos' -Token $medico1Token -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        fechaHoraInicio = $slotIso09
        motivoConsulta = 'No permitido para médico'
    }
    Check-Status 'POST /api/turnos con médico (403)' $reservarComoMedico 403

    $reservarMedicoIdInvalido = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente1Token -Body @{
        medicoId = 0
        especialidadId = $especialidadId
        fechaHoraInicio = $slotIso09
        motivoConsulta = 'Medico invalido'
    }
    Check-Status 'POST /api/turnos con medicoId invalido (400)' $reservarMedicoIdInvalido 400

    $reservarMedicoInexistente = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente1Token -Body @{
        medicoId = 999999
        especialidadId = $especialidadId
        fechaHoraInicio = $slotIso09
        motivoConsulta = 'Medico inexistente'
    }
    Check-Status 'POST /api/turnos con medico inexistente (404)' $reservarMedicoInexistente 404

    $reservarEspecialidadIdInvalida = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente1Token -Body @{
        medicoId = $medicoId1
        especialidadId = 0
        fechaHoraInicio = $slotIso09
        motivoConsulta = 'Especialidad invalida'
    }
    Check-Status 'POST /api/turnos con especialidadId invalido (400)' $reservarEspecialidadIdInvalida 400

    $reservarEspecialidadInexistente = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente1Token -Body @{
        medicoId = $medicoId1
        especialidadId = 999999
        fechaHoraInicio = $slotIso09
        motivoConsulta = 'Especialidad inexistente'
    }
    Check-Status 'POST /api/turnos con especialidad inexistente (404)' $reservarEspecialidadInexistente 404

    $reservarMotivoExcesivo = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente1Token -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        fechaHoraInicio = $slotIso1130
        motivoConsulta = ('x' * 501)
    }
    Check-Status 'POST /api/turnos con motivoConsulta de 501 caracteres (400)' $reservarMotivoExcesivo 400

    $reservarParaOtroPaciente = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente1Token -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        pacienteId = $paciente2Id
        fechaHoraInicio = $slotIso1130
        motivoConsulta = 'Reserva para otro paciente'
    }
    Check-Status 'POST /api/turnos de paciente para otro paciente (403)' $reservarParaOtroPaciente 403

    $reservarPasado = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente1Token -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        fechaHoraInicio = '2020-01-01T12:00:00Z'
        motivoConsulta = 'Turno pasado'
    }
    Check-Status 'POST /api/turnos en el pasado (400)' $reservarPasado 400

    $crearTurno1 = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente1Token -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        fechaHoraInicio = $slotIso09
        motivoConsulta = 'Control QA22'
    }
    Check-Status 'POST /api/turnos (Paciente QA 1)' $crearTurno1 201
    $turno1Id = Get-JsonField $crearTurno1 'id'
    Check 'Alta de turno QA 1 devuelve Id' ($turno1Id -gt 0)
    Check 'Turno QA 1 queda Reservado' ((Get-JsonField $crearTurno1 'estado') -eq 'Reservado')
    Check 'Turno QA 1 pertenece al paciente QA 1' ((Get-JsonField $crearTurno1 'pacienteId') -eq $paciente1Id)

    $turnoSuperpuesto = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente2Token -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        fechaHoraInicio = $slotIso09
        motivoConsulta = 'Solapado'
    }
    Check-Status 'POST /api/turnos en slot ocupado (409)' $turnoSuperpuesto 409
    Check-ProblemDetails '409 por turno ocupado responde ProblemDetails' $turnoSuperpuesto 409

    $crearTurno2 = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente2Token -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        fechaHoraInicio = $slotIso10
        motivoConsulta = 'Control QA22 turno 2'
    }
    Check-Status 'POST /api/turnos (Paciente QA 2)' $crearTurno2 201
    $turno2Id = Get-JsonField $crearTurno2 'id'

    $obtenerTurnoPaciente1 = Invoke-Api -Method GET -Path "/api/turnos/$turno1Id" -Token $paciente1Token
    Check 'GET /api/turnos/{id} serializa fechaHoraInicio en UTC (Z)' (
        $obtenerTurnoPaciente1.Content -match '"fechaHoraInicio":"[^"]+Z"')
    Check 'GET /api/turnos/{id} serializa fechaCreacion en UTC (Z)' (
        $obtenerTurnoPaciente1.Content -match '"fechaCreacion":"[^"]+Z"')
    Check 'GET /api/turnos/{id} serializa fechaActualizacion en UTC (Z)' (
        $obtenerTurnoPaciente1.Content -match '"fechaActualizacion":"[^"]+Z"')
    Check-Status 'GET /api/turnos/{id} con paciente dueño' $obtenerTurnoPaciente1 200

    $obtenerTurnoPaciente2 = Invoke-Api -Method GET -Path "/api/turnos/$turno1Id" -Token $paciente2Token
    Check-Status 'GET /api/turnos/{id} con otro paciente (403)' $obtenerTurnoPaciente2 403

    $obtenerTurnoMedico1 = Invoke-Api -Method GET -Path "/api/turnos/$turno1Id" -Token $medico1Token
    Check-Status 'GET /api/turnos/{id} con médico dueño' $obtenerTurnoMedico1 200

    $obtenerTurnoMedico2 = Invoke-Api -Method GET -Path "/api/turnos/$turno1Id" -Token $medico2Token
    Check-Status 'GET /api/turnos/{id} con otro médico (403)' $obtenerTurnoMedico2 403

    $obtenerTurnoAdmin = Invoke-Api -Method GET -Path "/api/turnos/$turno1Id" -Token $adminToken
    Check-Status 'GET /api/turnos/{id} con admin' $obtenerTurnoAdmin 200

    $turnoInexistente = Invoke-Api -Method GET -Path '/api/turnos/999999' -Token $adminToken
    Check-Status 'GET /api/turnos/{id} inexistente' $turnoInexistente 404

    $turnosPaciente1 = Invoke-Api -Method GET -Path "/api/turnos/paciente/$paciente1Id" -Token $paciente1Token
    Check 'GET /api/turnos/paciente/{id} serializa fechas en UTC (Z)' (
        $turnosPaciente1.Content -match '"fechaHoraInicio":"[^"]+Z"' -and
        $turnosPaciente1.Content -match '"fechaHoraFin":"[^"]+Z"')
    Check-Status 'GET /api/turnos/paciente/{id} con paciente dueño' $turnosPaciente1 200

    $turnosPacienteAjeno = Invoke-Api -Method GET -Path "/api/turnos/paciente/$paciente1Id" -Token $paciente2Token
    Check-Status 'GET /api/turnos/paciente/{id} con otro paciente (403)' $turnosPacienteAjeno 403

    $turnosPacienteMedico = Invoke-Api -Method GET -Path "/api/turnos/paciente/$paciente1Id" -Token $medico1Token
    Check-Status 'GET /api/turnos/paciente/{id} con médico (403)' $turnosPacienteMedico 403

    $turnosPacienteAdmin = Invoke-Api -Method GET -Path "/api/turnos/paciente/$paciente1Id" -Token $adminToken
    Check-Status 'GET /api/turnos/paciente/{id} con admin' $turnosPacienteAdmin 200

    $turnosMedico1 = Invoke-Api -Method GET -Path "/api/turnos/medico/$medicoId1" -Token $medico1Token
    Check-Status 'GET /api/turnos/medico/{id} con médico dueño' $turnosMedico1 200

    $turnosMedicoAjeno = Invoke-Api -Method GET -Path "/api/turnos/medico/$medicoId1" -Token $medico2Token
    Check-Status 'GET /api/turnos/medico/{id} con otro médico (403)' $turnosMedicoAjeno 403

    $turnosMedicoPaciente = Invoke-Api -Method GET -Path "/api/turnos/medico/$medicoId1" -Token $paciente1Token
    Check-Status 'GET /api/turnos/medico/{id} con paciente (403)' $turnosMedicoPaciente 403

    $turnosMedicoAdmin = Invoke-Api -Method GET -Path "/api/turnos/medico/$medicoId1" -Token $adminToken
    Check-Status 'GET /api/turnos/medico/{id} con admin' $turnosMedicoAdmin 200

    $reprogramarOcupado = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/reprogramar" -Token $paciente1Token -Body @{
        nuevaFechaHoraInicio = $slotIso10
    }
    Check-Status 'PATCH /api/turnos/{id}/reprogramar a horario ocupado (409)' $reprogramarOcupado 409

    $reprogramarPasado = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/reprogramar" -Token $paciente1Token -Body @{
        nuevaFechaHoraInicio = '2020-01-02T12:00:00Z'
    }
    Check-Status 'PATCH /api/turnos/{id}/reprogramar al pasado (400)' $reprogramarPasado 400

    $reprogramarFueraDisponibilidad = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/reprogramar" -Token $paciente1Token -Body @{
        nuevaFechaHoraInicio = $slotIso13
    }
    Check-Status 'PATCH /api/turnos/{id}/reprogramar fuera de disponibilidad (400)' $reprogramarFueraDisponibilidad 400

    $reprogramarAjeno = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/reprogramar" -Token $paciente2Token -Body @{
        nuevaFechaHoraInicio = $slotIso0930
    }
    Check-Status 'PATCH /api/turnos/{id}/reprogramar con otro paciente (403)' $reprogramarAjeno 403

    $reprogramarValido = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/reprogramar" -Token $paciente1Token -Body @{
        nuevaFechaHoraInicio = $slotIso0930
    }
    Check-Status 'PATCH /api/turnos/{id}/reprogramar válido' $reprogramarValido 200
    $inicioReprogramado = ConvertTo-UtcDateTime (Get-JsonField $reprogramarValido 'fechaHoraInicio')
    Check 'Reprogramación actualiza la fecha de inicio' (
        [Math]::Abs(($inicioReprogramado - $slotUtc0930).TotalMinutes) -lt 1)

    $cancelarAjeno = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/cancelar" -Token $paciente2Token -Body @{
        motivo = 'No es dueño'
    }
    Check-Status 'PATCH /api/turnos/{id}/cancelar con otro paciente (403)' $cancelarAjeno 403

    $cancelarTurno2 = Invoke-Api -Method PATCH -Path "/api/turnos/$turno2Id/cancelar" -Token $paciente2Token -Body @{
        motivo = 'Cancelado en QA22'
    }
    Check-Status 'PATCH /api/turnos/{id}/cancelar con paciente dueño' $cancelarTurno2 200
    Check 'Turno cancelado queda en estado Cancelado' ((Get-JsonField $cancelarTurno2 'estado') -eq 'Cancelado')

    $recancelarTurno2 = Invoke-Api -Method PATCH -Path "/api/turnos/$turno2Id/cancelar" -Token $paciente2Token -Body @{
        motivo = 'Segunda cancelación'
    }
    Check-Status 'PATCH /api/turnos/{id}/cancelar sobre turno finalizado (400)' $recancelarTurno2 400

    $reprogramarCancelado = Invoke-Api -Method PATCH -Path "/api/turnos/$turno2Id/reprogramar" -Token $paciente2Token -Body @{
        nuevaFechaHoraInicio = $slotIso0930
    }
    Check-Status 'PATCH /api/turnos/{id}/reprogramar cancelado (400)' $reprogramarCancelado 400

    $crearTurno3 = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente1Token -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        fechaHoraInicio = $slotIso1130
        motivoConsulta = ('x' * 500)
    }
    Check-Status 'POST /api/turnos con motivoConsulta de 500 caracteres' $crearTurno3 201
    $turno3Id = Get-JsonField $crearTurno3 'id'
    Check 'Alta con motivoConsulta de 500 caracteres devuelve Id' ($turno3Id -gt 0)
    Check 'MotivoConsulta de 500 caracteres se persiste completo' (
        (Get-JsonField $crearTurno3 'motivoConsulta').Length -eq 500)

    $cancelarTurno3MedicoAjeno = Invoke-Api -Method PATCH -Path "/api/turnos/$turno3Id/cancelar" -Token $medico2Token -Body @{
        motivo = 'No es su turno'
    }
    Check-Status 'PATCH /api/turnos/{id}/cancelar con otro medico (403)' $cancelarTurno3MedicoAjeno 403

    $cancelarTurno3Admin = Invoke-Api -Method PATCH -Path "/api/turnos/$turno3Id/cancelar" -Token $adminToken -Body @{
        motivo = 'Cancelado por administrador'
    }
    Check-Status 'PATCH /api/turnos/{id}/cancelar con administrador' $cancelarTurno3Admin 200
    Check 'Turno cancelado por administrador queda Cancelado' ((Get-JsonField $cancelarTurno3Admin 'estado') -eq 'Cancelado')

    $crearTurno4 = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente2Token -Body @{
        medicoId = $medicoId1
        especialidadId = $especialidadId
        fechaHoraInicio = $slotIso1030
        motivoConsulta = 'Turno QA extra para cancelacion'
    }
    Check-Status 'POST /api/turnos (turno QA extra)' $crearTurno4 201
    $turno4Id = Get-JsonField $crearTurno4 'id'

    $cancelarTurno4MotivoExcesivo = Invoke-Api -Method PATCH -Path "/api/turnos/$turno4Id/cancelar" -Token $paciente2Token -Body @{
        motivo = ('y' * 501)
    }
    Check-Status 'PATCH /api/turnos/{id}/cancelar con motivo de 501 caracteres (400)' $cancelarTurno4MotivoExcesivo 400

    $cancelarTurno4MedicoAjeno = Invoke-Api -Method PATCH -Path "/api/turnos/$turno4Id/cancelar" -Token $medico2Token -Body @{
        motivo = 'No es su turno'
    }
    Check-Status 'PATCH /api/turnos/{id}/cancelar con medico ajeno (403)' $cancelarTurno4MedicoAjeno 403

    $cancelarTurno4MedicoAsignado = Invoke-Api -Method PATCH -Path "/api/turnos/$turno4Id/cancelar" -Token $medico1Token -Body @{
        motivo = 'Cancelado por medico asignado'
    }
    Check-Status 'PATCH /api/turnos/{id}/cancelar con medico asignado' $cancelarTurno4MedicoAsignado 200
    Check 'Turno cancelado por medico queda Cancelado' ((Get-JsonField $cancelarTurno4MedicoAsignado 'estado') -eq 'Cancelado')

    $concurrentes = Invoke-ApiParallel `
        -First @{
            Method = 'POST'; Path = '/api/turnos'; Token = $paciente1Token
            Body = @{ medicoId = $medicoId1; especialidadId = $especialidadId; fechaHoraInicio = $slotIso11; motivoConsulta = 'Concurrente 1' }
        } `
        -Second @{
            Method = 'POST'; Path = '/api/turnos'; Token = $paciente2Token
            Body = @{ medicoId = $medicoId1; especialidadId = $especialidadId; fechaHoraInicio = $slotIso11; motivoConsulta = 'Concurrente 2' }
        }
    $estadosConcurrentes = @($concurrentes | ForEach-Object { $_.Status } | Sort-Object)
    $concurrenciaOk = (
        $estadosConcurrentes.Count -eq 2 -and
        $estadosConcurrentes[0] -eq 201 -and
        $estadosConcurrentes[1] -eq 409)
    Check 'Reserva concurrente del mismo slot: 1x201 + 1x409' $concurrenciaOk "estados=$($estadosConcurrentes -join ',')"

    $cambiarEstadoPaciente = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/estado" -Token $paciente1Token -Body @{
        estado = 'Confirmado'
        observaciones = 'No permitido'
    }
    Check-Status 'PATCH /api/turnos/{id}/estado con paciente (403)' $cambiarEstadoPaciente 403

    $cambiarEstadoMedicoAjeno = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/estado" -Token $medico2Token -Body @{
        estado = 'Confirmado'
        observaciones = 'No es su turno'
    }
    Check-Status 'PATCH /api/turnos/{id}/estado con otro médico (403)' $cambiarEstadoMedicoAjeno 403

    $confirmarTurno = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/estado" -Token $medico1Token -Body @{
        estado = 'Confirmado'
        observaciones = 'Confirmado en QA22'
    }
    Check-Status 'PATCH /api/turnos/{id}/estado Reservado -> Confirmado' $confirmarTurno 200
    Check 'Turno queda Confirmado' ((Get-JsonField $confirmarTurno 'estado') -eq 'Confirmado')

    $transicionInvalida = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/estado" -Token $medico1Token -Body @{
        estado = 'Reservado'
        observaciones = 'Transición inválida'
    }
    Check-Status 'PATCH /api/turnos/{id}/estado Confirmado -> Reservado (400)' $transicionInvalida 400

    $estadoCanceladoDirecto = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/estado" -Token $medico1Token -Body @{
        estado = 'Cancelado'
        observaciones = 'Debe usar cancelar'
    }
    Check-Status 'PATCH /api/turnos/{id}/estado a Cancelado (400)' $estadoCanceladoDirecto 400

    $estadoTurnoInvalido = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/estado" -Token $medico1Token -Body @{
        estado = 99
    }
    Check-Status 'PATCH /api/turnos/{id}/estado con enum inválido (400)' $estadoTurnoInvalido 400

    $observacionesExcesivas = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/estado" -Token $medico1Token -Body @{
        estado = 'Atendido'
        observaciones = ('z' * 1001)
    }
    Check-Status 'PATCH /api/turnos/{id}/estado con observaciones de 1001 caracteres (400)' $observacionesExcesivas 400

    $atenderTurno = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/estado" -Token $medico1Token -Body @{
        estado = 'Atendido'
        observaciones = 'Atendido en QA22'
    }
    Check-Status 'PATCH /api/turnos/{id}/estado Confirmado -> Atendido' $atenderTurno 200
    Check 'Turno queda Atendido' ((Get-JsonField $atenderTurno 'estado') -eq 'Atendido')

    $cancelarTurnoAtendido = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/cancelar" -Token $medico1Token -Body @{
        motivo = 'Turno ya atendido'
    }
    Check-Status 'PATCH /api/turnos/{id}/cancelar sobre turno Atendido (400)' $cancelarTurnoAtendido 400

    $transicionDesdeTerminal = Invoke-Api -Method PATCH -Path "/api/turnos/$turno1Id/estado" -Token $medico1Token -Body @{
        estado = 'Confirmado'
    }
    Check-Status 'PATCH /api/turnos/{id}/estado desde estado terminal (400)' $transicionDesdeTerminal 400

    $estadoTurnoInexistente = Invoke-Api -Method PATCH -Path '/api/turnos/999999/estado' -Token $adminToken -Body @{
        estado = 'Confirmado'
    }
    Check-Status 'PATCH /api/turnos/{id}/estado inexistente (404)' $estadoTurnoInexistente 404

    $desactivarMedico2 = Invoke-Api -Method PATCH -Path "/api/usuarios/$medico2UsuarioId/estado" -Token $adminToken -Body @{
        estado = 'Inactivo'
    }
    Check-Status 'PATCH desactivar medico QA 2 para validar turnos (204)' $desactivarMedico2 204

    $disponiblesMedicoInactivo = Invoke-Api -Method GET -Path "/api/turnos/disponibles?medicoId=$medicoId2&especialidadId=$especialidadId&fecha=$fechaLocalTexto" -Token $paciente1Token
    Check-Status 'GET /api/turnos/disponibles con medico inactivo (400)' $disponiblesMedicoInactivo 400

    $reservarMedicoInactivo = Invoke-Api -Method POST -Path '/api/turnos' -Token $paciente1Token -Body @{
        medicoId = $medicoId2
        especialidadId = $especialidadId
        fechaHoraInicio = $slotIso1130
        motivoConsulta = 'Medico inactivo'
    }
    Check-Status 'POST /api/turnos con medico inactivo (400)' $reservarMedicoInactivo 400

    $reactivarMedico2 = Invoke-Api -Method PATCH -Path "/api/usuarios/$medico2UsuarioId/estado" -Token $adminToken -Body @{
        estado = 'Activo'
    }
    Check-Status 'PATCH reactivar medico QA 2 tras validar turnos (204)' $reactivarMedico2 204

    Write-Section 'Atenciones e Historia Clínica (003)'

    $crearAtencionPaciente = Invoke-Api -Method POST -Path '/api/atenciones' -Token $paciente1Token -Body @{
        turnoId = $turno1Id
        diagnostico = 'No permitido'
    }
    Check-Status 'POST /api/atenciones con paciente (403)' $crearAtencionPaciente 403

    $crearAtencionMedicoAjeno = Invoke-Api -Method POST -Path '/api/atenciones' -Token $medico2Token -Body @{
        turnoId = $turno1Id
        diagnostico = 'No es su turno'
    }
    Check-Status 'POST /api/atenciones con otro médico (403)' $crearAtencionMedicoAjeno 403

    $crearAtencion = Invoke-Api -Method POST -Path '/api/atenciones' -Token $medico1Token -Body @{
        turnoId = $turno1Id
        diagnostico = 'Diagnóstico QA22'
        tratamiento = 'Tratamiento QA22'
    }
    Check-Status 'POST /api/atenciones (médico dueño)' $crearAtencion 201
    $atencionId = Get-JsonField $crearAtencion 'id'
    Check 'Alta de atención devuelve Id' ($atencionId -gt 0)
    Check 'Atención queda EnCurso' ((Get-JsonField $crearAtencion 'estado') -eq 'EnCurso')

    $crearAtencionDuplicada = Invoke-Api -Method POST -Path '/api/atenciones' -Token $medico1Token -Body @{
        turnoId = $turno1Id
        diagnostico = 'Duplicada'
    }
    Check-Status 'POST /api/atenciones duplicada para el turno (409)' $crearAtencionDuplicada 409

    $crearAtencionSinDiagnostico = Invoke-Api -Method POST -Path '/api/atenciones' -Token $medico1Token -Body @{
        turnoId = $turno1Id
        diagnostico = '   '
    }
    Check-Status 'POST /api/atenciones sin diagnóstico (400)' $crearAtencionSinDiagnostico 400

    $crearAtencionTurnoInexistente = Invoke-Api -Method POST -Path '/api/atenciones' -Token $medico1Token -Body @{
        turnoId = 999999
        diagnostico = 'Turno inexistente'
    }
    Check-Status 'POST /api/atenciones con turno inexistente (404)' $crearAtencionTurnoInexistente 404

    $obtenerAtencionMedico1 = Invoke-Api -Method GET -Path "/api/atenciones/$atencionId" -Token $medico1Token
    Check 'GET /api/atenciones/{id} serializa fechaCreacion en UTC (Z)' (
        $obtenerAtencionMedico1.Content -match '"fechaCreacion":"[^"]+Z"')
    Check-Status 'GET /api/atenciones/{id} con médico dueño' $obtenerAtencionMedico1 200

    $obtenerAtencionPaciente1 = Invoke-Api -Method GET -Path "/api/atenciones/$atencionId" -Token $paciente1Token
    Check-Status 'GET /api/atenciones/{id} con paciente dueño' $obtenerAtencionPaciente1 200

    $obtenerAtencionPaciente2 = Invoke-Api -Method GET -Path "/api/atenciones/$atencionId" -Token $paciente2Token
    Check-Status 'GET /api/atenciones/{id} con otro paciente (403)' $obtenerAtencionPaciente2 403

    $obtenerAtencionMedico2 = Invoke-Api -Method GET -Path "/api/atenciones/$atencionId" -Token $medico2Token
    Check-Status 'GET /api/atenciones/{id} con otro médico (403)' $obtenerAtencionMedico2 403

    $obtenerAtencionAdmin = Invoke-Api -Method GET -Path "/api/atenciones/$atencionId" -Token $adminToken
    Check-Status 'GET /api/atenciones/{id} con admin' $obtenerAtencionAdmin 200

    $atencionInexistente = Invoke-Api -Method GET -Path '/api/atenciones/999999' -Token $adminToken
    Check-Status 'GET /api/atenciones/{id} inexistente' $atencionInexistente 404

    $atencionesPaciente1 = Invoke-Api -Method GET -Path "/api/atenciones/paciente/$paciente1Id" -Token $paciente1Token
    Check-Status 'GET /api/atenciones/paciente/{id} con paciente dueño' $atencionesPaciente1 200

    $atencionesPacienteAjeno = Invoke-Api -Method GET -Path "/api/atenciones/paciente/$paciente1Id" -Token $paciente2Token
    Check-Status 'GET /api/atenciones/paciente/{id} con otro paciente (403)' $atencionesPacienteAjeno 403

    $atencionesPacienteMedico = Invoke-Api -Method GET -Path "/api/atenciones/paciente/$paciente1Id" -Token $medico1Token
    Check-Status 'GET /api/atenciones/paciente/{id} con médico (403)' $atencionesPacienteMedico 403

    $atencionesPacienteAdmin = Invoke-Api -Method GET -Path "/api/atenciones/paciente/$paciente1Id" -Token $adminToken
    Check-Status 'GET /api/atenciones/paciente/{id} con admin' $atencionesPacienteAdmin 200

    $atencionesMedico1 = Invoke-Api -Method GET -Path "/api/atenciones/medico/$medicoId1" -Token $medico1Token
    Check-Status 'GET /api/atenciones/medico/{id} con médico dueño' $atencionesMedico1 200

    $atencionesMedicoAjeno = Invoke-Api -Method GET -Path "/api/atenciones/medico/$medicoId1" -Token $medico2Token
    Check-Status 'GET /api/atenciones/medico/{id} con otro médico (403)' $atencionesMedicoAjeno 403

    $atencionesMedicoPaciente = Invoke-Api -Method GET -Path "/api/atenciones/medico/$medicoId1" -Token $paciente1Token
    Check-Status 'GET /api/atenciones/medico/{id} con paciente (403)' $atencionesMedicoPaciente 403

    $atencionesMedicoAdmin = Invoke-Api -Method GET -Path "/api/atenciones/medico/$medicoId1" -Token $adminToken
    Check-Status 'GET /api/atenciones/medico/{id} con admin' $atencionesMedicoAdmin 200

    $agregarHistoriaPaciente = Invoke-Api -Method POST -Path "/api/atenciones/$atencionId/historia" -Token $paciente1Token -Body @{
        atencionMedicaId = $atencionId
        contenido = 'No permitido'
    }
    Check-Status 'POST /api/atenciones/{id}/historia con paciente (403)' $agregarHistoriaPaciente 403

    $agregarHistoriaMedicoAjeno = Invoke-Api -Method POST -Path "/api/atenciones/$atencionId/historia" -Token $medico2Token -Body @{
        atencionMedicaId = $atencionId
        contenido = 'No es su atención'
    }
    Check-Status 'POST /api/atenciones/{id}/historia con otro médico (403)' $agregarHistoriaMedicoAjeno 403

    $agregarHistoriaIdDistinto = Invoke-Api -Method POST -Path "/api/atenciones/$atencionId/historia" -Token $medico1Token -Body @{
        atencionMedicaId = ($atencionId + 1)
        contenido = 'Id inconsistente'
    }
    Check-Status 'POST /api/atenciones/{id}/historia con id inconsistente (400)' $agregarHistoriaIdDistinto 400

    $agregarHistoriaVacia = Invoke-Api -Method POST -Path "/api/atenciones/$atencionId/historia" -Token $medico1Token -Body @{
        atencionMedicaId = $atencionId
        contenido = '   '
    }
    Check-Status 'POST /api/atenciones/{id}/historia vacía (400)' $agregarHistoriaVacia 400

    $agregarHistoria = Invoke-Api -Method POST -Path "/api/atenciones/$atencionId/historia" -Token $medico1Token -Body @{
        atencionMedicaId = $atencionId
        contenido = 'Evolución QA22: paciente estable.'
    }
    Check-Status 'POST /api/atenciones/{id}/historia válida' $agregarHistoria 201
    $entradaHistoriaId = Get-JsonField $agregarHistoria 'id'
    Check 'Alta de entrada de historia devuelve Id' ($entradaHistoriaId -gt 0)

    $historiaPaciente1 = Invoke-Api -Method GET -Path "/api/historia-clinica/paciente/$paciente1Id" -Token $paciente1Token
    Check-Status 'GET /api/historia-clinica/paciente/{id} con paciente dueño' $historiaPaciente1 200
    $historiaRaw = $historiaPaciente1.Content | ConvertFrom-Json
    $historiaData = @($historiaRaw)
    Check 'Historia del paciente incluye la entrada QA' (
        @($historiaData | Where-Object { $_.id -eq $entradaHistoriaId }).Count -eq 1)

    $historiaPacienteAjeno = Invoke-Api -Method GET -Path "/api/historia-clinica/paciente/$paciente1Id" -Token $paciente2Token
    Check-Status 'GET /api/historia-clinica/paciente/{id} con otro paciente (403)' $historiaPacienteAjeno 403

    $historiaMedico = Invoke-Api -Method GET -Path "/api/historia-clinica/paciente/$paciente1Id" -Token $medico1Token
    Check-Status 'GET /api/historia-clinica/paciente/{id} con médico (403)' $historiaMedico 403

    $historiaAdmin = Invoke-Api -Method GET -Path "/api/historia-clinica/paciente/$paciente1Id" -Token $adminToken
    Check-Status 'GET /api/historia-clinica/paciente/{id} con admin' $historiaAdmin 200

    $historiaAtencionMedico = Invoke-Api -Method GET -Path "/api/atenciones/$atencionId/historia" -Token $medico1Token
    Check-Status 'GET /api/atenciones/{id}/historia con médico dueño' $historiaAtencionMedico 200
    $historiaAtencionRaw = $historiaAtencionMedico.Content | ConvertFrom-Json
    $historiaAtencionData = @($historiaAtencionRaw)
    Check 'Historia de la atención incluye la entrada QA' (
        @($historiaAtencionData | Where-Object { $_.id -eq $entradaHistoriaId }).Count -eq 1)

    $historiaAtencionPaciente = Invoke-Api -Method GET -Path "/api/atenciones/$atencionId/historia" -Token $paciente1Token
    Check-Status 'GET /api/atenciones/{id}/historia con paciente dueño' $historiaAtencionPaciente 200

    $historiaAtencionAjeno = Invoke-Api -Method GET -Path "/api/atenciones/$atencionId/historia" -Token $medico2Token
    Check-Status 'GET /api/atenciones/{id}/historia con otro médico (403)' $historiaAtencionAjeno 403
    Check-ProblemDetails 'GET /api/atenciones/{id}/historia ajeno responde ProblemDetails' $historiaAtencionAjeno 403

    $historiaAtencionSinToken = Invoke-Api -Method GET -Path "/api/atenciones/$atencionId/historia"
    Check-Status 'GET /api/atenciones/{id}/historia sin token (401)' $historiaAtencionSinToken 401
    Check-ProblemDetails 'GET /api/atenciones/{id}/historia sin token responde ProblemDetails' $historiaAtencionSinToken 401

    $historiaAtencionInexistente = Invoke-Api -Method GET -Path '/api/atenciones/999999/historia' -Token $adminToken
    Check-Status 'GET /api/atenciones/{id}/historia inexistente (404)' $historiaAtencionInexistente 404
    Check-ProblemDetails 'GET /api/atenciones/{id}/historia inexistente responde ProblemDetails' $historiaAtencionInexistente 404

    Write-Section 'Recetas (003)'

    $recetaPaciente = Invoke-Api -Method POST -Path '/api/recetas' -Token $paciente1Token -Body @{
        atencionMedicaId = $atencionId
        indicacionesGenerales = 'No permitido'
        items = @(@{ medicamento = 'Ibuprofeno' })
    }
    Check-Status 'POST /api/recetas con paciente (403)' $recetaPaciente 403

    $recetaMedicoAjeno = Invoke-Api -Method POST -Path '/api/recetas' -Token $medico2Token -Body @{
        atencionMedicaId = $atencionId
        indicacionesGenerales = 'No es su atención'
        items = @(@{ medicamento = 'Ibuprofeno'; dosis = '400 mg' })
    }
    Check-Status 'POST /api/recetas con otro médico (403)' $recetaMedicoAjeno 403

    $recetaSinItems = Invoke-Api -Method POST -Path '/api/recetas' -Token $medico1Token -Body @{
        atencionMedicaId = $atencionId
        indicacionesGenerales = 'Sin ítems'
        items = @()
    }
    Check-Status 'POST /api/recetas sin ítems (400)' $recetaSinItems 400

    $recetaMedicamentoVacio = Invoke-Api -Method POST -Path '/api/recetas' -Token $medico1Token -Body @{
        atencionMedicaId = $atencionId
        indicacionesGenerales = 'Medicamento vacío'
        items = @(@{ medicamento = '   '; dosis = '400 mg' })
    }
    Check-Status 'POST /api/recetas con medicamento vacío (400)' $recetaMedicamentoVacio 400

    $recetaAtencionInexistente = Invoke-Api -Method POST -Path '/api/recetas' -Token $medico1Token -Body @{
        atencionMedicaId = 999999
        indicacionesGenerales = 'Atención inexistente'
        items = @(@{ medicamento = 'Ibuprofeno'; dosis = '400 mg' })
    }
    Check-Status 'POST /api/recetas con atención inexistente (404)' $recetaAtencionInexistente 404

    $crearReceta = Invoke-Api -Method POST -Path '/api/recetas' -Token $medico1Token -Body @{
        atencionMedicaId = $atencionId
        indicacionesGenerales = 'Tomar con alimentos'
        items = @(
            @{
                medicamento = 'Ibuprofeno'
                dosis = '400 mg'
                frecuencia = 'Cada 8 horas'
                duracion = '5 días'
                indicaciones = 'Después de las comidas'
            }
        )
    }
    Check-Status 'POST /api/recetas (médico dueño)' $crearReceta 201
    $recetaId = Get-JsonField $crearReceta 'id'
    Check 'Alta de receta devuelve Id' ($recetaId -gt 0)
    $recetaCreadaData = $crearReceta.Content | ConvertFrom-Json
    $recetaItems = @($recetaCreadaData.items)
    Check 'Receta creada incluye 1 ítem con medicamento' (
        $recetaItems.Count -eq 1 -and
        $recetaItems[0].medicamento -eq 'Ibuprofeno')

    $obtenerRecetaPaciente1 = Invoke-Api -Method GET -Path "/api/recetas/$recetaId" -Token $paciente1Token
    Check-Status 'GET /api/recetas/{id} con paciente dueño' $obtenerRecetaPaciente1 200

    $obtenerRecetaPaciente2 = Invoke-Api -Method GET -Path "/api/recetas/$recetaId" -Token $paciente2Token
    Check-Status 'GET /api/recetas/{id} con otro paciente (403)' $obtenerRecetaPaciente2 403

    $obtenerRecetaMedico1 = Invoke-Api -Method GET -Path "/api/recetas/$recetaId" -Token $medico1Token
    Check-Status 'GET /api/recetas/{id} con médico dueño' $obtenerRecetaMedico1 200

    $obtenerRecetaMedico2 = Invoke-Api -Method GET -Path "/api/recetas/$recetaId" -Token $medico2Token
    Check-Status 'GET /api/recetas/{id} con otro médico (403)' $obtenerRecetaMedico2 403

    $obtenerRecetaAdmin = Invoke-Api -Method GET -Path "/api/recetas/$recetaId" -Token $adminToken
    Check-Status 'GET /api/recetas/{id} con admin' $obtenerRecetaAdmin 200

    $recetaInexistente = Invoke-Api -Method GET -Path '/api/recetas/999999' -Token $adminToken
    Check-Status 'GET /api/recetas/{id} inexistente' $recetaInexistente 404

    $recetasPaciente1 = Invoke-Api -Method GET -Path "/api/recetas/paciente/$paciente1Id" -Token $paciente1Token
    Check-Status 'GET /api/recetas/paciente/{id} con paciente dueño' $recetasPaciente1 200

    $recetasPacienteAjeno = Invoke-Api -Method GET -Path "/api/recetas/paciente/$paciente1Id" -Token $paciente2Token
    Check-Status 'GET /api/recetas/paciente/{id} con otro paciente (403)' $recetasPacienteAjeno 403

    $recetasPacienteMedico = Invoke-Api -Method GET -Path "/api/recetas/paciente/$paciente1Id" -Token $medico1Token
    Check-Status 'GET /api/recetas/paciente/{id} con médico (403)' $recetasPacienteMedico 403

    $recetasPacienteAdmin = Invoke-Api -Method GET -Path "/api/recetas/paciente/$paciente1Id" -Token $adminToken
    Check-Status 'GET /api/recetas/paciente/{id} con admin' $recetasPacienteAdmin 200

    $recetasMedico1 = Invoke-Api -Method GET -Path "/api/recetas/medico/$medicoId1" -Token $medico1Token
    Check-Status 'GET /api/recetas/medico/{id} con médico dueño' $recetasMedico1 200

    $recetasMedicoAjeno = Invoke-Api -Method GET -Path "/api/recetas/medico/$medicoId1" -Token $medico2Token
    Check-Status 'GET /api/recetas/medico/{id} con otro médico (403)' $recetasMedicoAjeno 403

    $recetasMedicoPaciente = Invoke-Api -Method GET -Path "/api/recetas/medico/$medicoId1" -Token $paciente1Token
    Check-Status 'GET /api/recetas/medico/{id} con paciente (403)' $recetasMedicoPaciente 403

    $recetasMedicoAdmin = Invoke-Api -Method GET -Path "/api/recetas/medico/$medicoId1" -Token $adminToken
    Check-Status 'GET /api/recetas/medico/{id} con admin' $recetasMedicoAdmin 200

    $cerrarAtencionPaciente = Invoke-Api -Method PATCH -Path "/api/atenciones/$atencionId/cerrar" -Token $paciente1Token -Body @{
        observacionesCierre = 'No permitido'
    }
    Check-Status 'PATCH /api/atenciones/{id}/cerrar con paciente (403)' $cerrarAtencionPaciente 403

    $cerrarAtencionMedicoAjeno = Invoke-Api -Method PATCH -Path "/api/atenciones/$atencionId/cerrar" -Token $medico2Token -Body @{
        observacionesCierre = 'No es su atención'
    }
    Check-Status 'PATCH /api/atenciones/{id}/cerrar con otro médico (403)' $cerrarAtencionMedicoAjeno 403

    $cerrarAtencion = Invoke-Api -Method PATCH -Path "/api/atenciones/$atencionId/cerrar" -Token $medico1Token -Body @{
        observacionesCierre = 'Cierre QA22'
    }
    Check 'PATCH /api/atenciones/{id}/cerrar serializa fechaCierre en UTC (Z)' (
        $cerrarAtencion.Content -match '"fechaCierre":"[^"]+Z"')
    Check-Status 'PATCH /api/atenciones/{id}/cerrar (médico dueño)' $cerrarAtencion 200
    Check 'Atención queda Cerrada' ((Get-JsonField $cerrarAtencion 'estado') -eq 'Cerrada')

    $recerrarAtencion = Invoke-Api -Method PATCH -Path "/api/atenciones/$atencionId/cerrar" -Token $medico1Token -Body @{
        observacionesCierre = 'Segundo cierre'
    }
    Check-Status 'PATCH /api/atenciones/{id}/cerrar nuevamente (400)' $recerrarAtencion 400

    $historiaEnCerrada = Invoke-Api -Method POST -Path "/api/atenciones/$atencionId/historia" -Token $medico1Token -Body @{
        atencionMedicaId = $atencionId
        contenido = 'Entrada en atención cerrada'
    }
    Check-Status 'POST historia en atención cerrada (400)' $historiaEnCerrada 400

    Write-Section 'Usuario inactivo'

    $desactivarPaciente2 = Invoke-Api -Method PATCH -Path "/api/usuarios/$paciente2UsuarioId/estado" -Token $adminToken -Body @{
        estado = 'Inactivo'
    }
    Check-Status 'PATCH desactivar paciente QA 2' $desactivarPaciente2 204

    $loginInactivo = Invoke-Api -Method POST -Path '/api/auth/login' -Body @{
        email = $paciente2Email
        password = $pacientePassword
    }
    Check-Status 'Login de usuario inactivo (403)' $loginInactivo 403
    Check-ProblemDetails 'Login de usuario inactivo responde ProblemDetails' $loginInactivo 403

    $reactivarPaciente2 = Invoke-Api -Method PATCH -Path "/api/usuarios/$paciente2UsuarioId/estado" -Token $adminToken -Body @{
        estado = 'Activo'
    }
    Check-Status 'PATCH reactivar paciente QA 2' $reactivarPaciente2 204
}
catch {
    Check 'Ejecución sin errores inesperados' $false $_.Exception.Message
}
finally {
    if ($script:Client) {
        $script:Client.Dispose()
    }

    Write-Section "Limpieza de datos $($script:Prefix)"

    if ($KeepData) {
        Write-Host "KeepData activo: no se eliminaron los datos $($script:Prefix) de prueba." -ForegroundColor Yellow
    }
    else {
        Remove-QaData
    }
}

Write-Section 'Resultado'
Write-Host ("{0}/{1} PASS, {2} FAIL" -f $script:Passed, $script:Total, $script:Failed) -ForegroundColor Cyan

if ($script:Failures.Count -gt 0) {
    Write-Host 'Fallos:' -ForegroundColor Red
    $script:Failures | ForEach-Object { Write-Host " - $_" -ForegroundColor Red }
}

if ($script:Failed -gt 0) {
    exit 1
}

exit 0
