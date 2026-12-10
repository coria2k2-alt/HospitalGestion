# Progreso del Proyecto — Gestión Hospitalaria

- **Estado actual:** Estructura inicial del backend en .NET 9 creada con Clean Architecture (`Domain`, `Application`, `Infrastructure`, `API`) y capa `Domain` completa con entidades base y actores.
- **Orden definido:** Backend por capas (`Domain` -> `Application` -> `Infrastructure` -> `API`) y luego `Frontend` con Bootstrap, iniciando por `001-panel-usuarios`.
- **Tarea #01 completada:**
  - Archivos creados: `backend/HospitalGestion.sln`, `HospitalGestion.Domain.csproj`, `HospitalGestion.Application.csproj`, `HospitalGestion.Infrastructure.csproj`, `HospitalGestion.API.csproj`, `Entities/Rol.cs`, `Entities/Usuario.cs`.
- **Tarea #02 completada:**
  - Archivos creados: `Enums/TipoRol.cs`, `Enums/EstadoUsuario.cs`, `Entities/Administrador.cs`, `Entities/Medico.cs`, `Entities/Paciente.cs`.
  - Archivo modificado: `Entities/Usuario.cs` (propiedad `Estado` de tipo `EstadoUsuario` y navegaciones 1:1 `Administrador?`, `Medico?`, `Paciente?`; se reemplazó `bool Activo`).
- **Tarea #03 completada:**
  - Archivos creados: `Interfaces/Repositories/IUsuarioRepository.cs`, `Interfaces/Repositories/IRolRepository.cs`, `DTOs/Auth/LoginRequestDto.cs`, `DTOs/Auth/RegistroPacienteRequestDto.cs`, `DTOs/Auth/AuthResponseDto.cs`, `DTOs/Usuarios/UsuarioDto.cs`, `DTOs/Usuarios/CrearUsuarioRequestDto.cs`, `DTOs/Usuarios/ActualizarUsuarioRequestDto.cs`, `DTOs/Roles/RolDto.cs`.
  - `HospitalGestion.Application.csproj` solo referencia a `Domain` (sin paquetes EF Core/ASP.NET); ningún DTO de salida expone `PasswordHash`.
- **Tarea #04 completada:**
  - Archivos creados en `HospitalGestion.Application`: `Interfaces/Security/IPasswordHasher.cs`, `Interfaces/Security/IJwtTokenGenerator.cs`, `Security/Pbkdf2PasswordHasher.cs`, `Interfaces/Services/IAuthService.cs`, `Interfaces/Services/IUsuarioService.cs`, `Services/AuthService.cs`, `Services/UsuarioService.cs`, `Common/RolesSistema.cs`, `Mappings/UsuarioMapper.cs`, `Exceptions/NotFoundException.cs`, `Exceptions/ConflictException.cs`, `Exceptions/UnauthorizedException.cs`, `Exceptions/ForbiddenException.cs`, `Exceptions/ValidationException.cs`.
  - Archivos modificados: `DTOs/Usuarios/CrearUsuarioRequestDto.cs`, `DTOs/Usuarios/ActualizarUsuarioRequestDto.cs` (campos opcionales de perfil por rol).
  - Hashing con PBKDF2 (`System.Security.Cryptography`, sin paquetes); JWT solo como interfaz `IJwtTokenGenerator` (implementación real en #07); `Application.csproj` sigue referenciando solo a `Domain`; ningún DTO expone `PasswordHash`.
  - Compilación verificada: `dotnet build backend/HospitalGestion.sln` -> 0 errores, 0 advertencias.
  - Pendiente para #05/#06: los repositorios EF deben resolver el rol del usuario; para actualizar perfiles por rol, `ObtenerPorIdAsync` debe cargar las navegaciones `Administrador`/`Medico`/`Paciente`.
- **Próximo paso:** Tarea #05 - `[INFRASTRUCTURE] P0: Configurar AppDbContext, Fluent API (claves, índices únicos de Email/DNI/Matrícula) y seed de roles + admin inicial (feat/05-infra-dbcontext-seed)`.