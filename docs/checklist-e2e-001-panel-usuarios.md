# Checklist E2E — Módulo 001 Panel de Usuarios

> **Histórico:** corresponde al cierre del módulo `001` (Tarea #15). Para el cierre
> integrado de `001` + `002` + `003` usar `docs/checklist-e2e-cierre.md`.

Usar esta lista para validar el módulo completo antes de cerrar una tarea o preparar una entrega. Marcar cada ítem con evidencia (fecha, navegador, captura o código HTTP) y ejecutar la limpieza al final.

## Datos y alcance

- **Prefijo de datos QA:** `front15.`
- **No usar** el admin seed como dato de borrado.
- **No tocar** usuarios reales.
- **API:** `http://localhost:5207`
- **Frontend:** `http://localhost:5173`
- **Navegador sugerido:** Edge o Chrome actualizado, ventana normal y una prueba responsive.

## Precondiciones

- [ ] `dotnet tool restore` ejecutado y `dotnet ef --version` devuelve `9.0.8`.
- [ ] Migraciones aplicadas: `dotnet ef database update`.
- [ ] `Jwt:Key` configurada en User Secrets con 32+ bytes.
- [ ] API levantada con perfil `http` y Swagger responde.
- [ ] Frontend levantado con `npm run dev` en `http://localhost:5173`.
- [ ] `HG_ADMIN_PASSWORD` disponible para el admin seed.
- [ ] Base sin usuarios `front15.` de una corrida anterior, o limpieza previa ejecutada.
- [ ] `dotnet build backend/HospitalGestion.sln -v q` sin errores.
- [ ] `npm run lint` y `npm run build` sin errores.

## Autenticación y sesión

- [ ] `GET /login` muestra el formulario de ingreso.
- [ ] Email vacío muestra “El email es obligatorio.”.
- [ ] Email con formato inválido muestra “Ingresá un email válido.”.
- [ ] Contraseña vacía muestra “La contraseña es obligatoria.”.
- [ ] Credenciales inválidas muestran un error general sin cerrar la pantalla.
- [ ] Login del admin seed redirige a `/admin` y muestra “Panel de administración”.
- [ ] Recargar la página mantiene la sesión.
- [ ] Logout limpia la sesión y vuelve a `/login`.
- [ ] Acceder a `/admin` sin sesión redirige a `/login`.
- [ ] Un paciente autenticado que abre `/admin` es redirigido a su inicio, no ve el panel admin.
- [ ] Un médico autenticado que abre `/admin` es redirigido a su inicio, no ve el panel admin.
- [ ] Una ruta inexistente muestra la pantalla 404.

## Registro público de paciente

- [ ] `GET /register` muestra el formulario de registro.
- [ ] Enviar vacío muestra errores en nombre, apellido, email, DNI, contraseña, confirmación y fecha.
- [ ] DNI con letras muestra “El DNI debe contener solo números.”.
- [ ] Contraseña de menos de 8 caracteres muestra el mínimo requerido.
- [ ] Confirmación distinta muestra “Las contraseñas no coinciden.”.
- [ ] Fecha futura muestra “La fecha de nacimiento no puede ser futura.”.
- [ ] Registro válido con email `front15.paciente.<timestamp>@example.com` crea la cuenta y deja sesión iniciada.
- [ ] El nuevo paciente cae en `/paciente` y ve “Portal del paciente”.
- [ ] Repetir el mismo email muestra error de duplicado sin crear otra cuenta.
- [ ] Repetir el mismo DNI muestra error de duplicado sin crear otra cuenta.
- [ ] Los campos opcionales vacíos no bloquean el registro.
- [ ] Un paciente autenticado que abre `/login` o `/register` es redirigido a su inicio.

## Administrador — panel y navegación

- [ ] `/admin` muestra saludo con el email del admin y tarjetas de módulos.
- [ ] La tarjeta “Usuarios” navega a `/admin/usuarios`.
- [ ] El menú lateral muestra las opciones permitidas para Administrador.
- [ ] “Mi perfil” navega a `/perfil`.
- [ ] El botón de menú responsive abre y cierra el sidebar y el overlay.
- [ ] El enlace “Saltar al contenido” lleva al contenido principal.

## Administrador — listado de usuarios

- [ ] `/admin/usuarios` muestra la tabla con columnas de usuario, rol, estado y acciones.
- [ ] El listado carga sin errores y muestra el total de usuarios.
- [ ] El buscador filtra por nombre, apellido o email.
- [ ] El filtro por rol `Administrador` devuelve solo administradores.
- [ ] El filtro por rol `Medico` devuelve solo médicos.
- [ ] El filtro por rol `Paciente` devuelve solo pacientes.
- [ ] El filtro por estado `Activo` devuelve solo activos.
- [ ] El filtro por estado `Inactivo` devuelve solo inactivos.
- [ ] Combinar rol, estado y búsqueda aplica los tres criterios.
- [ ] “Limpiar filtros” restaura la lista completa.
- [ ] Sin coincidencias aparece “Sin resultados”.
- [ ] La paginación muestra “Página 1 de N” y permite avanzar/retroceder.
- [ ] “Anterior” está deshabilitado en la primera página.
- [ ] “Siguiente” está deshabilitado en la última página.
- [ ] El admin actual no puede desactivarse a sí mismo desde la tabla.
- [ ] Desactivar un usuario `front15.` muestra confirmación de éxito y el estado cambia a `Inactivo`.
- [ ] Reactivar el mismo usuario muestra confirmación de éxito y el estado cambia a `Activo`.
- [ ] Un usuario desactivado no puede iniciar sesión.

## Administrador — alta de usuarios

- [ ] “Nuevo usuario” navega a `/admin/usuarios/nuevo`.
- [ ] El formulario permite elegir rol Administrador o Médico; no permite crear Pacientes.
- [ ] Enviar vacío muestra errores de nombre, apellido, email, DNI, contraseña y rol.
- [ ] Email inválido muestra error de formato.
- [ ] DNI con letras muestra error.
- [ ] Contraseña de menos de 8 caracteres muestra el mínimo.
- [ ] Crear un Administrador `front15.admin.<timestamp>@example.com` redirige al listado con “Usuario creado correctamente.”.
- [ ] El nuevo Administrador aparece en el listado con rol `Administrador` y estado `Activo`.
- [ ] Crear un Médico `front15.medico.<timestamp>@example.com` redirige al listado con éxito.
- [ ] El nuevo Médico aparece en el listado con rol `Medico` y estado `Activo`.
- [ ] El nuevo Médico puede iniciar sesión y cae en `/medico`.
- [ ] Crear con email duplicado muestra error y no genera otro usuario.
- [ ] Crear con DNI duplicado muestra error y no genera otro usuario.
- [ ] “Cancelar” vuelve al listado sin crear datos.

## Administrador — edición de usuarios

- [ ] La acción “Editar” abre `/admin/usuarios/:id/editar` con los datos precargados.
- [ ] Nombre, apellido, email, DNI y teléfono son editables según el formulario.
- [ ] Guardar cambios válidos redirige al listado con “Usuario actualizado correctamente.”.
- [ ] Los cambios se reflejan en la tabla.
- [ ] Editar el propio admin actualiza el email/nombre visible en la sesión.
- [ ] Email inválido o DNI inválido bloquean el guardado con errores de campo.
- [ ] Editar un id inexistente muestra un error controlado, no una pantalla rota.
- [ ] “Volver al listado” y “Cancelar” no guardan cambios.

## Médico

- [ ] Login con el médico `front15.medico.<timestamp>@example.com` redirige a `/medico`.
- [ ] `/medico` muestra “Panel médico” y el nombre del profesional.
- [ ] La ficha profesional muestra matrícula, teléfono de contacto y email.
- [ ] Si la ficha no carga, aparece el error con botón “Reintentar”.
- [ ] “Editar mi perfil” navega a `/perfil`.
- [ ] El médico no ve el módulo de Usuarios ni rutas `/admin/*`.
- [ ] El médico no puede abrir `/paciente`; es redirigido a su inicio.

## Paciente

- [ ] Login con el paciente `front15.paciente.<timestamp>@example.com` redirige a `/paciente`.
- [ ] `/paciente` muestra “Portal del paciente” y el nombre del paciente.
- [ ] “Mis datos” muestra DNI, fecha de nacimiento, obra social y teléfono.
- [ ] Los campos opcionales sin cargar muestran “Sin registrar”.
- [ ] “Editar mi perfil” navega a `/perfil`.
- [ ] El paciente no ve el módulo de Usuarios ni rutas `/admin/*`.
- [ ] El paciente no puede abrir `/medico`; es redirigido a su inicio.

## Perfil propio

- [ ] `/perfil` carga los datos del usuario autenticado.
- [ ] Guardar cambios válidos muestra “Perfil actualizado correctamente.”.
- [ ] El nombre actualizado se refleja en el encabezado y en la sesión.
- [ ] El email actualizado se refleja en el encabezado.
- [ ] Un email inválido o ya usado muestra error de campo.
- [ ] Un DNI inválido o ya usado muestra error de campo.
- [ ] Recargar la página conserva los cambios.
- [ ] Cada rol ve solo los campos que le corresponden.

## Errores, sesión y seguridad

- [ ] Con API detenida, el frontend muestra un error controlado y no queda en blanco.
- [ ] Un token vencido o inválido redirige a `/login` con “Sesión expirada”.
- [ ] Un 403 por rol muestra un mensaje controlado.
- [ ] Un 404 de API muestra un mensaje controlado.
- [ ] Los errores de validación se muestran junto al campo correspondiente.
- [ ] No se muestran stack traces, tokens ni contraseñas en la UI.
- [ ] El token no se escribe en la consola ni en la URL.
- [ ] Swagger solo está disponible en Development.
- [ ] CORS rechaza orígenes no configurados.

## Deep links y build

- [ ] `npm run build` termina sin errores.
- [ ] `npm run preview` sirve el build en `http://localhost:4173`.
- [ ] Abrir `/login` directo en preview funciona.
- [ ] Abrir `/admin` directo en preview funciona si hay sesión y fallback SPA.
- [ ] Abrir `/admin/usuarios` directo en preview funciona con fallback SPA.
- [ ] Recargar en una ruta profunda no devuelve 404 del servidor.
- [ ] El build usa la URL de API configurada para el entorno.

## Smoke test de API

- [ ] API levantada en `http://localhost:5207`.
- [ ] `HG_ADMIN_PASSWORD` definida en la terminal.
- [ ] `scripts/smoke/api-smoke.ps1` termina con `43/43 PASS`.
- [ ] El script devuelve `$LASTEXITCODE = 0`.
- [ ] El script no deja usuarios `front14.` al finalizar.

## Limpieza y cierre

- [ ] Ejecutar `cleanup-localdb.ps1 -WhatIf` y revisar que el conteo sea el esperado.
- [ ] Ejecutar `cleanup-localdb.ps1` y confirmar que no quedan usuarios `front15.`.
- [ ] Confirmar que `admin@hospital.local` sigue existiendo.
- [ ] Confirmar que no hay médicos/pacientes huérfanos.
- [ ] Detener API y frontend.
- [ ] Actualizar `docs/progreso.md` con resultados y pendientes.
- [ ] Marcar la tarea correspondiente en `docs/backlog-usuarios.md`.

## Evidencia sugerida

Registrar por cada sección:

```text
Fecha:
Navegador:
Rol:
Ruta:
Resultado esperado:
Resultado obtenido:
Evidencia (captura / código HTTP / consola):
```

## Comandos de cierre

```powershell
$env:HG_ADMIN_PASSWORD = "<contraseña-recibida>"
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/smoke/api-smoke.ps1

powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1 -WhatIf
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/qa/cleanup-localdb.ps1
```
