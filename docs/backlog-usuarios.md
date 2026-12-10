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
- [ ] **06.** `[INFRASTRUCTURE] P0:` Implementar repositorios con EF Core y generar/aplicar migración inicial en SQL Server (`feat/06-infra-repos-migracion`).

### Fase 4: Capa `API`
- [ ] **07.** `[API] P0:` Configurar `Program.cs`, JWT, políticas de autorización por rol (`Administrador`, `Medico`, `Paciente`) y Middleware global de errores (`feat/07-api-jwt-middleware`).
- [ ] **08.** `[API] P1:` Crear `AuthController` (`login`, `register`) y `UsuariosController` (CRUD admin + perfil propio `/me`) (`feat/08-api-controllers-usuarios`).

### Fase 5: Capa `Frontend` (Bootstrap)
- [ ] **09.** `[FRONTEND] P0:` Crear `login.html`, `register.html` y cliente HTTP (`api.js`) con manejo de token y redirección por rol (`feat/09-front-auth-bootstrap`).
- [ ] **10.** `[FRONTEND] P1:` Crear panel de `Administrador` (gestión de usuarios/médicos) y vistas base de `Médico` y `Paciente` con Bootstrap (`feat/10-front-paneles-actores`).