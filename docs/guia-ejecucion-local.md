# Guía de ejecución local — HospitalGestion

Esta guía explica cómo levantar el sistema completo en Windows, verificar la base de datos, ejecutar los smoke tests y limpiar los datos de prueba de los módulos `001-panel-usuarios`, `002-turnos-y-agenda` y `003-historia-clinica-y-recetas`.

## 1. Arquitectura en una mirada

El backend sigue Clean Architecture:

```text
Domain          Entidades y reglas de negocio
Application     Casos de uso, DTOs e interfaces
Infrastructure  EF Core, SQL Server, repositorios y seed
API             Controllers, JWT, CORS, Swagger y composición
```

El frontend consume la API por HTTP y guarda la sesión JWT en el navegador. En desarrollo, Vite hace proxy de `/api` hacia `http://localhost:5207`, por lo que el navegador no necesita CORS para el flujo normal. CORS sigue configurado para permitir llamadas directas desde `http://localhost:5173` y `http://127.0.0.1:5173`.

## 2. Prerrequisitos

| Herramienta | Versión / verificación |
| --- | --- |
| Windows | 10 u 11 |
| .NET SDK | 9.0 (`dotnet --version`) |
| Node.js | 20.19+ o 22.12+ (`node --version`) |
| npm | Incluido con Node (`npm --version`) |
| LocalDB | `sqllocaldb info` |
| sqlcmd | `sqlcmd -?` |
| PowerShell | 5.1 o superior (`$PSVersionTable.PSVersion`) |

Opcional: una instancia de SQL Server si no se quiere usar LocalDB.

```powershell
dotnet --version
node --version
npm --version
sqllocaldb info
sqlcmd -?
```

> Vite 8 requiere Node 20.19+ o 22.12+. Una versión anterior puede fallar al iniciar el servidor de desarrollo.

## 3. Herramientas .NET locales

El repositorio fija `dotnet-ef` en `9.0.8` mediante `.config/dotnet-tools.json`. Esto evita que una instalación global más nueva (por ejemplo EF Core 10) intente ejecutar migraciones contra un proyecto EF Core 9.

Desde la raíz del repositorio:

```powershell
dotnet tool restore
dotnet ef --version
```

Resultado esperado: `9.0.8`.

## 4. Secretos de desarrollo

### 4.1 Clave JWT

La API valida que `Jwt:Key` exista y tenga al menos 32 bytes. En Development se configura con User Secrets, fuera del repositorio.

Generar una clave aleatoria:

```powershell
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

Guardarla en el proyecto API:

```powershell
Push-Location backend/src/HospitalGestion.API
dotnet user-secrets set "Jwt:Key" "<clave-generada>"
dotnet user-secrets list
Pop-Location
```

No pegar la clave en `appsettings*.json`, en documentación ni en commits. En otros entornos se inyecta como variable de entorno `Jwt__Key` o desde un gestor de secretos.

### 4.2 Contraseña del admin seed

El seed crea el usuario `admin@hospital.local` con rol Administrador. La contraseña no está versionada ni debe documentarse: se recibe fuera de banda.

Para los scripts de QA se pasa por variable de entorno o parámetro:

```powershell
$env:HG_ADMIN_PASSWORD = "<contraseña-recibida>"
```

No crear scripts que escriban contraseñas en el repositorio ni en archivos temporales persistentes.

### 4.3 Cadena de conexión

En Development, `appsettings.Development.json` usa LocalDB:

```text
Server=(localdb)\MSSQLLocalDB;Database=HospitalGestionDb;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True
```

Para usar otra instancia, sobreescribir sin editar el archivo versionado:

```powershell
$env:ConnectionStrings__DefaultConnection = "Server=localhost;Database=HospitalGestionDb;User Id=<usuario>;Password=<password>;TrustServerCertificate=True"
```

> No commitear cadenas con credenciales reales.

## 5. Base de datos y migraciones

### 5.1 Crear o actualizar la base

Desde la raíz:

```powershell
dotnet tool restore

dotnet ef migrations list `
  --project backend/src/HospitalGestion.Infrastructure `
  --startup-project backend/src/HospitalGestion.Infrastructure

