# Smoke tests HTTP — Cierre (Tareas #14, #17, #20, #22, #23 y #34)

Script reproducible para validar contra la API real y LocalDB los flujos de:

- `001-panel-usuarios`: Auth, Usuarios, roles, perfiles y reglas de acceso.
- `002-turnos-y-agenda`: Especialidades, Disponibilidades, Turnos y concurrencia.
- `003-historia-clinica-y-recetas`: Atenciones, Historia clínica, Recetas y cierre.
- Transversal: OpenAPI/Swagger, CORS, `ProblemDetails`, usuario inactivo y limpieza.

## Requisitos

- API en ejecución en `http://localhost:5207` con `ASPNETCORE_ENVIRONMENT=Development`.
- LocalDB `HospitalGestionDb` migrada y con el admin seed (`admin@hospital.local`).
- `sqlcmd` disponible en `PATH`.
- Opcional: contraseña del admin seed por `-AdminPassword` o `HG_ADMIN_PASSWORD`.
  Si no se define, el smoke crea un admin temporal con prefijo QA directamente en
  LocalDB (hash compatible con `Pbkdf2PasswordHasher`), no modifica el seed y lo
  elimina en la limpieza final.

## Ejecución

Con variable de entorno:

```powershell
$env:HG_ADMIN_PASSWORD = 'contraseña-del-admin-seed'
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/smoke/api-smoke.ps1
```

Con parámetros:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/smoke/api-smoke.ps1 `
  -BaseUrl 'http://localhost:5207' `
  -AdminEmail 'admin@hospital.local' `
  -AdminPassword 'contraseña-del-admin-seed'
```

Sin contraseña del admin seed (admin temporal QA):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/smoke/api-smoke.ps1
```

Para conservar los datos de prueba:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/smoke/api-smoke.ps1 -KeepData
```

## Parámetros

| Parámetro | Default | Descripción |
| --- | --- | --- |
| `-BaseUrl` | `http://localhost:5207` | URL base de la API. |
| `-AdminEmail` | `admin@hospital.local` | Email del admin seed. |
| `-AdminPassword` | `$env:HG_ADMIN_PASSWORD` | Contraseña del admin seed; si falta, usa admin temporal QA. |
| `-Server` | `(localdb)\MSSQLLocalDB` | Servidor SQL usado por la limpieza. |
| `-Database` | `HospitalGestionDb` | Base usada por la limpieza. |
| `-Prefix` | `qa23.` | Prefijo de emails/datos QA; debe cumplir `^(front|qa)\d{2}\.$`. |
| `-KeepData` | desactivado | No ejecuta la limpieza final. |

## Qué valida

- **OpenAPI y Swagger:** `/openapi/v1.json` con `securitySchemes.Bearer` (`http`/`bearer`)
  y seguridad global; `/swagger/index.html` responde 200.
- **CORS:** preflight permitido con `Access-Control-Allow-Origin` y métodos; origen no
  permitido sin ese header.
- **Autenticación:** login admin, admin temporal si falta contraseña; registro de dos
  pacientes; login de pacientes y médicos; contraseña inválida `401`; perfil `/me` con
  `pacienteId`/`medicoId`.
- **Regresión 001:** `401` sin token/token inválido, `403` por rol, listado admin,
  edición de perfil propio, email duplicado `409`, contraseña corta `400`, rechazo de
  alta de Paciente `400`, edición admin, `404` y estado inválido `400`.
- **Especialidades 002:** catálogo con las 4 seed intactas, `403` a paciente, alta,
  duplicada `409`, duración inválida `400`, edición, activar/desactivar y `404`.
- **Disponibilidades 002:** `403` a paciente, alta, superpuesta `409`, `403` por médico
  ajeno, listado por médico, edición y activar/desactivar.
- **Turnos 002:** franjas disponibles con fecha dinámica en zona
  `Argentina Standard Time` (hoy + 14 días, 09:00–12:00), `403` a médico al reservar,
  turno en pasado `400`, reserva, slot ocupado `409`, consulta por dueño/ajeno/admin,
  listados por paciente/médico con `403` a ajenos, reprogramación (ocupado `409`,
  pasado `400`, fuera de disponibilidad `400`, ajeno `403`, válida), cancelación
  (ajena `403`, dueño, finalizado `400`, reprogramar cancelado `400`), reserva
  concurrente del mismo slot (`1×201 + 1×409`), transiciones de estado
  (`Reservado -> Confirmado -> Atendido`, retrocesos/cancelación por `/estado` `400`,
  enum inválido `400`, terminal `400`, inexistente `404`).
- **Cobertura QA #34:** cancelación por paciente dueño, médico asignado y administrador;
  rechazos por médico ajeno (`403`), turno ya `Atendido` (`400`) y motivo de 501
  caracteres (`400`); choque de horario (`409`); límites de `motivoConsulta` (500) y
  `observaciones` (1001); validación de médico/especialidad inactivos o inexistentes e
  IDs inválidos (`400`/`404`/`409`); y fechas de turnos/atenciones serializadas en UTC
  con sufijo `Z`.
- **Atenciones e Historia 003:** alta por médico dueño, `403` a paciente/médico ajeno,
  duplicada `409`, sin diagnóstico `400`, turno inexistente `404`, consultas por
  dueño/ajeno/admin, listados por paciente/médico, historia por médico dueño,
  `403` ajenos, ID inconsistente `400`, vacía `400`, historia visible para paciente
  dueño/admin y `403` para médico/otro paciente. Historia por atención
  (`GET /api/atenciones/{id}/historia`): `200` para médico/paciente dueños, `401` sin
  token, `403` con otro médico y `404` inexistente, siempre con `ProblemDetails`.
- **Recetas 003:** `403` a paciente/médico ajeno, sin ítems `400`, medicamento vacío
  `400`, atención inexistente `404`, alta con ítem, consultas por dueño/ajeno/admin,
  listados por paciente/médico.
- **Cierre de atención:** `403` a paciente/médico ajeno, cierre por dueño, re-cierre
  `400`, historia en atención cerrada `400`.
- **Usuario inactivo:** desactivar, login `403` (discrepancia documentada: el contrato
  actual devuelve `403`, no `401`), reactivar.
- **Respuestas de error:** `ProblemDetails` (`application/problem+json`) en los casos
  `400/401/403/404/409` verificados.

## Datos de prueba y limpieza

El script crea datos con el prefijo `qa23.` (pacientes, médicos, admin temporal si
corresponde, especialidad, disponibilidad, turnos, atención, historia y recetas) y los
elimina en `finally` salvo `-KeepData`, invocando `scripts/qa/cleanup-localdb.ps1`.

El borrado respeta el orden de FKs `Restrict`:
`ItemsReceta -> RecetasMedicas -> EntradasHistoriaClinica -> AtencionesMedicas ->
Turnos -> DisponibilidadesHorarias -> Usuarios -> Especialidades` QA.

Al finalizar verifica que no quedan datos QA, que no hay filas huérfanas, que el admin
seed (`admin@hospital.local`) sigue existiendo y que las 4 especialidades seed siguen
intactas.

El código de salida es `0` si todas las comprobaciones pasan y `1` si falla alguna.
Resultado esperado en la corrida de cierre: **231/231 PASS**.
