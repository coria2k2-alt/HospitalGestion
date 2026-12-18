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

- [x] **24.**  [FRONTEND / POLISH] P2: Cerrar validación manual de #18 y #21 en navegador (responsive, teclado, estados vacíos/error) y corregir solo los defectos reales detectados o deuda CSS/lint acordada (fix/24-cierre-ui-turnos-y-clinica). *(Implementado en `fix/24-cierre-ui-turnos-y-clinica`: lint 0 errores, estados `string` de Turnos, `Alert variant`, reutilización de `Modal`/clases `clinica-*`/`perfil-*`, foco/teclado en `Modal`, cleanup `qa24.`; `npm run build` y smoke `196/196 PASS`. Pendiente validación manual en navegador con el checklist de `docs/checklist-e2e-cierre.md` para marcar `[x]`.)*

- [x] **25.**  [TESTS] P2: Agregar pruebas automatizadas clave (por ejemplo tests unitarios de reglas de dominio/aplicación en .NET o pruebas de smoke/integración) para no depender solo de pruebas manuales (feat/25-tests-automatizados-clave).


### Fase 10: Inicio Institucional, Navegación Enriquecida y Estadísticas

- [ ] **26.** [FRONT / NAV] P1: Rediseñar la barra superior y el menú de navegación con menús desplegables/secciones claras (El Hospital, Pacientes, Profesionales, Especialidades, Institucional), accesos rápidos y barra de búsqueda rápida en la cabecera (feat/26-front-nav-buscador-header). *(Implementado en `feat/26-front-nav-buscador-header` como frontend puro: menú de secciones por rol con `Próximamente` para lo no construido, accesos rápidos, búsqueda estática filtrada por rol y navegación directa, dropdowns accesibles en escritorio (>820px) y `Sidebar` como drawer mobile (<=820px) con búsqueda/accesos; sin tocar backend, `api.js`, auth ni guards. Archivos nuevos: `components/layout/NavDropdown.jsx`, `components/layout/QuickSearch.jsx`, `hooks/useDismissible.js`, `services/navigationSearch.js`, `styles/header.css`; modificados: `components/layout/navigation.js`, `Navbar.jsx`, `Sidebar.jsx`, `AppLayout.jsx`, `styles/layout.css`, `main.jsx`, docs. Verificación: lint 0 errores, build frontend OK (94 módulos), backend build 0 errores/0 advertencias, Node 25/25 PASS, SSR 35/35 PASS, Edge headless 25/25 PASS. Pendiente validación manual en navegador (responsive real, teclado/touch, modal, login/logout/sesión) para marcar `[x]`.)*

- [x] **27.** [FRONT / HOME] P1: Enriquecer la pantalla de inicio (Home / portales de acceso) con hero institucional, grilla de accesos rápidos con botones/tarjetas a las acciones principales y sección de información hospitalaria (Bienvenida, Autoridades, Guía para pacientes, Guardia y contacto) (feat/27-front-home-accesos-institucional). *(Implementado en `feat/27-front-home-accesos-institucional` como frontend puro: hero institucional, grilla de accesos rápidos por rol con `Próximamente` para lo no construido y sección de información hospitalaria en `/admin`, `/medico` y `/paciente`; sin tocar `App.jsx`, `navigation.js`, guards, `api.js` ni `backend/`. Archivos nuevos: `components/home/HomeHero.jsx`, `QuickAccessGrid.jsx`, `HospitalInfo.jsx`, `homeContent.js`, `styles/home.css`; modificados: `pages/admin/AdminHome.jsx`, `pages/medico/MedicoHome.jsx`, `pages/paciente/PacienteHome.jsx`, `main.jsx`, docs. Verificación: lint 0 errores, build frontend OK (99 módulos), backend build 0 errores/0 advertencias. Pendiente validación manual en navegador (desktop/768/360, teclado/foco, contraste y accesos por rol) para marcar `[x]`.)*

- [ ] **28.** [FRONT / STATS] P1: Incorporar el bloque de Estadísticas / Indicadores (estilo tarjetas/métricas sobre banner con fondo clínico sutil, legibilidad garantizada y modo responsivo) conectado a datos reales del sistema o métricas resumidas (feat/30-front-estadisticas-home). *(Implementado en `feat/30-front-estadisticas-home` como frontend puro: `StatsBanner` con banner clínico sutil, tarjetas responsivas y alta legibilidad en `/admin`, `/medico` y `/paciente`, conectado a endpoints reales permitidos por rol con `Promise.allSettled` y fallback `—`/“No disponible” sin inventar datos; sin tocar `backend/`, `api.js`, `AuthContext`, guards ni rutas. Archivos nuevos: `services/estadisticasService.js`, `hooks/useEstadisticasHome.js`, `components/home/StatsBanner.jsx`; modificados: `components/home/homeContent.js`, `pages/admin/AdminHome.jsx`, `pages/medico/MedicoHome.jsx`, `pages/paciente/PacienteHome.jsx`, `styles/home.css`, docs. Verificación técnica: lint 0 errores, build frontend OK (104 módulos), backend build 0 errores/0 advertencias, harness Node/SSR temporal PASS. Pendiente validación manual en navegador (desktop/768/360, contraste, teclado/foco, estados carga/error/fallo parcial y roles) para marcar `[x]`.)*