dotnet ef database update `
  --project backend/src/HospitalGestion.Infrastructure `
  --startup-project backend/src/HospitalGestion.Infrastructure
```

Se usa `HospitalGestion.Infrastructure` como startup porque contiene `Microsoft.EntityFrameworkCore.Design` y `AppDbContextFactory`. La API no referencia ese paquete de diseño, por lo que usarla como startup hace que `dotnet ef` falle al cargar `Microsoft.EntityFrameworkCore.Design`.

La base por defecto es `HospitalGestionDb` en `(localdb)\MSSQLLocalDB`.

### 5.2 Verificar tablas y seed

```powershell
sqlcmd -S "(localdb)\MSSQLLocalDB" -d HospitalGestionDb -Q "SELECT name FROM sys.tables ORDER BY name;"
sqlcmd -S "(localdb)\MSSQLLocalDB" -d HospitalGestionDb -Q "SELECT Id, Nombre FROM Roles ORDER BY Id;"
sqlcmd -S "(localdb)\MSSQLLocalDB" -d HospitalGestionDb -Q "SELECT Email, Estado FROM Usuarios ORDER BY Email;"
sqlcmd -S "(localdb)\MSSQLLocalDB" -d HospitalGestionDb -Q "SELECT Id, Nombre, DuracionTurnoMinutos FROM Especialidades ORDER BY Id;"
```

Esperado:

- Tablas de usuarios, roles, médicos y pacientes.
- Roles `Administrador`, `Medico` y `Paciente`.
- Usuario `admin@hospital.local` activo.
- Especialidades seed con IDs 1 a 4: Clínica Médica, Cardiología, Pediatría y Dermatología.

No borrar ni desactivar el admin seed durante las pruebas.

## 6. Levantar el backend

Desde la raíz:

```powershell
dotnet run --project backend/src/HospitalGestion.API --launch-profile http
```

El perfil `http` escucha en:

- API: `http://localhost:5207`
- Swagger UI: `http://localhost:5207/swagger`
- OpenAPI: `http://localhost:5207/openapi/v1.json`

El perfil `https` también existe (`https://localhost:7059`), pero para QA local se recomienda `http` y evitar advertencias de certificado. En `Development`, la API no ejecuta `UseHttpsRedirection`, así que las llamadas por `http://localhost:5207` no se redirigen a HTTPS ni generan un `307`; en producción la redirección se mantiene.

### 6.1 Usar Swagger

1. Abrir `http://localhost:5207/swagger`.
2. Ejecutar `POST /api/auth/login` con `admin@hospital.local` y la contraseña recibida.
3. Copiar el `token` de la respuesta.
4. Usar **Authorize** y pegar solo el token, sin el prefijo `Bearer`.
5. Probar endpoints protegidos.

### 6.2 Endpoints del módulo de turnos

Todos requieren JWT. Las fechas y horas de turnos se envían y reciben en UTC (`DateTime` ISO 8601); las franjas de disponibilidad usan `HH:mm:ss` y el día local configurado en `Agenda:ZonaHoraria` (por defecto `America/Buenos_Aires`).

| Método | Ruta | Roles |
| --- | --- | --- |
| GET | `/api/especialidades` | Cualquier autenticado |
| POST/PUT/PATCH | `/api/especialidades` | Administrador |
| GET | `/api/disponibilidades?medicoId=` | Administrador o médico dueño |
| GET | `/api/disponibilidades/{id}` | Administrador o médico dueño |
| POST/PUT/PATCH | `/api/disponibilidades` | Administrador o médico dueño |
| GET | `/api/turnos/{id}` | Administrador, médico o paciente dueño |
| GET | `/api/turnos/paciente/{pacienteId}` | Administrador o paciente dueño |
| GET | `/api/turnos/medico/{medicoId}` | Administrador o médico dueño |
| GET | `/api/turnos/disponibles` | Cualquier autenticado |
| GET | `/api/medicos?especialidadId=` | Cualquier autenticado |
| POST | `/api/turnos` | Paciente o Administrador |
| PATCH | `/api/turnos/{id}/cancelar` | Administrador, médico o paciente dueño |
| PATCH | `/api/turnos/{id}/reprogramar` | Administrador, médico o paciente dueño |
| PATCH | `/api/turnos/{id}/estado` | Administrador o médico dueño |

