# Progreso del Proyecto — Gestión Hospitalaria

- **Estado actual:** Estructura inicial del backend en .NET 9 creada con Clean Architecture (`Domain`, `Application`, `Infrastructure`, `API`) y capa `Domain` completa con entidades base y actores.
- **Orden definido:** Backend por capas (`Domain` -> `Application` -> `Infrastructure` -> `API`) y luego `Frontend` con Bootstrap, iniciando por `001-panel-usuarios`.
- **Tarea #01 completada:**
  - Archivos creados: `backend/HospitalGestion.sln`, `HospitalGestion.Domain.csproj`, `HospitalGestion.Application.csproj`, `HospitalGestion.Infrastructure.csproj`, `HospitalGestion.API.csproj`, `Entities/Rol.cs`, `Entities/Usuario.cs`.
- **Tarea #02 completada:**
  - Archivos creados: `Enums/TipoRol.cs`, `Enums/EstadoUsuario.cs`, `Entities/Administrador.cs`, `Entities/Medico.cs`, `Entities/Paciente.cs`.
  - Archivo modificado: `Entities/Usuario.cs` (propiedad `Estado` de tipo `EstadoUsuario` y navegaciones 1:1 `Administrador?`, `Medico?`, `Paciente?`; se reemplazó `bool Activo`).
- **Próximo paso:** Tarea #03 - `[APPLICATION] P0: Definir interfaces de repositorios (IUsuarioRepository, IRolRepository) y DTOs de autenticación/usuarios (feat/03-application-interfaces-dtos)`.