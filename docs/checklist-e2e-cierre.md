# Checklist E2E de cierre — Módulos 001, 002 y 003

Usar esta lista para validar el cierre integrado de `001-panel-usuarios`,
`002-turnos-y-agenda` y `003-historia-clinica-y-recetas`. Marcar cada ítem con
evidencia (fecha, navegador, rol, ruta, código HTTP o captura) y ejecutar la limpieza
al final.

> **Estado #24:** las correcciones de UI/lint/estados de Turnos, modales y foco ya
> fueron implementadas y verificadas técnicamente (`npm run lint` 0 errores,
> `npm run build` OK, `dotnet build` 0/0, smoke API `196/196 PASS`). Los checks de
> navegador de este documento siguen **pendientes**; por eso `#18` y `#24` continúan
> `[ ]` en `docs/backlog-usuarios.md` hasta completar la pasada manual.

El checklist histórico de solo `001` se conserva en
`docs/checklist-e2e-001-panel-usuarios.md`.

## Datos y alcance

- **Prefijo de datos QA:** `qa24.` (el script de limpieza acepta `frontNN.`/`qaNN.` y
  por defecto limpia `qa24.`).
- **No usar** el admin seed como dato de borrado.
- **No tocar** usuarios reales ni las 4 especialidades seed.
- **API:** `http://localhost:5207`
- **Frontend:** `http://localhost:5173`
- **Navegador sugerido:** Edge o Chrome actualizado, ventana normal y una prueba responsive.

## Precondiciones