Para el formulario de reserva, `GET /api/medicos?especialidadId=` devuelve solo médicos
activos con al menos una franja de disponibilidad activa para la especialidad indicada
(`id`, `nombreCompleto` y `matricula`); no expone datos sensibles ni requiere rol
Administrador.

El Médico cuenta con la vista `/medico/agenda` para consultar y gestionar sus propias
franjas horarias y los turnos asignados (confirmar, marcar atendido/ausente y cancelar);
el registro clínico de la atención continúa en `/medico/atenciones`. La Agenda usa la
especialidad principal del médico como valor por defecto al crear franjas y permite elegir
cualquier especialidad activa; las cuentas legacy sin especialidad asignada ven un aviso
pero conservan acceso. La migración `AsignarEspecialidadMedico` de #40 debe estar aplicada
en LocalDB para ejecutar la API con el modelo actual.

El panel de Administrador usa además `GET /api/medicos/gestion`, endpoint de **solo lectura**
restringido al rol Administrador que devuelve médicos activos e inactivos junto con sus
especialidades activas que tienen disponibilidad activa. También expone de forma aditiva
`especialidadAsignadaId`/`especialidadAsignadaNombre` (la especialidad principal cargada en
el alta/edición del Médico, migración `AsignarEspecialidadMedico`), sin cambiar el contrato
de `especialidades`. No modifica datos. Las vistas
`Especialidades` y `Agendas` usan los CRUD existentes; `Consultorios` es un catálogo demo de
solo lectura implementado en `frontend/src/data/consultoriosDemo.js`, sin persistencia,
tablas ni migraciones. La sesión del frontend usa `PerfilContext`/`PerfilProvider` como
única fuente de `GET /api/usuarios/me` e `inflight.js` para deduplicar GETs concurrentes en
vuelo; los abortos por navegación o desmontaje (`AbortError` en el cliente y
`OperationCanceledException`/`TaskCanceledException` en la API) se tratan como cancelaciones
normales de red, no como errores de la aplicación. El middleware registra los abortos del
cliente solo en `LogDebug` y no escribe respuesta; si en cambio una
`OperationCanceledException`/`TaskCanceledException` llega sin `RequestAborted` cancelado, se
trata como timeout real y se responde `504 Gateway Timeout` con `ProblemDetails` genérico
(log `Warning` con `TraceId`).

Transiciones de turno: `Reservado -> Confirmado -> Atendido`. La cancelación se hace por
`/cancelar` (no por `/estado`); reprogramar solo aplica a turnos `Reservado` o
`Confirmado`.

### 6.3 Endpoints de atenciones, historia clínica y recetas

| Método | Ruta | Roles |
| --- | --- | --- |
| POST | `/api/atenciones` | Administrador o médico dueño del turno |
| GET | `/api/atenciones/{id}` | Administrador, médico o paciente dueño |
| GET | `/api/atenciones/paciente/{pacienteId}` | Administrador o paciente dueño |
| GET | `/api/atenciones/medico/{medicoId}` | Administrador o médico dueño |
| PATCH | `/api/atenciones/{id}/cerrar` | Administrador o médico dueño |
| POST | `/api/atenciones/{id}/historia` | Administrador o médico dueño |
| GET | `/api/atenciones/{id}/historia` | Administrador, médico o paciente dueño de la atención |
| GET | `/api/historia-clinica/paciente/{pacienteId}` | Administrador o paciente dueño |
| GET | `/api/historia-clinica/medico/pacientes` | Médico |
| GET | `/api/historia-clinica/medico/pacientes/{pacienteId}` | Médico |
| POST | `/api/recetas` | Administrador o médico dueño |
| GET | `/api/recetas/{id}` | Administrador, médico o paciente dueño |
| GET | `/api/recetas/paciente/{pacienteId}` | Administrador o paciente dueño |
| GET | `/api/recetas/medico/{medicoId}` | Administrador o médico dueño |

