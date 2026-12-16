[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [string]$Server = '(localdb)\MSSQLLocalDB',
    [string]$Database = 'HospitalGestionDb',
    [string[]]$Prefixes = @('qa24.'),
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
        '-Q', "SET NOCOUNT ON; SET QUOTED_IDENTIFIER ON; SET ANSI_NULLS ON; $Sql"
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
        'front14.',
        'front15.',
        'front16.',
        'front17.',
        'front18.',
        'front19.',
        'front20.',
        'front21.',
        'qa22.',
        'qa23.'
    )
}

$prefijos = @($Prefixes | Where-Object { $_ } | Select-Object -Unique)
if ($prefijos.Count -eq 0) {
    throw 'No hay prefijos para limpiar.'
}

foreach ($prefijo in $prefijos) {
    if ($prefijo -notmatch '^(front|qa)\d{2}\.$') {
        throw "Prefijo inválido: '$prefijo'. Se esperaba el formato frontNN. o qaNN. (por ejemplo qa22.)."
    }
}

Write-Host "Servidor: $Server"
Write-Host "Base de datos: $Database"
Write-Host "Prefijos: $($prefijos -join ', ')"
Write-Host ''

try {
    $Script:SqlcmdPath = Get-SqlcmdPath

    $condiciones = @($prefijos | ForEach-Object { "u.[Email] LIKE '$_%'" })
    $where = $condiciones -join ' OR '
    $whereEspecialidad = (@($prefijos | ForEach-Object { "[Nombre] LIKE '$_%'" })) -join ' OR '
    $atencionesQaWhere = @"
a.[MedicoId] IN (
        SELECT m.[Id] FROM [dbo].[Medicos] m
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId]
        WHERE ($where))
   OR a.[PacienteId] IN (
        SELECT p.[Id] FROM [dbo].[Pacientes] p
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE ($where))
"@

    $totalUsuarios = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[Usuarios] u WHERE ($where);
"@ -Scalar

    $totalTurnos = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[Turnos] t
WHERE t.[MedicoId] IN (
        SELECT m.[Id] FROM [dbo].[Medicos] m
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId]
        WHERE ($where))
   OR t.[PacienteId] IN (
        SELECT p.[Id] FROM [dbo].[Pacientes] p
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE ($where));
"@ -Scalar

    $totalDisponibilidades = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[DisponibilidadesHorarias] d
WHERE d.[MedicoId] IN (
    SELECT m.[Id] FROM [dbo].[Medicos] m
    INNER JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId]
    WHERE ($where));
"@ -Scalar

    $totalAtenciones = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[AtencionesMedicas] a
WHERE ($atencionesQaWhere);
"@ -Scalar

    $totalEntradas = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[EntradasHistoriaClinica] e
WHERE e.[AtencionMedicaId] IN (
        SELECT a.[Id] FROM [dbo].[AtencionesMedicas] a
        WHERE ($atencionesQaWhere))
   OR e.[PacienteId] IN (
        SELECT p.[Id] FROM [dbo].[Pacientes] p
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE ($where));
"@ -Scalar

    $totalRecetas = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[RecetasMedicas] r
WHERE r.[AtencionMedicaId] IN (
        SELECT a.[Id] FROM [dbo].[AtencionesMedicas] a
        WHERE ($atencionesQaWhere))
   OR r.[MedicoId] IN (
        SELECT m.[Id] FROM [dbo].[Medicos] m
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId]
        WHERE ($where))
   OR r.[PacienteId] IN (
        SELECT p.[Id] FROM [dbo].[Pacientes] p
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE ($where));
"@ -Scalar

    $totalItemsReceta = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[ItemsReceta] i
INNER JOIN [dbo].[RecetasMedicas] r ON r.[Id] = i.[RecetaMedicaId]
WHERE r.[AtencionMedicaId] IN (
        SELECT a.[Id] FROM [dbo].[AtencionesMedicas] a
        WHERE ($atencionesQaWhere))
   OR r.[MedicoId] IN (
        SELECT m.[Id] FROM [dbo].[Medicos] m
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId]
        WHERE ($where))
   OR r.[PacienteId] IN (
        SELECT p.[Id] FROM [dbo].[Pacientes] p
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE ($where));
"@ -Scalar

    $totalEspecialidades = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[Especialidades]
WHERE ($whereEspecialidad)
  AND [Id] NOT IN (1, 2, 3, 4);
