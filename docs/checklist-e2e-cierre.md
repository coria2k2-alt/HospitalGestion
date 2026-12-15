# Checklist E2E de cierre — Módulos 001, 002 y 003

Usar esta lista para validar el cierre integrado de `001-panel-usuarios`,
`002-turnos-y-agenda` y `003-historia-clinica-y-recetas`. Marcar cada ítem con
evidencia (fecha, navegador, rol, ruta, código HTTP o captura) y ejecutar la limpieza
al final.

El checklist histórico de solo `001` se conserva en
`docs/checklist-e2e-001-panel-usuarios.md`.

## Datos y alcance

- **Prefijo de datos QA:** `qa22.` (el script de limpieza acepta `frontNN.`/`qaNN.`).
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
- [ ] Base sin datos `qa22.` de una corrida anterior, o limpieza previa ejecutada.
- [ ] `dotnet build backend/HospitalGestion.sln -v q` sin errores.
- [ ] `npm run build` sin errores en `frontend/`.
- [ ] `npm run lint` revisado: se aceptan como deuda preexistente de #18 los 2 errores
      `react-hooks/set-state-in-effect` en `CambiarEstadoTurnoModal.jsx` y
      `PacienteTurnos.jsx`, sin errores nuevos.

## Smoke test automático de API

- [ ] API levantada en `http://localhost:5207` y LocalDB migrada.
- [ ] `scripts/smoke/api-smoke.ps1` ejecutado con `HG_ADMIN_PASSWORD` o con el fallback de
      admin temporal QA.
- [ ] Resultado `187/187 PASS`, código de salida `0`.
- [ ] Segunda ejecución consecutiva también `187/187 PASS` (idempotencia).
- [ ] La limpieza final informa `0` datos `qa22.` restantes, admin seed y 4 especialidades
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
- [ ] Registro válido con `qa22.paciente.<timestamp>@example.com` inicia sesión y cae en
      `/paciente`.
- [ ] Repetir email o DNI muestra error de duplicado sin crear otra cuenta.
- [ ] Un usuario desactivado no puede iniciar sesión (la API responde `403`).
- [ ] Ruta inexistente muestra la pantalla 404.

## Administrador — usuarios y perfil

- [ ] `/admin/usuarios` lista usuarios, aplica filtros de rol/estado/búsqueda y paginación.
- [ ] “Limpiar filtros” restaura la lista; sin coincidencias muestra “Sin resultados”.
- [ ] El admin actual no puede desactivarse a sí mismo desde la tabla.
- [ ] Alta de Administrador y Médico `qa22.*`; el paciente no puede crearse desde el panel.
- [ ] Alta con email/DNI duplicado o contraseña corta muestra error y no crea usuario.
- [ ] Edición de un usuario `qa22.*` persiste los cambios.
- [ ] Desactivar/reactivar un usuario `qa22.*` actualiza el estado.
- [ ] `/perfil` muestra y guarda los datos del admin; los cambios se reflejan en la sesión.
- [ ] Un paciente o médico autenticado no ve `/admin/*`.

## Administrador / API — catálogo y agenda (002)

Estos flujos se validan por API/Swagger porque la UI de administración de
especialidades, disponibilidades y agenda está marcada como futura en el sidebar.

- [ ] `GET /api/especialidades` devuelve las 4 especialidades seed.
- [ ] Alta/edición/activar-desactivar de una especialidad `qa22.` y rechazo de duplicada
      (`409`) y duración inválida (`400`).
- [ ] Alta de disponibilidad `qa22.` para el médico QA; superposición rechazada (`409`);
      médico ajeno rechazado (`403`).
- [ ] La disponibilidad no se puede crear con un paciente (`403`).
- [ ] `GET /api/turnos/disponibles` devuelve franjas coherentes con día/horario y zona
      `America/Buenos_Aires`.

## Paciente — turnos (002)

- [ ] `/paciente` muestra el portal, datos del paciente y accesos a Turnos, Historial y
      Recetas.
- [ ] `/paciente/turnos` carga el listado en estados loading/vacío/error/lista.
- [ ] Un turno `qa22.` creado por API/Swagger aparece en el listado del paciente dueño.
- [ ] Reprogramar un turno `Reservado`/`Confirmado` a otra franja válida actualiza la fecha.
- [ ] Cancelar un turno `Reservado`/`Confirmado` cambia el estado a `Cancelado` y pide
      motivo/confirmación.
- [ ] Un turno `Atendido` o `Cancelado` no permite reprogramar ni cancelar.
- [ ] Un paciente no puede ver ni operar turnos de otro paciente (`403` en API).
- [ ] `/paciente/turnos/nuevo` muestra el placeholder controlado y vuelve al listado.
- [ ] Reserva de turno: probar por Swagger/API (`POST /api/turnos`) o cuando se habilite
      la UI de reserva; verificar `201` y `409` en slot ocupado.
- [ ] El paciente no puede cambiar estado clínico ni registrar atención (`403`).

## Médico — atención, historia y recetas (003)

- [ ] Login de médico `qa22.*` redirige a `/medico` y muestra su ficha.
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
      informa los datos `qa22.` a eliminar (o `0` si ya se limpió).
- [ ] `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1`
      termina con exit `0`.
- [ ] `cleanup-localdb.ps1 -IncludePrevious` termina con exit `0` (limpia además
      `front09.`..`front21.`).
- [ ] Confirmar con `sqlcmd` que no quedan datos `qa22.`/`front*.`, ni filas huérfanas.
- [ ] Confirmar que `admin@hospital.local` y las 4 especialidades seed siguen existiendo.
- [ ] Detener API y frontend; no dejar procesos ni archivos temporales.
- [ ] Actualizar `docs/progreso.md` y `docs/backlog-usuarios.md`.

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
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/smoke/api-smoke.ps1
$LASTEXITCODE

powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1 -WhatIf
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1 -IncludePrevious
```