La atención se crea desde un turno en estado `Atendido`; la historia es append-only y
no se puede agregar a una atención `Cerrada` o `Cancelada`. El médico puede consultar
las entradas de una atención puntual donde es dueño mediante
`GET /api/atenciones/{id}/historia`; el historial completo del paciente por
`/api/historia-clinica/paciente/{id}` sigue reservado a administrador y paciente dueño.
El médico también puede buscar pacientes vinculados (con al menos un turno o una
atención con su perfil) mediante `/api/historia-clinica/medico/pacientes` y consultar
su historia completa en modo lectura, incluidas atenciones de otros médicos, mediante
`/api/historia-clinica/medico/pacientes/{pacienteId}`.

## 7. Levantar el frontend

```powershell
cd frontend
npm ci
Copy-Item .env.example .env.local
# Editar .env.local si se quiere habilitar WhatsApp, por ejemplo:
# VITE_WHATSAPP_NUMBER=5491100000000
npm run dev
```

Abrir `http://localhost:5173`.

> `VITE_WHATSAPP_NUMBER` se resuelve en tiempo de build/arranque de Vite. Si se cambia en `.env.local` con el servidor ya iniciado, hay que reiniciar `npm run dev`; en un build de producción hay que volver a ejecutar `npm run build`.

### 7.1 Proxy de desarrollo

`vite.config.js` redirige `/api` a `http://localhost:5207`. Con `VITE_API_BASE_URL=/api` (valor por defecto del ejemplo), el frontend usa ese proxy y no depende de CORS.

En `Development` la API no redirige HTTP a HTTPS, así que este proxy no recibe `307`. Si se levanta la API en un entorno donde la redirección HTTPS esté activa, el proxy debe apuntar al esquema correcto (por ejemplo `https://localhost:7059` con `secure: false` para el certificado de desarrollo).

Para llamar directo a la API:

```text
VITE_API_BASE_URL=http://localhost:5207/api
```

En ese caso la API debe permitir el origen del frontend. En Development ya están permitidos `http://localhost:5173` y `http://127.0.0.1:5173`.

### 7.2 Preview de producción

```powershell
npm run build
npm run preview
```

`vite preview` sirve el build en `http://localhost:4173`. En Vite 8, `preview.proxy` hereda `server.proxy` si no se define una configuración propia; por eso, con `VITE_API_BASE_URL=/api`, las llamadas a `/api` siguen llegando a la API y no requieren CORS para `4173`.

Si se usa una URL absoluta (`VITE_API_BASE_URL=http://localhost:5207/api`), el navegador llama directo a la API y el origen `http://localhost:4173` debe estar permitido por CORS; la configuración actual no lo incluye. Esta prueba es solo local y no se modifica `appsettings.Development.json` en esta tarea.

### 7.3 Build de producción, `artifacts/` y Docker Compose

Para generar las carpetas de entrega sin Docker:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/release/build-release.ps1
```

Salida esperada: `artifacts/backend/` (publish Release de la API) y `artifacts/frontend/` (`dist` de Vite). El script ejecuta `npm ci`; si un servidor Vite local sigue en ejecución puede bloquear `node_modules` en Windows. En ese caso detenerlo, o usar `-SkipNpmCi` para reutilizar las dependencias ya instaladas. `artifacts/` y `frontend/dist/` están ignorados por git.

La demo con contenedores requiere Docker Desktop activo y los puertos `1433`, `5207` y `8080` libres. Detener antes la API local si está usando `5207`. Resumen:

```powershell
Copy-Item .env.example .env
# Editar .env: MSSQL_SA_PASSWORD, JWT_KEY (32+ bytes), VITE_WHATSAPP_NUMBER (opcional) y demás variables.
docker compose up -d db
# Esperar healthy y aplicar migraciones desde el host (ver docs/notas-despliegue.md, sección 8.2)
docker compose up -d --build api frontend
```

- Frontend: `http://localhost:8080`
- API: `http://localhost:5207` (Production, sin Swagger)
- Cleanup completo de la demo: `docker compose down -v`

Las migraciones no se aplican automáticamente al iniciar la API. El detalle de variables, migración desde el host, verificación y limitaciones conocidas (`UseForwardedHeaders`, `/health`) está en `docs/notas-despliegue.md`.

