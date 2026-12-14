[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [string]$Server = '(localdb)\MSSQLLocalDB',
    [string]$Database = 'HospitalGestionDb',
    [string[]]$Prefixes = @('front15.'),
    [switch]$IncludePrevious,
    [switch]$SkipSeedCheck
)

$ErrorActionPreference = 'Stop'

try {
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
}
catch {
}

$Script:Failures = 0
$Script:SqlcmdPath = $null

function Write-Ok {
    param([string]$Message)
    Write-Host "OK   $Message" -ForegroundColor Green
}

function Write-Fail {
    param([string]$Message)
    Write-Host "FAIL $Message" -ForegroundColor Red
    $Script:Failures++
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
        '-S', $Server,
        '-d', $Database,
        '-b',
        '-h', '-1',
        '-W',
        '-Q', "SET NOCOUNT ON; $Sql"
    )

    $raw = & $Script:SqlcmdPath @sqlcmdArgs 2>&1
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

if ($IncludePrevious) {
    $Prefixes = @($Prefixes) + @(
        'front09.',
        'front10.',
        'front11.',
        'front12.',
        'front13.',
        'front14.'
    )
}

$prefijos = @($Prefixes | Where-Object { $_ } | Select-Object -Unique)
if ($prefijos.Count -eq 0) {
    throw 'No hay prefijos para limpiar.'
}

foreach ($prefijo in $prefijos) {
    if ($prefijo -notmatch '^front\d{2}\.$') {
        throw "Prefijo inválido: '$prefijo'. Se esperaba el formato frontNN. (por ejemplo front15.)."
    }
}

Write-Host "Servidor: $Server"
Write-Host "Base de datos: $Database"
Write-Host "Prefijos: $($prefijos -join ', ')"
Write-Host ''

try {
    $Script:SqlcmdPath = Get-SqlcmdPath

    $condiciones = @($prefijos | ForEach-Object { "[Email] LIKE '$_%'" })
    $where = $condiciones -join ' OR '

    $total = Invoke-SqlcmdChecked -Sql "SELECT COUNT(*) FROM [dbo].[Usuarios] WHERE ($where);" -Scalar
    Write-Host "Usuarios encontrados: $total"

    if ($total -gt 0) {
        $muestra = Invoke-SqlcmdChecked -Sql "SELECT TOP (10) [Email] FROM [dbo].[Usuarios] WHERE ($where) ORDER BY [Email];"
        foreach ($email in @($muestra | Where-Object { $_ -and $_.Trim() -ne '' })) {
            Write-Host "  - $($email.Trim())"
        }

        if ($total -gt 10) {
            Write-Host "  ... y $($total - 10) más"
        }
    }

    $objetivo = "$Server / $Database"
    $accion = "Eliminar $total usuario(s) de QA con prefijos $($prefijos -join ', ')"

    if ($PSCmdlet.ShouldProcess($objetivo, $accion)) {
        if ($total -gt 0) {
            Invoke-SqlcmdChecked -Sql "DELETE FROM [dbo].[Usuarios] WHERE ($where);" | Out-Null
        }

        $restantes = Invoke-SqlcmdChecked -Sql "SELECT COUNT(*) FROM [dbo].[Usuarios] WHERE ($where);" -Scalar
        if ($restantes -eq 0) {
            Write-Ok "No quedan usuarios de QA para los prefijos indicados."
        }
        else {
            Write-Fail "Quedaron $restantes usuario(s) de QA sin eliminar."
        }
    }
    else {
        Write-Host "WHATIF se eliminarían $total usuario(s). No se modificó la base." -ForegroundColor Yellow
    }

    $huerfanosSql = @"
SELECT
    (SELECT COUNT(*) FROM [dbo].[Administradores] a
        LEFT JOIN [dbo].[Usuarios] u ON u.[Id] = a.[UsuarioId]
        WHERE u.[Id] IS NULL)
  + (SELECT COUNT(*) FROM [dbo].[Medicos] m
        LEFT JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId]
        WHERE u.[Id] IS NULL)
  + (SELECT COUNT(*) FROM [dbo].[Pacientes] p
        LEFT JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE u.[Id] IS NULL);
"@
    $huerfanos = Invoke-SqlcmdChecked -Sql $huerfanosSql -Scalar
    if ($huerfanos -eq 0) {
        Write-Ok "No hay filas huérfanas en Administradores, Medicos ni Pacientes."
    }
    else {
        Write-Fail "Hay $huerfanos fila(s) huérfana(s) en tablas de perfil."
    }

    if (-not $SkipSeedCheck) {
        $seed = Invoke-SqlcmdChecked -Sql "SELECT COUNT(*) FROM [dbo].[Usuarios] WHERE [Email] = 'admin@hospital.local';" -Scalar
        if ($seed -eq 1) {
            Write-Ok "El admin seed (admin@hospital.local) sigue existiendo."
        }
        else {
            Write-Fail "El admin seed no existe o está duplicado (encontrados: $seed)."
        }
    }
}
catch {
    Write-Fail $_.Exception.Message
}

Write-Host ''
if ($Script:Failures -gt 0) {
    Write-Host "Limpieza finalizada con $($Script:Failures) error(es)." -ForegroundColor Red
    exit 1
}

Write-Host 'Limpieza finalizada correctamente.' -ForegroundColor Green
exit 0
