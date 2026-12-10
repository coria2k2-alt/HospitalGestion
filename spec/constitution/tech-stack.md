# Tech Stack — Gestión Hospitalaria

## Backend y Base de Datos
- **Framework:** C# / ASP.NET Core Web API.
- **ORM:** Entity Framework Core (Code First, migraciones con `dotnet ef`, `DbContext`, relaciones explícitas y validaciones).
- **Base de Datos:** SQL Server (cadena de conexión configurada en `appsettings.json` / User Secrets).

## Frontend
- **Tecnologías:** HTML5, CSS3, JavaScript (ES6+) y React.
- **Comunicación:** Consumo de endpoints REST del backend mediante `fetch`.

## Convenciones
- Separar entidades de dominio, DTOs de entrada/salida y controladores/servicios.
- Código y nombres de dominio consistentes en español o inglés según convención definida en `plan.md`, sin mezclar idiomas dentro de una misma clase.

## Arquitectura y Patrones de Diseño
- **Arquitectura en Capas (Clean Architecture simplificada):**
  - `Domain/`: Entidades, Enums y reglas de negocio puras (sin dependencias de EF Core ni HTTP).
  - `Application/`: Casos de uso / Servicios, DTOs e Interfaces de repositorios.
  - `Infrastructure/`: `AppDbContext` (EF Core + SQL Server), configuraciones Fluent API, migraciones e implementación de repositorios.
  - `API/`: Controladores REST delgados, middlewares y configuración de inyección de dependencias (`Program.cs`).
- **Patrones obligatorios:**
  - **Repository Pattern:** Acceso a datos encapsulado tras interfaces en `Application/` e implementados en `Infrastructure/`.
  - **DTO Pattern:** Nunca exponer entidades de `Domain/` directamente en los endpoints de `API/`.
  - **Dependency Injection:** Registrar servicios y repositorios con ciclo de vida `Scoped` en `Program.cs`.
  - **Middleware de Excepciones:** Manejo centralizado de errores HTTP (400, 404, 409, 500) sin llenar los controladores de bloques `try-catch`.