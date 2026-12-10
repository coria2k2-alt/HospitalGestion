# Progreso del Proyecto — Gestión Hospitalaria

- **Estado actual:** Estructura inicial del backend en .NET 9 creada con Clean Architecture (`Domain`, `Application`, `Infrastructure`, `API`) y entidades base de dominio `Rol` y `Usuario`.
- **Orden definido:** Backend por capas (`Domain` -> `Application` -> `Infrastructure` -> `API`) y luego `Frontend` con Bootstrap, iniciando por `001-panel-usuarios`.
- **Tarea #01 completada:**
  - Archivos creados: `backend/HospitalGestion.sln`, `HospitalGestion.Domain.csproj`, `HospitalGestion.Application.csproj`, `HospitalGestion.Infrastructure.csproj`, `HospitalGestion.API.csproj`, `Entities/Rol.cs`, `Entities/Usuario.cs`.
- **Próximo paso:** Tarea #02 - `[DOMAIN] P0: Crear entidades de los 3 actores (Administrador, Medico, Paciente) y enums de estado/rol (feat/02-domain-actores)`.