### 7.4 Widgets flotantes de Chatbot y WhatsApp

`HospitalWidgets` se monta en `AppLayout` para todas las rutas autenticadas (`/admin/*`, `/medico/*`, `/paciente/*`, `/perfil`, `/especialidades`); no aparece en `/login`, `/register` ni `404`. El botón de Chatbot siempre está disponible y abre un panel que intenta `POST /api/chatbot/consulta` autenticado y cae automáticamente a las FAQs locales ante error de red, timeout, 429/5xx o `VITE_CHATBOT_BACKEND_ENABLED=false`; un 401 se deja al flujo de sesión expirada (`SESSION_EXPIRED_EVENT`). El badge del panel indica `Servidor` o `FAQs locales`. El botón de WhatsApp solo se renderiza si `VITE_WHATSAPP_NUMBER` contiene entre 8 y 15 dígitos; si falta o es inválido, el chatbot igualmente ofrece los canales institucionales.

Las variables `VITE_WHATSAPP_NUMBER` y `VITE_CHATBOT_BACKEND_ENABLED` se leen con `import.meta.env` y quedan embebidas en el bundle de Vite: no se pueden cambiar en tiempo de ejecución. El chatbot está habilitado por defecto (`true` o ausente); solo `false` fuerza las FAQs locales. Para probar un build local:

```powershell
cd frontend
$env:VITE_WHATSAPP_NUMBER = "5491100000000"
$env:VITE_CHATBOT_BACKEND_ENABLED = "false"
npm run build
npm run preview
Remove-Item Env:VITE_WHATSAPP_NUMBER
Remove-Item Env:VITE_CHATBOT_BACKEND_ENABLED
```

Propagación en build y despliegue: `frontend/Dockerfile` y `docker-compose.yml` reciben `VITE_WHATSAPP_NUMBER` como build arg (`${VITE_WHATSAPP_NUMBER:-}`); `.github/workflows/ci.yml` lo toma de la variable pública de repositorio `vars.VITE_WHATSAPP_NUMBER` (puede quedar vacía); `scripts/release/build-release.ps1` acepta `-ViteWhatsAppNumber` o, si se omite, toma `$env:VITE_WHATSAPP_NUMBER`, y restaura el entorno en `finally`. Si el valor no está vacío y no tiene 8–15 dígitos tras quitar separadores, el script emite una advertencia no bloqueante; Vite compila igual y el botón no se renderiza. En Compose, definir el número en `.env` y reconstruir el frontend (`docker compose up -d --build frontend`) porque el valor es build-time. El número no es un secreto: queda en el bundle y en los metadatos de la imagen. El flag `VITE_CHATBOT_BACKEND_ENABLED` no se propaga en Dockerfile, Compose, CI ni `build-release.ps1` en esta tarea; si se necesita deshabilitar el backend en esos empaquetados, habrá que pasarlo como variable de build en una tarea aparte.

Checklist manual de los widgets:

- [ ] Rutas autenticadas (`/admin/*`, `/medico/*`, `/paciente/*`, `/perfil`, `/especialidades`) muestran ambos widgets; `/login`, `/register` y `404` no los muestran.
- [ ] Flotación suave en ambos botones, con pausa al pasar el mouse o al recibir foco, sin saltos ni desplazamiento del contenido.
- [ ] Abrir y cerrar el panel del Chatbot con animación suave, sin mover los botones inferiores ni el layout de la página.
- [ ] Al abrir, el foco entra al input del chat; `Escape` cierra el panel y devuelve el foco al botón; el botón “Cerrar” también devuelve el foco.
- [ ] Hover y focus visible en botón flotante, cerrar, sugerencias, acciones, input y enviar; navegación completa con `Tab`, `Shift+Tab`, `Enter` y `Espacio`.
- [ ] Con `prefers-reduced-motion: reduce` activado en DevTools no hay flotación, animación de panel ni transiciones de hover; todo el contenido sigue visible y usable.
- [ ] Tema claro y oscuro: contraste y anillo de foco correctos en botones, panel y tokens de WhatsApp.
- [ ] Responsive en 360 px, 768 px y escritorio: sin solapamiento con navbar, tablas, paginación ni contenido; el resguardo inferior de `.layout-content` en `<=820px` sigue funcionando.
- [ ] Capas: overlay móvil (`z-index: 30`), sidebar (`40`) y modal clínico (`60`) quedan por encima del contenedor de widgets (`25`); el menú móvil se abre/cierra sin interferencias.
- [ ] WhatsApp con `VITE_WHATSAPP_NUMBER` válido muestra el botón y abre `https://wa.me/...` en pestaña nueva con `rel="noopener noreferrer"`; sin variable o con valor inválido el botón no aparece y el chatbot mantiene su fallback.
- [ ] Chatbot con sesión válida consulta `POST /api/chatbot/consulta` y muestra `Servidor`; con `VITE_CHATBOT_BACKEND_ENABLED=false`, backend caído, timeout, red o 429/5xx cae a `FAQs locales` sin errores de consola.
- [ ] Un 401 del chatbot cierra la sesión mediante `SESSION_EXPIRED_EVENT` sin forzar fallback local; el reintento manual no duplica el mensaje del usuario y al desmontar no quedan respuestas obsoletas.
- [ ] Sin errores en consola ni solicitudes duplicadas por StrictMode.