- [ ] **29.** [FRONT / ESPECIALIDADES] P2: Crear vista/sección pública o autenticable de Equipos y Especialidades (catálogo de especialidades, médicos asociados y accesos directos para solicitar turno o consultar información) (`feat/29-front-catalogo-especialidades`). *(Implementado en `feat/29-front-catalogo-especialidades` como frontend puro: ruta autenticada `/especialidades` dentro de `RequireAuth` + `AppLayout` para los tres roles, catálogo de especialidades activas desde `GET /api/especialidades?soloActivas=true`, búsqueda local insensible a acentos, estados carga/error/reintento/vacío, respaldo explícito de equipo profesional sin inventar datos, CTA “Solicitar turno” para Paciente hacia `/paciente/turnos/nuevo` con aviso de que el formulario llega en `#31`, y acceso secundario del Médico a `/medico/atenciones`. Navegación actualizada (Administrador activa Especialidades manteniendo Consultorios como `Próximamente`; Médico y Paciente agregan “Equipos y especialidades”), accesos rápidos en las tres homes y referencia de rama corregida a `feat/29-front-catalogo-especialidades`. Sin cambios en `backend/`, `api.js`, `AuthContext`, guards, `navigationSearch.js`, `QuickAccessGrid.jsx` ni `LocalDB`. Archivos nuevos: `pages/especialidades/EspecialidadesCatalogo.jsx`, `components/especialidades/EspecialidadCard.jsx`, `components/especialidades/EspecialidadesFiltros.jsx`, `hooks/useEspecialidadesCatalogo.js`, `styles/especialidades.css`; modificados: `App.jsx`, `main.jsx`, `components/layout/navigation.js`, `components/home/homeContent.js`, `services/especialidadesService.js`, docs. Verificación técnica: `npm run lint` 0 errores, `npm run build` OK (109 módulos), `dotnet build` 0 errores/0 advertencias, `dotnet test` 147/147 PASS, harness Node de helpers/navegación OK. Pendiente validación manual en navegador (carga real con JWT por rol, error/reintento, búsqueda, `360px`/`768px`/escritorio, teclado/foco y consola) para marcar `[x]`.)*

- [ ] **30.** [FRONT / UX-HOME] P2: Pulir jerarquía visual, botones de acción, estados vacíos/cargando, contraste sobre fondos con imagen y comportamiento responsivo (360px, 768px, escritorio) y por teclado en toda la nueva portada (fix/32-front-pulido-ui-home).

- [x] **30.** [API / TURNOS] P1: Verificar/completar los endpoints de consulta de horarios o disponibilidades libres, creación de turno (POST) y cancelación de turno (PATCH/POST) respetando reglas de negocio, estados y permisos (`feat/30-api-crear-cancelar-turnos`). *(Auditados los endpoints existentes de #17 sin cambiar contratos ni frontend: `TurnoService` ahora valida longitudes máximas de motivos/observaciones e IDs positivos, rechaza médico inactivo en `/api/turnos/disponibles` con `400` y distingue el mensaje de turno ya cancelado; se mantienen `201/400/403/404/409` y el rechazo explícito de cancelación en estados terminales/iniciados. Tests unitarios nuevos en `TurnoServiceTests`: `154/154 PASS`; build `0 errores / 0 advertencias`; smoke `196/196 PASS` con limpieza `qa30.`. Sin cambios de migración ni pendientes manuales de UI; integración de formulario/modal y ampliación de smoke quedan para `#31/#32/#34`.)*


### Fase 11: Turnos y Reservas de turnos
[ ] 31. [FRONT / CREAR-TURNO] P1: Reemplazar el marcador de posición en /paciente/turnos/nuevo por el formulario real para crear turnos (selección de especialidad/médico, fecha y horario disponible, estados de carga, éxito y error de conflicto/validación) (feat/31-front-crear-turno).

[ ] 32. [FRONT / CANCELAR-TURNO] P1: Integrar la acción de cancelar turno con confirmación en el modal accesible existente, actualización inmediata del listado y manejo de estados inválidos o errores (feat/32-front-cancelar-turno).

[ ] 33. [FRONT / ESTADOS-TURNOS] P2: Cubrir lo que falte en la experiencia de crear/cancelar turnos: estados vacíos (sin turnos o sin horarios disponibles), distinción visual clara entre turnos activos y cancelados, y refresco consistente de datos (fix/33-front-estados-flujo-turnos).

[ ] 34. [QA / TURNOS] P2: Ampliar pruebas automatizadas y smoke HTTP cubriendo alta y cancelación de turnos (incluyendo casos de choque horario, permisos y cancelación no permitida) y verificar limpieza de LocalDB (test/34-qa-crear-cancelar-turnos).

### Fase 12: Preparacion de Entrega/ Despliegue y Cierre Final

- [ ] **31.** [DEVOPS / CONFIG] P2: Revisar variables de entorno, perfiles de ejecución, Docker/build de producción (backend + frontend) y guía de despliegue/demostración limpia (feat/26-config-build-despliegue).

- [ ] **32.** [DOCS / RELEASE] P2: Auditoría final de docs/progreso.md, docs/backlog-usuarios.md, README y demo end-to-end completa lista para defensa/entrega/portfolio (chore/27-cierre-final-y-documentacion)
