# HospitalGestion

Sistema de gestión hospitalaria para administrar usuarios, perfiles, turnos, historia clínica y recetas con acceso estricto por roles (`Administrador`, `Medico` y `Paciente`).

El sistema cuenta con la implementación completa de los módulos `001-panel-usuarios`, `002-turnos-y-agenda` y `003-historia-clinica-y-recetas`, incluyendo despliegue con Docker Compose, CI con GitHub Actions, unificación de sesión (`PerfilContext`), deduplicación de peticiones (`inflight.js`), endpoint administrativo de solo lectura `GET /api/medicos/gestion`, catálogo demo de `Consultorios` sin persistencia y preservación de cuentas de pacientes legacy (`5051–5054`).

## Stack

- **Backend:** C# / ASP.NET Core Web API en .NET 9, Clean Architecture (`Domain`, `Application`, `Infrastructure`, `API`), Entity Framework Core 9 y SQL Server / LocalDB.
- **Frontend:** React 19 + Vite 8 en JavaScript, CSS propio y `react-router`.
- **Calidad:** smoke tests HTTP reproducibles, Swagger UI en Development y checklist E2E manual por rol.

## Estructura

```text
backend/                 Solución .NET (Domain, Application, Infrastructure, API)
frontend/                React + Vite
docs/                    Guía local, checklist E2E, notas de despliegue y bitácora
scripts/smoke/           Smoke tests HTTP de API
scripts/qa/              Limpieza controlada de datos de prueba en LocalDB
spec/                    Constitución y especificaciones
```

## Inicio rápido

Requisitos: .NET SDK 9, Node.js 20.19+ o 22.12+, SQL Server LocalDB y `sqlcmd`.

```powershell
# 1. Restaurar herramienta EF Core fijada en .config/dotnet-tools.json
dotnet tool restore

# 2. Configurar la clave JWT de desarrollo (mínimo 32 bytes; no se versiona)
Push-Location backend/src/HospitalGestion.API
dotnet user-secrets set "Jwt:Key" "<clave-aleatoria-de-32-bytes-o-mas>"
Pop-Location

# 3. Aplicar migraciones y seed en LocalDB
dotnet ef database update --project backend/src/HospitalGestion.Infrastructure --startup-project backend/src/HospitalGestion.Infrastructure

# 4. API en http://localhost:5207 (Swagger en /swagger)
dotnet run --project backend/src/HospitalGestion.API --launch-profile http

# 5. En otra terminal: frontend en http://localhost:5173
cd frontend
npm ci
Copy-Item .env.example .env.local
npm run dev
```

La contraseña del admin seed (`admin@hospital.local`) no está en el repositorio. Se recibe fuera de banda y, para scripts, se pasa por `HG_ADMIN_PASSWORD` o por parámetro.

## Build de producción y demo con Docker

```powershell
# Carpetas listas para publicar en artifacts/backend y artifacts/frontend
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/release/build-release.ps1

# Demo limpia con SQL Server, API y Nginx (requiere Docker Desktop y .env)
Copy-Item .env.example .env
# Editar .env y seguir docs/notas-despliegue.md (sección 8.2)
docker compose up -d db
# Con db healthy, aplicar migraciones desde el host:
# $env:ConnectionStrings__DefaultConnection = "<HOST_CONNECTION_STRING de .env>"
# dotnet tool restore; dotnet ef database update --project backend/src/HospitalGestion.Infrastructure --startup-project backend/src/HospitalGestion.Infrastructure
docker compose up -d --build api frontend
docker compose down -v
```

La API no aplica migraciones al arrancar: se ejecutan desde el host con `dotnet ef database update`. Las variables obligatorias, el detalle de Docker, `AllowedHosts`, CORS y las limitaciones conocidas (`UseForwardedHeaders`, `/health`) están en [Notas de despliegue y deep links](docs/notas-despliegue.md).

## Documentación

- [Guía de ejecución local](docs/guia-ejecucion-local.md)
- [Checklist E2E del módulo 001](docs/checklist-e2e-001-panel-usuarios.md)
- [Notas de despliegue y deep links](docs/notas-despliegue.md)
- [Smoke tests HTTP](scripts/smoke/README.md)
- [Backlog](docs/backlog-usuarios.md) y [bitácora](docs/progreso.md)

## Seguridad

- No versionar `Jwt:Key`, cadenas de conexión con credenciales ni contraseñas de usuarios.
- En Development se usa User Secrets; en otros entornos, variables de entorno o un gestor de secretos.
- Swagger UI y el documento OpenAPI solo se exponen en Development.
- CORS no usa comodines: los orígenes se configuran explícitamente por entorno.