## 8. Comandos de calidad

Backend:

```powershell
dotnet build backend/HospitalGestion.sln -v q
```

### 8.1 Pruebas unitarias (.NET)

El proyecto `backend/tests/HospitalGestion.Tests` contiene tests xUnit de reglas de `Domain` y servicios de `Application` (`001`, `002` y `003`) con fakes en memoria; no requieren LocalDB, API levantada ni secretos.

```powershell
dotnet test backend/HospitalGestion.sln -v q
```

Filtros útiles por área:

```powershell
dotnet test backend/HospitalGestion.sln --filter "FullyQualifiedName~HospitalGestion.Tests.Domain"
dotnet test backend/HospitalGestion.sln --filter "FullyQualifiedName~AuthServiceTests|FullyQualifiedName~UsuarioServiceTests"
dotnet test backend/HospitalGestion.sln --filter "FullyQualifiedName~DisponibilidadHorariaServiceTests|FullyQualifiedName~TurnoServiceTests"
dotnet test backend/HospitalGestion.sln --filter "FullyQualifiedName~AtencionMedicaServiceTests|FullyQualifiedName~HistoriaClinicaMedicoTests|FullyQualifiedName~RecetaMedicaServiceTests"
```

Resultado esperado: **198/198 PASS** (incluye los tests de `HistoriaClinicaMedicoTests` para búsqueda de vinculados, historia completa de solo lectura, permisos y `CancellationToken`). Los tests unitarios no tocan la base de datos; la integración real se sigue validando con el smoke HTTP de la sección 9.

Frontend:

```powershell
cd frontend
npm run lint
npm run build
node --test tests/chatbotService.test.js
cd ..
git diff --check
```

## 9. Smoke tests de API