- [ ] `dotnet tool restore` ejecutado y `dotnet ef --version` devuelve `9.0.8`.
- [ ] Migraciones aplicadas: `dotnet ef database update` con startup `HospitalGestion.Infrastructure`.
- [ ] `Jwt:Key` configurada en User Secrets con 32+ bytes.
- [ ] API levantada con perfil `http` y Swagger responde.
- [ ] Frontend levantado con `npm run dev` en `http://localhost:5173`.
- [ ] Base sin datos `qa24.` de una corrida anterior, o limpieza previa ejecutada.
- [ ] `dotnet build backend/HospitalGestion.sln -v q` sin errores.
- [ ] `npm run build` sin errores en `frontend/`.
- [ ] `npm run lint` sin errores (los 2 `react-hooks/set-state-in-effect` de #18 fueron
      corregidos en #24; no debe haber errores nuevos).

## Smoke test automático de API

- [ ] API levantada en `http://localhost:5207` y LocalDB migrada.
- [ ] `scripts/smoke/api-smoke.ps1 -Prefix qa24.` ejecutado con `HG_ADMIN_PASSWORD` o con
      el fallback de admin temporal QA.
- [ ] Resultado `196/196 PASS`, código de salida `0`.
- [ ] Segunda ejecución consecutiva también `196/196 PASS` (idempotencia).
- [ ] La limpieza final informa `0` datos `qa24.` restantes, admin seed y 4 especialidades
      seed intactos, sin huérfanos.
- [ ] `cleanup-localdb.ps1 -WhatIf` devuelve conteos esperados y exit `0`.

## Autenticación, sesión y registro (regresión 001)

- [ ] `/login` valida email/contraseña vacíos y formato inválido.
- [ ] Credenciales inválidas muestran error general sin cerrar la pantalla.
- [ ] Login de admin redirige a `/admin`; login de médico a `/medico`; login de paciente
      a `/paciente`.
- [ ] Recargar mantiene la sesión; logout limpia el token y vuelve a `/login`.
- [ ] Rutas protegidas sin sesión redirigen a `/login`.
- [ ] Un paciente en `/admin` o `/medico` es redirigido a su inicio; un médico en `/admin`
      o `/paciente` es redirigido a su inicio.
- [ ] `/register` valida campos obligatorios, DNI numérico, contraseña ≥ 8, confirmación
      y fecha no futura.
- [ ] Registro válido con `qa24.paciente.<timestamp>@example.com` inicia sesión y cae en
      `/paciente`.
- [ ] Repetir email o DNI muestra error de duplicado sin crear otra cuenta.
- [ ] Un usuario desactivado no puede iniciar sesión (la API responde `403`).
- [ ] Ruta inexistente muestra la pantalla 404.

## Administrador — usuarios y perfil

- [ ] `/admin/usuarios` lista usuarios, aplica filtros de rol/estado/búsqueda y paginación.
- [ ] “Limpiar filtros” restaura la lista; sin coincidencias muestra “Sin resultados”.
- [ ] El admin actual no puede desactivarse a sí mismo desde la tabla.
- [ ] Alta de Administrador y Médico `qa24.*`; el paciente no puede crearse desde el panel.
- [ ] Alta con email/DNI duplicado o contraseña corta muestra error y no crea usuario.
- [ ] Edición de un usuario `qa24.*` persiste los cambios.
- [ ] Desactivar/reactivar un usuario `qa24.*` actualiza el estado.
- [ ] `/perfil` muestra y guarda los datos del admin; los cambios se reflejan en la sesión.
- [ ] Un paciente o médico autenticado no ve `/admin/*`.

## Administrador / API — catálogo y agenda (002)

Estos flujos se validan por API/Swagger porque la UI de administración de
especialidades, disponibilidades y agenda está marcada como futura en el sidebar.

- [ ] `GET /api/especialidades` devuelve las 4 especialidades seed.
- [ ] Alta/edición/activar-desactivar de una especialidad `qa24.` y rechazo de duplicada
      (`409`) y duración inválida (`400`).
- [ ] Alta de disponibilidad `qa24.` para el médico QA; superposición rechazada (`409`);
      médico ajeno rechazado (`403`).
- [ ] La disponibilidad no se puede crear con un paciente (`403`).
- [ ] `GET /api/turnos/disponibles` devuelve franjas coherentes con día/horario y zona
      `America/Buenos_Aires`.

## Paciente — turnos (002)

- [ ] `/paciente` muestra el portal, datos del paciente y accesos a Turnos, Historial y
      Recetas.
- [ ] `/paciente/turnos` carga el listado en estados loading/vacío/error/lista.
- [ ] Un turno `qa24.` creado por API/Swagger aparece en el listado del paciente dueño.
- [ ] Los badges de estado muestran el estilo/color correcto para `Reservado`,
      `Confirmado`, `Atendido`, `Cancelado` y `Ausente` (no un badge gris de fallback).
- [ ] Reprogramar un turno `Reservado`/`Confirmado` a otra franja válida actualiza la fecha.
- [ ] Cancelar un turno `Reservado`/`Confirmado` cambia el estado a `Cancelado` y pide
      motivo/confirmación.
- [ ] Un turno `Atendido`, `Cancelado` o `Ausente` no permite reprogramar ni cancelar.
- [ ] Un paciente no puede ver ni operar turnos de otro paciente (`403` en API).
- [ ] `/paciente/turnos/nuevo` muestra el placeholder controlado y vuelve al listado.
- [ ] Reserva de turno: probar por Swagger/API (`POST /api/turnos`) o cuando se habilite
      la UI de reserva; verificar `201` y `409` en slot ocupado.
- [ ] El paciente no puede cambiar estado clínico ni registrar atención (`403`).

## Médico — atención, historia y recetas (003)

- [ ] Login de médico `qa24.*` redirige a `/medico` y muestra su ficha.
- [ ] `/medico/atenciones` lista turnos y atenciones en estados loading/vacío/error/lista.
- [ ] El médico solo opera turnos/atenciones propios; un médico ajeno recibe `403` en API.
- [ ] Transiciones `Reservado -> Confirmado -> Atendido` disponibles según el estado.
- [ ] “Registrar atención” aparece solo para turnos `Atendido` y crea la atención
      (`201`); repetirla devuelve `409`.
- [ ] El detalle `/medico/atenciones/:id` muestra diagnóstico, tratamiento, turno,
      historia de la sesión y recetas.
- [ ] Agregar una entrada de historia clínica (`201`) la muestra en el detalle.
- [ ] Emitir una receta con al menos un ítem (`201`) y verla en el detalle.
- [ ] Receta sin ítems o con medicamento vacío devuelve `400`; atención inexistente `404`.
- [ ] Cerrar la atención cambia el estado a `Cerrada`; re-cerrarla o agregar historia
      después devuelve `400`.
- [ ] El médico no puede consultar el historial previo por `/api/historia-clinica/paciente/{id}`
      (limitación conocida, ver Tarea #23).

## Paciente — historial y recetas (003)

- [ ] `/paciente/historial` muestra atenciones y entradas de historia del paciente dueño.
- [ ] `/paciente/recetas` lista las recetas del paciente y el detalle de medicamentos.
- [ ] Las pantallas muestran estados loading/vacío/error sin quedar en blanco.
- [ ] Un paciente no ve datos de otro paciente (`403` en API); un médico no usa estos
      listados de paciente (`403` en API).
- [ ] El paciente no puede crear atención, historia ni recetas (`403`).

## #24 — Validación manual UI de Turnos, modales y foco

Preparar con el prefijo `qa24.`: un paciente con turnos en `Reservado`/`Confirmado`
(para acciones) y al menos un turno en estado terminal (`Atendido`/`Cancelado`) creado
por API/Swagger; un médico con disponibilidad y un turno `Atendido` para probar
atención/receta. Marcar cada check solo después de verlo en el navegador.

### Paciente — `/paciente/turnos`

- [ ] Al entrar se ve un estado de carga breve y luego la lista (o el vacío controlado
      si el paciente no tiene turnos).
- [ ] El estado vacío no muestra a la vez un alert de error; el error de carga sí muestra
      `Alert` de error y un botón/acción de reintento.
- [ ] Con la API detenida, el error es controlado (sin pantalla en blanco ni stack trace);
      al levantar la API, reintentar recarga la lista.
- [ ] Los turnos `Reservado`/`Confirmado` muestran los botones de Reprogramar y Cancelar;
      los estados terminales no.
- [ ] El badge de cada estado usa el estilo de `clinica-badge--turno-*` y no cae en un
      estilo neutro inesperado.
- [ ] Un error de acción (`400`, `403`, `404` o `409`) se muestra dentro del modal/página
      con `Alert variant="error"`; un éxito muestra `Alert variant="success"`.
- [ ] El mensaje de éxito se limpia al iniciar otra acción o cerrar/abrir un modal.
- [ ] Los modales solo se montan cuando corresponden y cerrar uno no deja estado viejo
      en el siguiente.

### Modal de reprogramar

- [ ] Al abrir, el foco entra en el modal (no queda en el fondo) y el botón que lo abrió
      recupera el foco al cerrar.
- [ ] `Tab` y `Shift+Tab` recorren solo controles del modal y no escapan al fondo.
- [ ] El campo de fecha/hora impide fechas pasadas (`min` local) y muestra validación
      clara si se intenta enviar una fecha pasada.
- [ ] Enviar una fecha válida actualiza la fecha del turno en la lista sin recargar la
      página completa.
- [ ] `Escape` y clic en el backdrop cierran el modal cuando no hay envío en curso; si
      corresponde un error de `409`, el modal permanece abierto y muestra el mensaje.
- [ ] Al cerrar y reabrir, el formulario arranca limpio (sin error/mensaje anterior).

### Modal de cancelar

- [ ] Pide motivo/confirmación antes de cancelar; el foco inicial y el trap de teclado
      funcionan igual que en reprogramar.
- [ ] Confirmar con motivo válido cambia el estado a `Cancelado` en la lista.
- [ ] Un error de API (por ejemplo API detenida o `409`) mantiene el modal abierto, muestra
      `Alert variant="error"` y no pierde el motivo escrito.
- [ ] Cerrar y reabrir limpia motivo, error y estado de envío.
- [ ] `Escape`/backdrop/“Cancelar” cierran sin modificar el turno.

### Médico — `/medico/atenciones` y `/medico/atenciones/:id`

- [ ] La agenda y el detalle muestran loading/vacío/error/lista sin quedar en blanco.
- [ ] Las transiciones de estado disponibles respetan el estado actual y actualizan la
      vista; un estado terminal no ofrece acciones inválidas.
- [ ] Los modales de #21 (`CrearAtencionModal`, `CerrarAtencionModal`,
      `RecetaFormModal`, `RecetaDetalleModal`) abren con foco inicial, atrapan `Tab`/
      `Shift+Tab`, cierran con `Escape`/backdrop y devuelven el foco al botón de origen.
- [ ] Un error de validación/API en esos modales (`400`, `403`, `404`, `409`) se muestra
      controlado y no rompe el modal; al reabrirlos no queda estado viejo.
- [ ] El detalle muestra correctamente historia y recetas agregadas, y el médico ajeno
      no puede operar (`403`).

### Teclado, foco y responsive

- [ ] En todos los modales de Turnos y #21: foco inicial visible, `Tab`/`Shift+Tab`
      contenidos, `Escape`/backdrop cierran según corresponda y el foco vuelve al botón
      que abrió.
- [ ] Probar a `360px` y `768px`: tablas/listados no rompen el layout (scroll horizontal
      controlado si aplica), botones y filtros se acomodan y los modales son usables sin
      cortar acciones.
- [ ] Probar en escritorio: sin overflow horizontal ni controles tapados por el modal.
- [ ] Revisar consola: sin errores de React/hooks, sin warnings de props (`onClose`,
      `type`/`variant`) y sin claves duplicadas.

### Errores HTTP y sesión

- [ ] API detenida: las pantallas de Turnos/Atenciones/Historial/Recetas muestran error
      controlado y permiten reintentar o volver.
- [ ] `401`/token vencido o inválido redirige a `/login` con aviso de sesión expirada.
- [ ] `403`, `404`, `409` y `400` muestran mensajes controlados compatibles con
      `ProblemDetails`, sin exponer stack traces, tokens ni contraseñas.
- [ ] Si el entorno emite una redirección `307` (por ejemplo HTTP→HTTPS), la navegación
      no rompe ni pierde la sesión; si no aplica, registrar evidencia con `curl -i` o
      Swagger y marcarlo como no aplicable.

## Errores, seguridad y responsive

- [ ] Con API detenida, la UI muestra error controlado.
- [ ] Token vencido/inválido redirige a `/login` con aviso de sesión expirada.
- [ ] `403`, `404`, `409` y `400` se muestran como mensajes controlados y `ProblemDetails`.
- [ ] No se muestran stack traces, tokens ni contraseñas en la UI ni en la consola.
- [ ] Swagger/OpenAPI solo están disponibles en Development.
- [ ] CORS rechaza orígenes no configurados.
- [ ] Sidebar/drawer responsive y navegación por teclado/foco revisados en mobile.
- [ ] Deep links con `npm run preview` (4173) funcionan con fallback SPA.

## Limpieza y cierre

- [ ] `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1 -WhatIf`
      informa los datos `qa24.` a eliminar (o `0` si ya se limpió).
- [ ] `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1`
      termina con exit `0`.
- [ ] `cleanup-localdb.ps1 -IncludePrevious` termina con exit `0` (limpia además
      `front09.`..`front21.` y `qa22.`/`qa23.`).
- [ ] Confirmar con `sqlcmd` que no quedan datos `qa24.`/`front*.`/`qa22.*`/`qa23.*`,
      ni filas huérfanas.
- [ ] Confirmar que `admin@hospital.local` y las 4 especialidades seed siguen existiendo.
- [ ] Detener API y frontend; no dejar procesos ni archivos temporales.
- [ ] Actualizar `docs/progreso.md` y `docs/backlog-usuarios.md` (marcar #18/#24 solo si
      esta pasada manual quedó completa).

## Evidencia sugerida

Registrar por cada sección:

```text
Fecha:
Navegador:
Rol:
Ruta / endpoint:
Resultado esperado:
Resultado obtenido (código HTTP / texto visible):
Evidencia (captura / consola / salida del smoke):
```

## Comandos de cierre

```powershell
$env:HG_ADMIN_PASSWORD = "<contraseña-recibida>"
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/smoke/api-smoke.ps1 -Prefix qa24.
$LASTEXITCODE

powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1 -WhatIf
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1 -IncludePrevious
```