"@ -Scalar

    Write-Host "Usuarios encontrados: $totalUsuarios"
    Write-Host "Turnos encontrados: $totalTurnos"
    Write-Host "Disponibilidades encontradas: $totalDisponibilidades"
    Write-Host "Atenciones encontradas: $totalAtenciones"
    Write-Host "Entradas de historia encontradas: $totalEntradas"
    Write-Host "Recetas encontradas: $totalRecetas"
    Write-Host "Ítems de receta encontrados: $totalItemsReceta"
    Write-Host "Especialidades de QA eliminables: $totalEspecialidades"

    if ($totalUsuarios -gt 0) {
        $muestra = Invoke-SqlcmdChecked -Sql @"
SELECT TOP (10) u.[Email] FROM [dbo].[Usuarios] u WHERE ($where) ORDER BY u.[Email];
"@
        foreach ($email in @($muestra | Where-Object { $_ -and $_.Trim() -ne '' })) {
            Write-Host "  - $($email.Trim())"
        }

        if ($totalUsuarios -gt 10) {
            Write-Host "  ... y $($totalUsuarios - 10) más"
        }
    }

    $objetivo = "$Server / $Database"
    $accion = "Eliminar $totalUsuarios usuario(s), $totalTurnos turno(s), $totalDisponibilidades disponibilidad(es), $totalAtenciones atención(es), $totalEntradas entrada(s) de historia, $totalRecetas receta(s), $totalItemsReceta ítem(s) de receta y $totalEspecialidades especialidad(es) de QA"

    if ($PSCmdlet.ShouldProcess($objetivo, $accion)) {
        if ($totalItemsReceta -gt 0) {
            Invoke-SqlcmdChecked -Sql @"
DELETE i FROM [dbo].[ItemsReceta] i
INNER JOIN [dbo].[RecetasMedicas] r ON r.[Id] = i.[RecetaMedicaId]
WHERE r.[AtencionMedicaId] IN (
        SELECT a.[Id] FROM [dbo].[AtencionesMedicas] a
        WHERE ($atencionesQaWhere))
   OR r.[MedicoId] IN (
        SELECT m.[Id] FROM [dbo].[Medicos] m
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId]
        WHERE ($where))
   OR r.[PacienteId] IN (
        SELECT p.[Id] FROM [dbo].[Pacientes] p
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE ($where));
"@ | Out-Null
        }

        if ($totalRecetas -gt 0) {
            Invoke-SqlcmdChecked -Sql @"
DELETE r FROM [dbo].[RecetasMedicas] r
WHERE r.[AtencionMedicaId] IN (
        SELECT a.[Id] FROM [dbo].[AtencionesMedicas] a
        WHERE ($atencionesQaWhere))
   OR r.[MedicoId] IN (
        SELECT m.[Id] FROM [dbo].[Medicos] m
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId]
        WHERE ($where))
   OR r.[PacienteId] IN (
        SELECT p.[Id] FROM [dbo].[Pacientes] p
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE ($where));
"@ | Out-Null
        }

        if ($totalEntradas -gt 0) {
            Invoke-SqlcmdChecked -Sql @"
DELETE e FROM [dbo].[EntradasHistoriaClinica] e
WHERE e.[AtencionMedicaId] IN (
        SELECT a.[Id] FROM [dbo].[AtencionesMedicas] a
        WHERE ($atencionesQaWhere))
   OR e.[PacienteId] IN (
        SELECT p.[Id] FROM [dbo].[Pacientes] p
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE ($where));
"@ | Out-Null
        }

        if ($totalAtenciones -gt 0) {
            Invoke-SqlcmdChecked -Sql @"
DELETE a FROM [dbo].[AtencionesMedicas] a
WHERE ($atencionesQaWhere);
"@ | Out-Null
        }

        if ($totalTurnos -gt 0) {
            Invoke-SqlcmdChecked -Sql @"
DELETE t FROM [dbo].[Turnos] t
WHERE t.[MedicoId] IN (
        SELECT m.[Id] FROM [dbo].[Medicos] m
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId]
        WHERE ($where))
   OR t.[PacienteId] IN (
        SELECT p.[Id] FROM [dbo].[Pacientes] p
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE ($where));
"@ | Out-Null
        }

        if ($totalDisponibilidades -gt 0) {
            Invoke-SqlcmdChecked -Sql @"
DELETE d FROM [dbo].[DisponibilidadesHorarias] d
WHERE d.[MedicoId] IN (
    SELECT m.[Id] FROM [dbo].[Medicos] m
    INNER JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId]
    WHERE ($where));