El script `scripts/smoke/api-smoke.ps1` es el smoke consolidado de cierre: prueba OpenAPI/Swagger, CORS, autenticación, usuarios, especialidades, disponibilidades, turnos (incluida concurrencia y reprogramación/cancelación), atenciones, historia clínica, recetas, cierre de atención y usuario inactivo. Crea datos con el prefijo configurable con `-Prefix` (para #24 usar `-Prefix qa24.`) y los limpia al finalizar con `cleanup-localdb.ps1`.

Requisitos:

- API escuchando en `http://localhost:5207`.
- LocalDB migrada y `sqlcmd` en `PATH`.
- Opcional: `HG_ADMIN_PASSWORD` con la contraseña del admin seed. Si no se define, el
  script crea un administrador temporal `qa24.admin.*` (con `-Prefix qa24.`) directamente
  en LocalDB y lo elimina en la limpieza final (no modifica el seed).

```powershell
$env:HG_ADMIN_PASSWORD = "<contraseña-recibida>"
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/smoke/api-smoke.ps1 -Prefix qa24.
$LASTEXITCODE
```

También funciona sin `HG_ADMIN_PASSWORD` usando el admin temporal QA. Resultado esperado: `231/231 PASS` y código de salida `0`; ejecutarlo dos veces seguidas confirma idempotencia. El detalle de cobertura está en `scripts/smoke/README.md`.

## 10. Limpieza de datos de prueba

El script `scripts/qa/cleanup-localdb.ps1` elimina datos cuyos emails empiezan con los prefijos de QA. Por defecto solo toca `qa24.`; con `-IncludePrevious` también limpia `front09.` a `front21.`, `qa22.` y `qa23.`.

### 10.1 Simular la limpieza

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1 -WhatIf
```

### 10.2 Limpiar el módulo actual

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1
```

### 10.3 Limpiar módulos anteriores

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1 -IncludePrevious
```

El script:

- Valida que cada prefijo cumpla `^(front|qa)\d{2}\.$`.
- Elimina primero ítems de receta, recetas, entradas de historia y atenciones de los usuarios de QA; luego turnos y disponibilidades, después los usuarios y finalmente las especialidades de QA sin referencias. Los perfiles se eliminan por cascada.
- No toca el admin seed ni las 4 especialidades seed.
- Verifica que no queden usuarios, turnos, atenciones, historia, recetas ni registros huérfanos.
- Comprueba que el admin seed y las especialidades seed sigan existiendo.
- Devuelve código `1` si algo falla.

Durante la limpieza de QA se preservan las cuentas de pacientes legacy `5051–5054` junto con el admin seed; no forman parte de los prefijos `front\d{2}.`/`qa\d{2}.` y no deben borrarse en la demostración.

## 11. Problemas comunes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| “Falta la cadena de conexión” | Se ejecutó la API sin su `appsettings.Development.json` | Usar `dotnet run --project ...` desde la raíz |
| “Jwt:Key no está configurada” o error de longitud | User Secrets ausente | Configurar `Jwt:Key` con 32+ bytes |
| `dotnet ef` pide versión 10 | Se usó la herramienta global | Ejecutar `dotnet tool restore` en la raíz |
| LocalDB no encontrado | Instancia detenida o no instalada | `sqllocaldb start MSSQLLocalDB` |
| Error de CORS en el navegador | Origen no permitido o API caída | Usar el proxy de Vite o revisar CORS |
| 307 o 401 intermitente en `/api/usuarios/me` | La API redirige HTTP a HTTPS y el proxy de Vite usa HTTP; el navegador pierde `Authorization` | Levantar la API con `--launch-profile http` en Development; no usar el perfil `https` con el proxy HTTP |
| “La API redirigió la solicitud” en el frontend | El backend respondió un 3xx y `api.js` lo detectó | Verificar que API y proxy usen el mismo esquema HTTP/HTTPS |
| `npm run dev` falla por versión de Node | Node anterior a 20.19/22.12 | Actualizar Node |
| 401 al probar Swagger | Token vencido o con prefijo `Bearer` | Volver a loguearse y pegar solo el token |
| 403 con un usuario válido | Rol sin permiso para el endpoint | Probar con el rol correcto |
| Login de usuario inactivo devuelve `403` | `AuthService` lanza `ForbiddenException` para usuarios inactivos | Comportamiento actual del contrato; no es `401` |
| Deep link devuelve 404 en el build | Falta fallback SPA | Ver `docs/notas-despliegue.md` |
| La API frena en Visual Studio con `TaskCanceledException` al navegar/recargar | El depurador frena en excepciones de primera chance que el middleware ya maneja como aborto del cliente | En `Debug > Windows > Exception Settings` desmarcar `System.Threading.Tasks.TaskCanceledException` y `System.OperationCanceledException` (o desactivar “Break when thrown”) manteniendo “Just My Code”; no es una excepción no controlada |
| `504` en un endpoint | Timeout real o dependencia lenta sin cancelación del cliente | Revisar SQL Server/LocalDB y los logs `Warning` con `TraceId`; un aborto del cliente no devuelve `504` |

## 12. Cierre

Antes de cerrar una sesión:

1. Detener API y Vite con `Ctrl+C`.
2. Ejecutar la limpieza de datos de prueba.
3. Actualizar `docs/progreso.md` con lo probado y el próximo paso.
4. No dejar procesos `dotnet`, `node` ni datos `qa24.` activos.
