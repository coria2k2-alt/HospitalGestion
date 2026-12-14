# Backlog Enumerado — Módulo Usuarios y Roles (`001-panel-usuarios`)

## Reglas por tarea
1. Crear rama desde `main` / `develop`.
2. Pedir a OpenCode en modo **Plan** el plan en 5 puntos y dar el OK.
3. Ejecutar en modo **Build**, pedir qué se probó y qué falta probar, hacer commit y marcar `[x]`.

---

### Fase 1: Capa `Domain`
- [x] **01.** `[DOMAIN] P0:` Crear estructura inicial de la solución/proyectos .NET y entidades base `Rol` y `Usuario` (`feat/01-domain-usuario-rol`).
- [x] **02.** `[DOMAIN] P0:` Crear entidades de los 3 actores (`Administrador`, `Medico`, `Paciente`) y enums de estado/rol (`feat/02-domain-actores`).

### Fase 2: Capa `Application`
- [x] **03.** `[APPLICATION] P0:` Definir interfaces de repositorios (`IUsuarioRepository`, `IRolRepository`) y DTOs de autenticación/usuarios (`feat/03-application-interfaces-dtos`).
- [x] **04.** `[APPLICATION] P0:` Implementar servicios de autenticación (registro paciente, login, hashing) y gestión de usuarios por rol (`feat/04-application-servicios-auth-usuarios`).

### Fase 3: Capa `Infrastructure`
- [x] **05.** `[INFRASTRUCTURE] P0:` Configurar `AppDbContext`, Fluent API (claves, índices únicos de Email/DNI/Matrícula) y seed de roles + admin inicial (`feat/05-infra-dbcontext-seed`).
- [x] **06.** `[INFRASTRUCTURE] P0:` Implementar repositorios con EF Core y generar/aplicar migración inicial en SQL Server (`feat/06-infra-repos-migracion`).

### Fase 4: Capa `API`
- [x] **07.** `[API] P0:` Configurar `Program.cs`, JWT, políticas de autorización por rol (`Administrador`, `Medico`, `Paciente`) y Middleware global de errores (`feat/07-api-jwt-middleware`).
- [x] **08.** `[API] P1:` Crear `AuthController` (`login`, `register`) y `UsuariosController` (CRUD admin + perfil propio `/me`) (`feat/08-api-controllers-usuarios`).

### Fase 5: Capa `Frontend` (React + JavaScript + CSS)
- [x] **09.** `[FRONTEND] P0:` Inicializar proyecto React con Vite (JavaScript + CSS), estructurar carpetas (`pages/`, `components/`, `services/`, `context/`, `styles/`) y configurar cliente HTTP (`api.js`) con adjunto automático de token JWT (`feat/09-front-setup-api-react`).
- [x] **10.** `[FRONTEND] P0:` Implementar `AuthContext` (persistencia de sesión, decodificación/lectura de rol, logout) y pantallas `Login` y `Register` (registro de pacientes) con validaciones y redirección por rol (`feat/10-front-auth-react`).
- [x] **11.** `[FRONTEND] P0:` Crear layout base responsivo con CSS modular/variables (navbar según rol, menú lateral, manejo de estados de carga y alertas) y rutas protegidas (`PrivateRoute` / `RoleRoute`) (`feat/11-front-layout-rutas-react`).
- [x] **12.** `[FRONTEND] P1:` Crear panel de `Administrador`: listado paginado/filtrado de usuarios por rol y estado, alta de `Administrador` y `Médico`, edición y activación/desactivación (`feat/12-front-panel-admin-react`).
- [x] **13.** `[FRONTEND] P1:` Crear vistas base de `Médico` y `Paciente` y pantalla compartida de **Mi Perfil (`/perfil`)** conectada a `/api/usuarios/me` para consultar y actualizar datos propios por rol (`feat/13-front-paneles-medico-paciente-perfil`).

### Fase 6: Integración, Calidad y Cierre del Módulo
- [ ] **14.** `[API] P1:` Configurar CORS en `.NET` para el origen de Vite/React, esquema `Bearer` (JWT) en Swagger/OpenAPI y smoke tests de `AuthController` y `UsuariosController` (`feat/14-api-cors-swagger-smoke`).
- [ ] **15.** `[DOCS / QA] P2:` Documentar guía de ejecución local completa (SQL Server, migraciones EF Core, backend .NET 9 y frontend React) y checklist de pruebas end-to-end por rol (`feat/15-docs-qa-e2e`).