"@ | Out-Null
        }

        if ($totalUsuarios -gt 0) {
            Invoke-SqlcmdChecked -Sql "DELETE u FROM [dbo].[Usuarios] u WHERE ($where);" | Out-Null
        }

        if ($totalEspecialidades -gt 0) {
            Invoke-SqlcmdChecked -Sql @"
DELETE FROM [dbo].[Especialidades]
WHERE ($whereEspecialidad)
  AND [Id] NOT IN (1, 2, 3, 4)
  AND NOT EXISTS (SELECT 1 FROM [dbo].[Turnos] t WHERE t.[EspecialidadId] = [dbo].[Especialidades].[Id])
  AND NOT EXISTS (SELECT 1 FROM [dbo].[DisponibilidadesHorarias] d WHERE d.[EspecialidadId] = [dbo].[Especialidades].[Id]);
"@ | Out-Null
        }

        $usuariosRestantes = Invoke-SqlcmdChecked -Sql "SELECT COUNT(*) FROM [dbo].[Usuarios] u WHERE ($where);" -Scalar
        $turnosRestantes = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[Turnos] t
WHERE t.[MedicoId] IN (
        SELECT m.[Id] FROM [dbo].[Medicos] m
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId]
        WHERE ($where))
   OR t.[PacienteId] IN (
        SELECT p.[Id] FROM [dbo].[Pacientes] p
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE ($where));
"@ -Scalar

        $atencionesRestantes = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[AtencionesMedicas] a
WHERE ($atencionesQaWhere);
"@ -Scalar

        $entradasRestantes = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[EntradasHistoriaClinica] e
WHERE e.[AtencionMedicaId] IN (
        SELECT a.[Id] FROM [dbo].[AtencionesMedicas] a
        WHERE ($atencionesQaWhere))
   OR e.[PacienteId] IN (
        SELECT p.[Id] FROM [dbo].[Pacientes] p
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE ($where));
"@ -Scalar

        $recetasRestantes = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[RecetasMedicas] r
WHERE r.[AtencionMedicaId] IN (
        SELECT a.[Id] FROM [dbo].[AtencionesMedicas] a
        WHERE ($atencionesQaWhere))
   OR r.[MedicoId] IN (
        SELECT m.[Id] FROM [dbo].[Medicos] m
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId]
        WHERE ($where))
   OR r.[PacienteId] IN (
        SELECT p.[Id] FROM [dbo].[Pacientes] p
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE ($where));
"@ -Scalar

        $itemsRestantes = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[ItemsReceta] i
INNER JOIN [dbo].[RecetasMedicas] r ON r.[Id] = i.[RecetaMedicaId]
WHERE r.[AtencionMedicaId] IN (
        SELECT a.[Id] FROM [dbo].[AtencionesMedicas] a
        WHERE ($atencionesQaWhere))
   OR r.[MedicoId] IN (
        SELECT m.[Id] FROM [dbo].[Medicos] m
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = m.[UsuarioId]
        WHERE ($where))
   OR r.[PacienteId] IN (
        SELECT p.[Id] FROM [dbo].[Pacientes] p
        INNER JOIN [dbo].[Usuarios] u ON u.[Id] = p.[UsuarioId]
        WHERE ($where));
"@ -Scalar

        $especialidadesRestantes = Invoke-SqlcmdChecked -Sql @"
SELECT COUNT(*) FROM [dbo].[Especialidades]
WHERE ($whereEspecialidad)
  AND [Id] NOT IN (1, 2, 3, 4);
