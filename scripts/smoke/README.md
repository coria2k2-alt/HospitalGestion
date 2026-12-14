# Smoke tests HTTP — Tarea #14

Script reproducibles para validar `AuthController` y `UsuariosController` contra la API real y LocalDB.

## Requisitos

- API en ejecución en `http://localhost:5207` con `ASPNETCORE_ENVIRONMENT=Development`.
- LocalDB `HospitalGestionDb` migrada y con el admin seed (`admin@hospital.local`).
- `sqlcmd` disponible en `PATH` (se usa para limpiar los datos `front14.%`).
- Contraseña del admin seed recibida por `-AdminPassword` o `HG_ADMIN_PASSWORD`. No se guarda en el repo.

## Ejecución

Con variable de entorno:

```powershell
$env:HG_ADMIN_PASSWORD = 'contraseña-del-admin-seed'
powershell -ExecutionPolicy Bypass -File scripts/smoke/api-smoke.ps1
```

Con parámetros:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/smoke/api-smoke.ps1 `
  -BaseUrl 'http://localhost:5207' `
  -AdminEmail 'admin@hospital.local' `
  -AdminPassword 'contraseña-del-admin-seed'
```

Para conservar los datos de prueba:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/smoke/api-smoke.ps1 -KeepData
```

## Qué valida

- OpenAPI en `/openapi/v1.json` con `securitySchemes.Bearer` y seguridad global.
- Swagger UI en `/swagger/index.html`.
- CORS: preflight permitido con `Access-Control-Allow-Origin`, origen no permitido sin ese header.
- Login de admin y de paciente; login inválido `401`.
- `401` sin token y con token inválido.
- `403` por rol al listar usuarios como paciente.
- `GET`/`PUT /api/usuarios/me`.
- Alta de Médico, email duplicado `409`, contraseña corta `400`.
- Edición, activación/desactivación, `404` y estado inválido `400`.

## Datos de prueba

El script crea usuarios con email `front14.%` y valores únicos por corrida. Al finalizar, salvo `-KeepData`, ejecuta `DELETE` sobre `Usuarios` con ese prefijo y verifica que no queden filas huérfanas en `Medicos`, `Pacientes` ni `Administradores`.

El código de salida es `0` si todas las comprobaciones pasan y `1` si falla alguna.
