# Backlog Enumerado — Sistema de Gestión Hospitalaria (`001` a `003`)

## Reglas por tarea
1. Crear rama desde `main` / `develop` / `master` actualizado.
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

### Fase 6: Integración, Calidad y Cierre del Módulo `001-panel-usuarios`
- [x] **14.** `[API] P1:` Configurar CORS en `.NET` para el origen de Vite/React, esquema `Bearer` (JWT) en Swagger/OpenAPI y smoke tests de `AuthController` y `UsuariosController` (`feat/14-api-cors-swagger-smoke`).
- [x] **15.** `[DOCS / QA] P2:` Documentar guía de ejecución local completa (SQL Server, migraciones EF Core, backend .NET 9 y frontend React) y checklist de pruebas end-to-end por rol (`feat/15-docs-qa-e2e`).

---

### Fase 7: Módulo `002-turnos-y-agenda` (Especialidades, Disponibilidad y Turnos)
- [x] **16.** `[002-DOMAIN+APP] P0:` Modelar entidades, enums y reglas de negocio de `Especialidad`, `DisponibilidadHoraria` (o agenda médica) y `Turno`, junto con sus DTOs, interfaces de repositorio y validaciones de superposición/estados (`feat/16-turnos-domain-application`).
- [x] **17.** `[002-INFRA+API] P0:` Configurar tablas, relaciones y migración EF Core en `Infrastructure`, implementar repositorios/servicios y exponer endpoints REST en `API` (catálogo de especialidades, agenda de médicos y reserva/consulta/cancelación/reprogramación de turnos con control de roles y `ProblemDetails`) (`feat/17-turnos-infra-api`).
- [ ] **18.** `[002-FRONT] P1:` Construir capa de servicio/errores, vistas de agenda y gestión de turnos para `Paciente` (buscar especialidad/médico, reservar y cancelar/ver sus turnos) y `Médico`/`Administrador` (ver agenda del día/semana y cambiar estados permitidos) integrada a `Navbar`/`Sidebar` (`feat/18-turnos-frontend`). *(Implementación/UI conectada en `fix/18-conectar-turnos-ui` + componentes base mergeados en PR #22; #24 corrigió estados `string`, lint, CSS/Alert y modales; verificación técnica OK, pendiente validación manual en navegador según `docs/checklist-e2e-cierre.md` antes de marcar `[x]`.)*

### Fase 8: Módulo `003-historia-clinica-y-recetas` (Atenciones, Evolución y Recetas)
- [x] **19.** `[003-DOMAIN+APP] P0:` Modelar entidades y reglas de `AtencionMedica` (vinculada a `Turno`, `Paciente` y `Médico`), `EntradaHistoriaClinica` y `RecetaMedica` / `ItemReceta`, junto con DTOs, repositorios y reglas de acceso/cierre de atención (`feat/19-atenciones-domain-application`).
- [x] **20.** `[003-INFRA+API] P0:` Implementar persistencia EF Core y migración, servicios de aplicación y endpoints REST en `API` para registrar atenciones, consultar historia clínica por paciente y emitir/consultar recetas, asegurando autorización estricta por rol y propiedad del registro (`feat/20-atenciones-infra-api`).
- [x] **21.** `[003-FRONT] P1:` Crear vistas y componentes en React para que el `Médico` registre la atención/diagnóstico y emita recetas desde un turno, y para que el `Paciente` consulte su historia clínica y recetas vigentes (`feat/21-atenciones-historia-recetas-frontend`).

### Fase 9: Integración Transversal, QA y Cierre
- [x] **22.** `[QA+DOCS] P1:` Ampliar smoke tests HTTP para cubrir flujos clave de turnos, atenciones y recetas (incluyendo `401`/`403`/`400`/`409` y limpieza de datos de prueba en `LocalDB`), actualizar documentación y ejecutar checklist E2E de cierre (`feat/22-qa-turnos-atenciones-cierre`).

- [x] **23.**  [FIX / API+DOCS] P2: Evaluar y resolver (si decidís habilitarlo) el ajuste mínimo de lectura de historia clínica para el médico dueño / por atención, y documentar explícitamente las decisiones clínicas y de alcance (feat/23-historia-acceso-medico-y-docs). *(Implementado `GET /api/atenciones/{id}/historia` acotado a la atención para admin/médico/paciente dueño; frontend de detalle médico conectado; smoke 196/196 PASS; `GET /api/historia-clinica/paciente/{id}` sin cambios.)*

- [ ] **24.**  [FRONTEND / POLISH] P2: Cerrar validación manual de #18 y #21 en navegador (responsive, teclado, estados vacíos/error) y corregir solo los defectos reales detectados o deuda CSS/lint acordada (fix/24-cierre-ui-turnos-y-clinica). *(Implementado en `fix/24-cierre-ui-turnos-y-clinica`: lint 0 errores, estados `string` de Turnos, `Alert variant`, reutilización de `Modal`/clases `clinica-*`/`perfil-*`, foco/teclado en `Modal`, cleanup `qa24.`; `npm run build` y smoke `196/196 PASS`. Pendiente validación manual en navegador con el checklist de `docs/checklist-e2e-cierre.md` para marcar `[x]`.)*

- [x] **25.**  [TESTS] P2: Agregar pruebas automatizadas clave (por ejemplo tests unitarios de reglas de dominio/aplicación en .NET o pruebas de smoke/integración) para no depender solo de pruebas manuales (feat/25-tests-automatizados-clave). *(Implementado `backend/tests/HospitalGestion.Tests` con xUnit y fakes manuales: Domain + Application 001/002/003, 147/147 PASS; build 0 errores/0 advertencias; sin cambios funcionales ni de LocalDB.)*

**Próximo paso:** #24 (validación manual pendiente en navegador según checklist) y luego #26/#27 (configuración/despliegue y cierre final).

Fase 10: Preparación de Entrega / Despliegue y Cierre Final
### Fase 19: Preparacion de Entrega/ Despliegue y Cierre Final

- [ ] **26.** [DEVOPS / CONFIG] P2: Revisar variables de entorno, perfiles de ejecución, Docker/build de producción (backend + frontend) y guía de despliegue/demostración limpia (feat/26-config-build-despliegue).

- [ ] **27.** [DOCS / RELEASE] P2: Auditoría final de docs/progreso.md, docs/backlog-usuarios.md, README y demo end-to-end completa lista para defensa/entrega/portfolio (chore/27-cierre-final-y-documentacion)
