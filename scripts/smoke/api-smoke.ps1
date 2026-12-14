# Smoke tests HTTP de la Tarea #14.
# Requiere la API en ejecución (por defecto http://localhost:5207) y LocalDB migrada.
# Los datos de prueba usan el prefijo front14. y se eliminan al finalizar.
[CmdletBinding()]
param(
    [string]$BaseUrl = 'http://localhost:5207',
    [string]$AdminEmail = 'admin@hospital.local',
    [string]$AdminPassword = $env:HG_ADMIN_PASSWORD,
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

function Invoke-Api {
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

    try {
        $response = $script:Client.SendAsync($request).GetAwaiter().GetResult()
        $content = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()

        $responseHeaders = @{}
        foreach ($header in $response.Headers) {
            $responseHeaders[$header.Key] = ($header.Value -join ',')
        }

        $mediaType = ''
        if ($null -ne $response.Content.Headers.ContentType) {
            $mediaType = $response.Content.Headers.ContentType.MediaType
        }

        return [pscustomobject]@{
            Status = [int]$response.StatusCode
            Content = $content
            MediaType = $mediaType
            Headers = $responseHeaders
        }
    }
    finally {
        $request.Dispose()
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

function Remove-Front14Data {
    $sqlcmd = (Get-Command sqlcmd -ErrorAction SilentlyContinue).Source

    if (-not $sqlcmd) {
        Check 'Limpieza front14: sqlcmd disponible' $false 'sqlcmd no está en PATH'
        return
    }

    $server = '(localdb)\MSSQLLocalDB'
    $database = 'HospitalGestionDb'

    try {
        $deleteSql = "SET NOCOUNT ON; DELETE FROM [dbo].[Usuarios] WHERE [Email] LIKE 'front14.%';"
        & $sqlcmd -S $server -d $database -b -Q $deleteSql | Out-Null

        if ($LASTEXITCODE -ne 0) {
            Check 'Limpieza front14: DELETE ejecutado' $false "sqlcmd exit=$LASTEXITCODE"
            return
        }

        $countSql = "SET NOCOUNT ON; SELECT COUNT(*) FROM [dbo].[Usuarios] WHERE [Email] LIKE 'front14.%';"
        $countRaw = & $sqlcmd -S $server -d $database -h -1 -W -Q $countSql
        $countLine = $countRaw | Where-Object { $_ -match '^\s*\d+\s*$' } | Select-Object -First 1
        $remaining = if ($countLine) { [int]$countLine.Trim() } else { -1 }

        Check 'Limpieza front14: usuarios eliminados' ($remaining -eq 0) "restantes=$remaining"

        $orphanSql = @"
SET NOCOUNT ON;
SELECT
    (SELECT COUNT(*) FROM [dbo].[Medicos] m LEFT JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId] WHERE u.[Id] IS NULL)
  + (SELECT COUNT(*) FROM [dbo].[Pacientes] p LEFT JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId] WHERE u.[Id] IS NULL)
  + (SELECT COUNT(*) FROM [dbo].[Administradores] a LEFT JOIN [dbo].[Usuarios] u ON u.[Id] = a.[UsuarioId] WHERE u.[Id] IS NULL);
"@
        $orphanRaw = & $sqlcmd -S $server -d $database -h -1 -W -Q $orphanSql
        $orphanLine = $orphanRaw | Where-Object { $_ -match '^\s*\d+\s*$' } | Select-Object -First 1
        $orphans = if ($orphanLine) { [int]$orphanLine.Trim() } else { -1 }

        Check 'Limpieza front14: sin filas huérfanas' ($orphans -eq 0) "huerfanas=$orphans"
    }
    catch {
        Check 'Limpieza front14 ejecutada' $false $_.Exception.Message
    }
}

try {
    if ([string]::IsNullOrWhiteSpace($AdminPassword)) {
        throw 'Falta la contraseña del admin. Usá -AdminPassword o la variable de entorno HG_ADMIN_PASSWORD.'
    }

    $handler = New-Object System.Net.Http.HttpClientHandler
    $handler.AllowAutoRedirect = $false
    $script:Client = New-Object System.Net.Http.HttpClient($handler)
    $script:Client.Timeout = [TimeSpan]::FromSeconds(30)

    $suffix = [Guid]::NewGuid().ToString('N').Substring(0, 8)
    $pacienteEmail = "front14.$suffix@example.com"
    $pacienteDni = '14' + (Get-Date -Format 'HHmmss') + (Get-Random -Minimum 100 -Maximum 999)
    $medicoEmail = "front14.medico.$suffix@example.com"
    $medicoDni = '24' + (Get-Date -Format 'HHmmss') + (Get-Random -Minimum 100 -Maximum 999)
    $matricula = "MP-F14-$suffix"
    $pacientePassword = 'Paciente12345'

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

    Write-Section 'Autenticación'

    $adminLogin = Invoke-Api -Method POST -Path '/api/auth/login' -Body @{
        email = $AdminEmail
        password = $AdminPassword
    }
    Check-Status 'Login admin' $adminLogin 200
    $adminToken = Get-JsonField $adminLogin 'token'
    Check 'Login admin devuelve token' (-not [string]::IsNullOrWhiteSpace($adminToken))
    Check 'Login admin devuelve rol Administrador' ((Get-JsonField $adminLogin 'rol') -eq 'Administrador')

    $badLogin = Invoke-Api -Method POST -Path '/api/auth/login' -Body @{
        email = $AdminEmail
        password = 'PasswordIncorrecta123'
    }
    Check-Status 'Login con contraseña inválida' $badLogin 401
    Check 'Login inválido responde ProblemDetails' ($badLogin.MediaType -eq 'application/problem+json')

    $register = Invoke-Api -Method POST -Path '/api/auth/register' -Body @{
        nombre = 'Front'
        apellido = 'Catorce'
        email = $pacienteEmail
        dni = $pacienteDni
        password = $pacientePassword
        fechaNacimiento = '1990-05-10'
        direccion = 'Calle Falsa 123'
        telefono = '1144556677'
        obraSocial = 'OSDE'
        numeroAfiliado = 'F14-001'
    }
    Check-Status 'Registro de paciente' $register 201
    $pacienteToken = Get-JsonField $register 'token'
    Check 'Registro devuelve token de paciente' (-not [string]::IsNullOrWhiteSpace($pacienteToken))
    Check 'Registro devuelve rol Paciente' ((Get-JsonField $register 'rol') -eq 'Paciente')

    $pacienteLogin = Invoke-Api -Method POST -Path '/api/auth/login' -Body @{
        email = $pacienteEmail
        password = $pacientePassword
    }
    Check-Status 'Login del paciente registrado' $pacienteLogin 200

    Write-Section 'Rutas protegidas y roles'

    $sinToken = Invoke-Api -Method GET -Path '/api/usuarios'
    Check-Status 'GET /api/usuarios sin token' $sinToken 401
    Check '401 sin token responde ProblemDetails' ($sinToken.MediaType -eq 'application/problem+json')

    $tokenInvalido = Invoke-Api -Method GET -Path '/api/usuarios/me' -Token 'esto.no.es.un.jwt'
    Check-Status 'GET /api/usuarios/me con token inválido' $tokenInvalido 401

    $listadoAdmin = Invoke-Api -Method GET -Path '/api/usuarios' -Token $adminToken
    Check-Status 'GET /api/usuarios con admin' $listadoAdmin 200

    $listadoPaciente = Invoke-Api -Method GET -Path '/api/usuarios' -Token $pacienteToken
    Check-Status 'GET /api/usuarios con paciente (403)' $listadoPaciente 403
    Check '403 por rol responde ProblemDetails' ($listadoPaciente.MediaType -eq 'application/problem+json')

    Write-Section 'Perfil propio (/me)'

    $mePaciente = Invoke-Api -Method GET -Path '/api/usuarios/me' -Token $pacienteToken
    Check-Status 'GET /api/usuarios/me con paciente' $mePaciente 200
    Check 'Perfil del paciente corresponde al email registrado' (
        (Get-JsonField $mePaciente 'email') -eq $pacienteEmail)

    $meAdmin = Invoke-Api -Method GET -Path '/api/usuarios/me' -Token $adminToken
    Check-Status 'GET /api/usuarios/me con admin' $meAdmin 200
    Check 'Perfil del admin corresponde al seed' (
        (Get-JsonField $meAdmin 'email') -eq $AdminEmail)

    $updateMePaciente = Invoke-Api -Method PUT -Path '/api/usuarios/me' -Token $pacienteToken -Body @{
        nombre = 'Front'
        apellido = 'Catorce'
        email = $pacienteEmail
        dni = $pacienteDni
        fechaNacimiento = '1990-05-10'
        direccion = 'Direccion Actualizada 456'
        telefono = '1144556677'
        obraSocial = 'OSDE'
        numeroAfiliado = 'F14-001'
    }
    Check-Status 'PUT /api/usuarios/me con paciente' $updateMePaciente 200
    Check 'PUT /me persiste la dirección' (
        (Get-JsonField $updateMePaciente 'direccion') -eq 'Direccion Actualizada 456')

    Write-Section 'CRUD administrativo'

    $crearMedico = Invoke-Api -Method POST -Path '/api/usuarios' -Token $adminToken -Body @{
        nombre = 'Medico'
        apellido = 'Front14'
        email = $medicoEmail
        dni = $medicoDni
        password = 'Medico12345'
        rolId = 2
        matricula = $matricula
        telefonoContacto = '1144558899'
    }
    Check-Status 'POST /api/usuarios (Médico)' $crearMedico 201
    $medicoId = Get-JsonField $crearMedico 'id'
    Check 'Alta de médico devuelve Id' ($medicoId -gt 0)

    $duplicado = Invoke-Api -Method POST -Path '/api/usuarios' -Token $adminToken -Body @{
        nombre = 'Medico'
        apellido = 'Duplicado'
        email = $medicoEmail
        dni = '24' + (Get-Date -Format 'HHmmss') + '999'
        password = 'Medico12345'
        rolId = 2
        matricula = "MP-F14-DUP-$suffix"
        telefonoContacto = '1144550000'
    }
    Check-Status 'POST /api/usuarios con email duplicado' $duplicado 409

    $passwordCorta = Invoke-Api -Method POST -Path '/api/usuarios' -Token $adminToken -Body @{
        nombre = 'Medico'
        apellido = 'PasswordCorta'
        email = "front14.corta.$suffix@example.com"
        dni = '24' + (Get-Date -Format 'HHmmss') + '888'
        password = '123'
        rolId = 2
        matricula = "MP-F14-CORTA-$suffix"
        telefonoContacto = '1144550000'
    }
    Check-Status 'POST /api/usuarios con contraseña corta' $passwordCorta 400

    $actualizarMedico = Invoke-Api -Method PUT -Path "/api/usuarios/$medicoId" -Token $adminToken -Body @{
        nombre = 'Medico'
        apellido = 'Front14Actualizado'
        email = $medicoEmail
        dni = $medicoDni
        estado = 'Activo'
        matricula = $matricula
        telefonoContacto = '1144550000'
    }
    Check-Status 'PUT /api/usuarios/{id}' $actualizarMedico 200
    Check 'PUT actualiza el apellido' (
        (Get-JsonField $actualizarMedico 'apellido') -eq 'Front14Actualizado')

    $obtenerMedico = Invoke-Api -Method GET -Path "/api/usuarios/$medicoId" -Token $adminToken
    Check-Status 'GET /api/usuarios/{id}' $obtenerMedico 200

    $desactivar = Invoke-Api -Method PATCH -Path "/api/usuarios/$medicoId/estado" -Token $adminToken -Body @{
        estado = 'Inactivo'
    }
    Check-Status 'PATCH /api/usuarios/{id}/estado (Inactivo)' $desactivar 204

    $reactivar = Invoke-Api -Method PATCH -Path "/api/usuarios/$medicoId/estado" -Token $adminToken -Body @{
        estado = 'Activo'
    }
    Check-Status 'PATCH /api/usuarios/{id}/estado (Activo)' $reactivar 204

    $inexistente = Invoke-Api -Method GET -Path '/api/usuarios/999999' -Token $adminToken
    Check-Status 'GET /api/usuarios/{id} inexistente' $inexistente 404

    $estadoInvalido = Invoke-Api -Method PATCH -Path "/api/usuarios/$medicoId/estado" -Token $adminToken -Body @{
        estado = 'Pendiente'
    }
    Check-Status 'PATCH con estado inválido' $estadoInvalido 400
}
catch {
    Check 'Ejecución sin errores inesperados' $false $_.Exception.Message
}
finally {
    if ($script:Client) {
        $script:Client.Dispose()
    }

    Write-Section 'Limpieza de datos front14'

    if ($KeepData) {
        Write-Host 'KeepData activo: no se eliminaron los datos front14. de prueba.' -ForegroundColor Yellow
    }
    else {
        Remove-Front14Data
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