"@ -Scalar

        if ($usuariosRestantes -eq 0 -and $turnosRestantes -eq 0 -and $atencionesRestantes -eq 0 -and $entradasRestantes -eq 0 -and $recetasRestantes -eq 0 -and $itemsRestantes -eq 0 -and $especialidadesRestantes -eq 0) {
            Write-Ok "No quedan usuarios, turnos, atenciones, historia, recetas ni especialidades de QA para los prefijos indicados."
        }
        else {
            Write-Fail "Quedaron $usuariosRestantes usuario(s), $turnosRestantes turno(s), $atencionesRestantes atención(es), $entradasRestantes entrada(s) de historia, $recetasRestantes receta(s), $itemsRestantes ítem(s) de receta y $especialidadesRestantes especialidad(es) de QA sin eliminar."
        }
    }
    else {
        Write-Host "WHATIF se eliminarían $totalUsuarios usuario(s), $totalTurnos turno(s), $totalDisponibilidades disponibilidad(es), $totalAtenciones atención(es), $totalEntradas entrada(s) de historia, $totalRecetas receta(s), $totalItemsReceta ítem(s) de receta y $totalEspecialidades especialidad(es). No se modificó la base." -ForegroundColor Yellow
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
        WHERE u.[Id] IS NULL)
  + (SELECT COUNT(*) FROM [dbo].[Turnos] t
        LEFT JOIN [dbo].[Medicos] m ON m.[Id] = t.[MedicoId]
        LEFT JOIN [dbo].[Pacientes] p ON p.[Id] = t.[PacienteId]
        LEFT JOIN [dbo].[Especialidades] e ON e.[Id] = t.[EspecialidadId]
        WHERE m.[Id] IS NULL OR p.[Id] IS NULL OR e.[Id] IS NULL)
  + (SELECT COUNT(*) FROM [dbo].[DisponibilidadesHorarias] d
        LEFT JOIN [dbo].[Medicos] m ON m.[Id] = d.[MedicoId]
        LEFT JOIN [dbo].[Especialidades] e ON e.[Id] = d.[EspecialidadId]
        WHERE m.[Id] IS NULL OR e.[Id] IS NULL)
  + (SELECT COUNT(*) FROM [dbo].[AtencionesMedicas] a
        LEFT JOIN [dbo].[Turnos] t ON t.[Id] = a.[TurnoId]
        LEFT JOIN [dbo].[Medicos] m ON m.[Id] = a.[MedicoId]
        LEFT JOIN [dbo].[Pacientes] p ON p.[Id] = a.[PacienteId]
        WHERE t.[Id] IS NULL OR m.[Id] IS NULL OR p.[Id] IS NULL)
  + (SELECT COUNT(*) FROM [dbo].[EntradasHistoriaClinica] e
        LEFT JOIN [dbo].[AtencionesMedicas] a ON a.[Id] = e.[AtencionMedicaId]
        LEFT JOIN [dbo].[Pacientes] p ON p.[Id] = e.[PacienteId]
        WHERE a.[Id] IS NULL OR p.[Id] IS NULL)
  + (SELECT COUNT(*) FROM [dbo].[RecetasMedicas] r
        LEFT JOIN [dbo].[AtencionesMedicas] a ON a.[Id] = r.[AtencionMedicaId]
        LEFT JOIN [dbo].[Medicos] m ON m.[Id] = r.[MedicoId]
        LEFT JOIN [dbo].[Pacientes] p ON p.[Id] = r.[PacienteId]
        WHERE a.[Id] IS NULL OR m.[Id] IS NULL OR p.[Id] IS NULL)
  + (SELECT COUNT(*) FROM [dbo].[ItemsReceta] i
        LEFT JOIN [dbo].[RecetasMedicas] r ON r.[Id] = i.[RecetaMedicaId]
        WHERE r.[Id] IS NULL);
"@
    $huerfanos = Invoke-SqlcmdChecked -Sql $huerfanosSql -Scalar
    if ($huerfanos -eq 0) {
        Write-Ok "No hay filas huérfanas en perfiles, turnos, atenciones, historia ni recetas."
    }
    else {
        Write-Fail "Hay $huerfanos fila(s) huérfana(s) en las tablas verificadas."
    }

    if (-not $SkipSeedCheck) {
        $seedAdmin = Invoke-SqlcmdChecked -Sql "SELECT COUNT(*) FROM [dbo].[Usuarios] WHERE [Email] = 'admin@hospital.local';" -Scalar
        if ($seedAdmin -eq 1) {
            Write-Ok "El admin seed (admin@hospital.local) sigue existiendo."
        }
        else {
            Write-Fail "El admin seed no existe o está duplicado (encontrados: $seedAdmin)."
        }

        $seedEspecialidades = Invoke-SqlcmdChecked -Sql "SELECT COUNT(*) FROM [dbo].[Especialidades] WHERE [Id] IN (1, 2, 3, 4);" -Scalar
        if ($seedEspecialidades -eq 4) {
            Write-Ok "Las 4 especialidades seed siguen existiendo."
        }
        else {
            Write-Fail "Se esperaban 4 especialidades seed y se encontraron $seedEspecialidades."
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
