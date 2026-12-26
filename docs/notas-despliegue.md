# Notas de despliegue y deep links — HospitalGestion

Estas notas cubren el despliegue del frontend React (Vite) y la API .NET, la configuración de URLs, CORS, secretos y el fallback necesario para que las rutas profundas funcionen.

## 1. Modelo de despliegue

El sistema tiene dos piezas desplegables:

```text
Frontend React (build estático)  →  CDN / IIS / Nginx / Vercel / Netlify
API ASP.NET Core                 →  IIS / Kestrel detrás de proxy / contenedor
Base de datos                    →  SQL Server
```

Opciones habituales:

1. **Mismo origen:** el frontend y la API se publican bajo el mismo dominio, por ejemplo `https://hospital.example.com/` y `https://hospital.example.com/api`. Es la opción más simple y evita CORS en producción.
2. **Orígenes separados:** frontend en `https://app.example.com` y API en `https://api.example.com`. Requiere CORS explícito y una URL de API absoluta en el build.

LocalDB es solo para desarrollo local en Windows. En producción y en Docker Compose se debe usar SQL Server; LocalDB no está disponible en contenedores Linux.

## 2. Variables del frontend

Vite expone solo variables con prefijo `VITE_` y las resuelve **en tiempo de build**, no en tiempo de ejecución.

```text
VITE_API_BASE_URL=/api
VITE_WHATSAPP_NUMBER=
VITE_CHATBOT_BACKEND_ENABLED=true
```

Opciones:

- **Mismo origen:** `/api` (recomendado si hay proxy reverso).
- **API separada:** `https://api.example.com/api`.
- **WhatsApp:** `VITE_WHATSAPP_NUMBER` es opcional y debe contener solo dígitos internacionales (8–15 dígitos, por ejemplo `5491100000000`). Si está vacía o es inválida, el botón flotante de WhatsApp no se renderiza; el chatbot sigue disponible con el fallback de canales institucionales.
- **Chatbot:** `VITE_CHATBOT_BACKEND_ENABLED` queda habilitado por defecto (`true` o ausente) y solo `false` fuerza las FAQs locales sin llamar a `POST /api/chatbot/consulta`. Un 401 mantiene el flujo de sesión expirada de `api.js`.

Crear `.env.production` o pasar las variables al comando de build:

```powershell
$env:VITE_API_BASE_URL = "https://api.example.com/api"
$env:VITE_WHATSAPP_NUMBER = "5491100000000"
$env:VITE_CHATBOT_BACKEND_ENABLED = "false"
npm run build
Remove-Item Env:VITE_WHATSAPP_NUMBER
Remove-Item Env:VITE_CHATBOT_BACKEND_ENABLED
```

El resultado queda en `frontend/dist/`. No se debe editar el `dist/` a mano; se regenera con el build.

> Si se cambia la URL de la API o el número de WhatsApp, hay que volver a compilar. Cambiar `.env` después del build no modifica los archivos ya generados; en desarrollo, `npm run dev` también debe reiniciarse para releer `.env.local`.

En Docker/Compose, CI y `scripts/release/build-release.ps1` la variable también se propaga como build-time (ver §§8.1 y 8.2). El número no es un secreto: queda embebido en el bundle y en los metadatos de la imagen Docker, así que no debe usarse ese mecanismo para credenciales.

En el repositorio solo se versionan los ejemplos `.env.example` y `.env.production.example`. Los archivos `.env`, `.env.production`, `.env.local` y variantes locales están ignorados por git. Copiar el ejemplo a un archivo no versionado, por ejemplo `Copy-Item .env.production.example .env.production`.

## 2.1 Perfiles de ejecución y variables de entorno

| Perfil | Uso | Configuración esperada |
| --- | --- | --- |
| `Development` | `dotnet run --launch-profile http` y Vite local | LocalDB en `appsettings.Development.json`, Swagger en `/swagger`, CORS para `http://localhost:5173` y `http://127.0.0.1:5173`, sin redirección HTTPS |
| `Production` | Contenedor `api` o despliegue real | Variables de entorno, sin Swagger/OpenAPI, `UseHttpsRedirection` activo, CORS explícito, hosts permitidos explícitos |

ASP.NET Core combina configuración en este orden: `appsettings.json` -> `appsettings.{Environment}.json` -> variables de entorno -> User Secrets (solo desarrollo local). Las variables de entorno reemplazan `:` por `__`; por ejemplo `ConnectionStrings:DefaultConnection` se define como `ConnectionStrings__DefaultConnection` y los arreglos CORS se indexan como `Cors__AllowedOrigins__0`, `Cors__AllowedOrigins__1`, etc.

| Variable | Entorno | Obligatoria | Notas |
| --- | --- | --- | --- |
| `ASPNETCORE_ENVIRONMENT` | API | Sí en despliegue | `Production` en contenedor/producción; `Development` solo local |
| `ConnectionStrings__DefaultConnection` | API | Sí en Production | No se versiona; en Compose apunta a `Server=db,1433`, desde el host a `Server=localhost,1433` |
| `Jwt__Key` | API | Sí | Mínimo 32 bytes; User Secrets en Development, variable o gestor de secretos en Production |
| `Jwt__Issuer` | API | Recomendada | Valor por defecto `HospitalGestion.API` en `appsettings.json` |
| `Jwt__Audience` | API | Recomendada | Valor por defecto `HospitalGestion.Client` |
| `Jwt__ExpiraMinutos` | API | Opcional | Entre 1 y 1440; valor por defecto 60 |
| `Agenda__ZonaHoraria` | API | Recomendada | Zona IANA válida; por defecto `America/Buenos_Aires` |
| `Cors__AllowedOrigins__0..N` | API | Condicional | Orígenes explícitos con esquema y puerto, sin rutas ni comodines. Puede quedar vacío solo si frontend y API comparten origen mediante proxy `/api` |
| `AllowedHosts` | API | Recomendada en Production | Hosts separados por `;`; `appsettings.json` trae `*` como valor base y debe restringirse por entorno |
| `ASPNETCORE_URLS` | API | Sí en contenedor | `http://+:8080` |
| `VITE_API_BASE_URL` | Frontend | Sí en build | Se resuelve en tiempo de build; `/api` con proxy inverso o URL absoluta de la API |
| `VITE_WHATSAPP_NUMBER` | Frontend | Opcional | Se resuelve en tiempo de build y se propaga en Docker/Compose, CI y `build-release.ps1`; solo dígitos, 8–15; si falta o es inválida no se muestra el botón de WhatsApp. Cambiarla exige rebuild/restart de Vite |

La API falla al iniciar si falta la cadena de conexión, si `Jwt:Key` no alcanza los 32 bytes o si `Agenda:ZonaHoraria` es inválida. Ese comportamiento es intencional: evita levantar un proceso de producción con configuración incompleta.

## 3. Proxy inverso y mismo origen

Si el frontend y la API comparten dominio, configurar el proxy para que `/api` llegue al backend y el resto se sirva como archivos estáticos con fallback a `index.html`.

### 3.1 Nginx

```nginx
server {
    listen 443 ssl;
    server_name hospital.example.com;

    root /var/www/hospital/frontend;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:5207/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

`try_files ... /index.html` es el fallback SPA: cualquier ruta profunda que no sea un archivo real devuelve la aplicación y React Router resuelve la vista.

### 3.2 IIS

En IIS, publicar el contenido de `dist/` como sitio o aplicación. Instalar el módulo de reescritura y agregar un `web.config`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="API" stopProcessing="true">
          <match url="^api/(.*)" />
          <action type="Rewrite" url="http://localhost:5207/api/{R:1}" />
        </rule>
        <rule name="SPA Fallback" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
```

Para la API en IIS, publicar el proyecto y configurar el Application Pool con .NET 9. La API debe tener su propia configuración y secretos fuera del repositorio.

### 3.3 Netlify

`netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/api/*"
  to = "https://api.example.com/api/:splat"
  status = 200
  force = true

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

Las reglas se evalúan en orden: primero `/api`, luego el fallback SPA. Ajustar el destino de la API.

### 3.4 Vercel

`vercel.json`:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://api.example.com/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

Si el frontend está en un subdirectorio, configurar también `base` en Vite y `basename` en el router.

## 4. Fallback de rutas SPA

El frontend usa `BrowserRouter`, por lo que rutas como `/admin/usuarios` existen solo en el cliente. El servidor debe devolver `index.html` para rutas no encontradas.

Sin fallback:

- `/` funciona.
- `/login` puede funcionar si el servidor lo resuelve.
- `/admin/usuarios/3/editar` devuelve 404 al recargar o al abrir el enlace directo.

Con fallback correcto:

- El servidor entrega `index.html`.
- React Router resuelve la ruta.
- Si no hay sesión, `RequireAuth` redirige a `/login`.

No usar un fallback para `/api/*`: las rutas de API deben ir al backend y devolver sus propios 401/403/404.

## 5. CORS

En producción, CORS debe listar solo los orígenes reales del frontend. No usar `AllowAnyOrigin` junto con credenciales ni comodines por comodidad.

Reglas:

- Mismo origen con proxy: normalmente no se necesita CORS.
- Origen separado: agregar el origen exacto, por ejemplo `https://app.example.com`.
- Incluir el esquema y el puerto si no son los estándar.
- No incluir rutas: CORS compara origen, no URL completa.
- Configurar los orígenes por entorno, no hardcodear producción en Development.

La API actual permite en Development `http://localhost:5173` y `http://127.0.0.1:5173`. En Docker Compose, el frontend en `http://localhost:8080` llama a `/api` por el proxy de Nginx (mismo origen) y además se configura `CORS_ALLOWED_ORIGIN_0=http://localhost:8080` como ejemplo explícito. Dejar `Cors:AllowedOrigins` vacío solo es válido si el frontend siempre accede por el proxy `/api` del mismo origen; si hay orígenes separados, configurar cada uno en `Cors__AllowedOrigins__N`.

## 6. Secretos y configuración de API

En producción, no usar User Secrets. Inyectar configuración por variables de entorno o un gestor de secretos:

```text
Jwt__Key=<clave-de-produccion>
ConnectionStrings__DefaultConnection=<cadena-de-produccion>
ASPNETCORE_ENVIRONMENT=Production
AllowedHosts=hospital.example.com;www.hospital.example.com
```

`AllowedHosts` es una lista separada por `;`. Dejarlo en `*` simplifica una demo local, pero en producción conviene limitarlo a los hosts reales para reducir riesgos de host header spoofing. La configuración base está en `appsettings.json`; se sobrescribe con la variable de entorno o con `AllowedHosts__0`, `AllowedHosts__1`, etc. (el formato separado por `;` es el más simple).

Recomendaciones:

- Clave JWT larga, aleatoria y distinta por entorno.
- Rotación planificada de claves y tokens.
- Cadena de conexión con usuario de mínimo privilegio.
- No loguear tokens, contraseñas ni cadenas de conexión.
- Swagger UI y OpenAPI quedan apagados en Production; no exponerlos públicamente.
- Configurar HTTPS y redirección desde HTTP en el proxy.

## 7. Base de datos

- Aplicar migraciones con un paso controlado del despliegue, no automáticamente desde la API en producción.
- Hacer backup antes de migrar.
- El seed de roles/admin debe ser idempotente y no debe sobrescribir contraseñas existentes.
- No ejecutar `cleanup-localdb.ps1` contra producción: está pensado para LocalDB de QA.
- Verificar que el usuario de la aplicación tenga permisos solo sobre su base.

## 8. `vite preview` y pruebas locales del build

`npm run preview` sirve el build en `http://localhost:4173`. En Vite 8, `preview.proxy` hereda `server.proxy` salvo que se configure `preview.proxy` explícitamente.

Con `VITE_API_BASE_URL=/api`, el proxy heredado reenvía `/api` a `http://localhost:5207`, por lo que el build local funciona sin CORS para `4173`.

```powershell
cd frontend
$env:VITE_API_BASE_URL = "/api"
npm run build
npm run preview
```

Si se prueba con una URL absoluta:

```powershell
$env:VITE_API_BASE_URL = "http://localhost:5207/api"
npm run build
npm run preview
```

En ese caso el navegador llama directo a la API y el origen `http://localhost:4173` debe estar permitido por CORS. La configuración Development actual no lo incluye; no se debe editar `appsettings.Development.json` solo para esta prueba. Si se define `preview.proxy`, se sobreescribe el proxy heredado y hay que mantener ambos destinos coherentes.

## 8.1 Build de carpetas para entrega (`artifacts/`)

El script `scripts/release/build-release.ps1` genera dos carpetas listas para publicar sin Docker:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/release/build-release.ps1
```

Resultado esperado:

```text
artifacts/backend/   -> publish Release de HospitalGestion.API (incluye dll y appsettings)
artifacts/frontend/  -> dist estático de Vite (index.html + assets)
```

El script ejecuta `npm ci`, por lo que no debe haber un servidor Vite en ejecución bloqueando `node_modules`. Si solo se desea recompilar con las dependencias ya instaladas, existe `-SkipNpmCi`. Se puede cambiar la URL compilada en el frontend con `-ViteApiBaseUrl`, por ejemplo:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/release/build-release.ps1 -ViteApiBaseUrl '/api'
```

Equivalente manual:

```powershell
dotnet publish backend/src/HospitalGestion.API/HospitalGestion.API.csproj -c Release -o artifacts/backend
cd frontend
npm ci
$env:VITE_API_BASE_URL = '/api'
npm run build
cd ..
Copy-Item -LiteralPath frontend/dist -Destination artifacts/frontend -Recurse
```

`artifacts/` está ignorado por git y se regenera en cada build; no editar sus archivos a mano. El backend publicado sigue necesitando `ASPNETCORE_ENVIRONMENT=Production`, cadena de conexión y `Jwt__Key` por variables de entorno; no se deben copiar secretos dentro de la carpeta.

`build-release.ps1` administra `VITE_API_BASE_URL` y `VITE_WHATSAPP_NUMBER`. El número se puede pasar de forma explícita con `-ViteWhatsAppNumber`:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/release/build-release.ps1 -ViteWhatsAppNumber '5491100000000'
```

Si no se pasa el parámetro, el script toma el valor de `$env:VITE_WHATSAPP_NUMBER` (o cadena vacía si no existe) y restaura el entorno al terminar, incluyendo el caso en que la variable no estaba definida antes. Si el valor no está vacío y, tras quitar separadores no numéricos, no tiene entre 8 y 15 dígitos, emite una advertencia no bloqueante: Vite compila igual y el botón de WhatsApp no se renderiza. La validación final del formato sigue viviendo en `whatsappService.js`.

## 8.2 Docker Compose (demo limpia)

El archivo `docker-compose.yml` define tres servicios: `db` (SQL Server 2022 Linux), `api` (.NET 9 en `Production`, puerto host `5207`) y `frontend` (Nginx con SPA y proxy `/api`, puerto host `8080`). Requiere Docker Desktop/daemon activo y los puertos `1433`, `5207` y `8080` libres.

1. Crear el archivo de entorno local a partir del ejemplo y reemplazar los placeholders:

```powershell
Copy-Item .env.example .env
# Editar .env: MSSQL_SA_PASSWORD, JWT_KEY, ALLOWED_HOSTS, CORS_ALLOWED_ORIGIN_0, etc.
```

`MSSQL_SA_PASSWORD` y `JWT_KEY` son obligatorias para `docker compose`. `JWT_KEY` debe tener al menos 32 bytes. El archivo `.env` está ignorado por git; no versionarlo.

2. Levantar solo la base para aplicar migraciones desde el host:

```powershell
docker compose up -d db
docker compose ps
```

3. Con `db` en estado `healthy`, aplicar migraciones desde el host (sin auto-migración en la API):

```powershell
dotnet tool restore
$env:ConnectionStrings__DefaultConnection = "Server=localhost,1433;Database=HospitalGestionDb;User Id=sa;Password=<MSSQL_SA_PASSWORD>;TrustServerCertificate=True;MultipleActiveResultSets=True"
dotnet ef database update --project backend/src/HospitalGestion.Infrastructure --startup-project backend/src/HospitalGestion.Infrastructure
Remove-Item Env:ConnectionStrings__DefaultConnection
```

La cadena debe coincidir con la contraseña de `.env` (o copiar `HOST_CONNECTION_STRING` desde `.env`). La API no aplica migraciones al arrancar, ni en local ni en Docker.

4. Levantar API y frontend:

```powershell
docker compose up -d --build api frontend
docker compose ps
```

- Frontend: `http://localhost:8080` (deep links como `/login` o `/admin/usuarios/3/editar` deben devolver `index.html`).
- API directa: `http://localhost:5207` (sin Swagger en `Production`; `/swagger` y `/openapi/v1.json` deben responder `404`).
- Proxy del frontend: `http://localhost:8080/api/...` reenvía a `api:8080` dentro de la red de Compose.
- `VITE_API_BASE_URL` y `VITE_WHATSAPP_NUMBER` se pasan como build args desde `.env` (o variables de entorno) al construir la imagen del frontend. Si se cambian, hay que reconstruir la imagen (`docker compose up -d --build frontend`). Con `VITE_WHATSAPP_NUMBER` vacío o inválido la imagen compila igual y el botón de WhatsApp no aparece; el chatbot mantiene su fallback de canales institucionales. `VITE_CHATBOT_BACKEND_ENABLED` no se propaga en Dockerfile, Compose, CI ni `build-release.ps1` en esta tarea; el chatbot queda habilitado por defecto y, si se necesita forzar el modo local en esos empaquetados, habrá que pasar el flag como build arg en una tarea aparte.
- En CI, `.github/workflows/ci.yml` toma `VITE_WHATSAPP_NUMBER` de la variable pública de repositorio `vars.VITE_WHATSAPP_NUMBER`; si no está definida, llega vacía y el build valida el caso sin botón.

5. Verificación mínima de la demo:

```powershell
curl.exe -i http://localhost:5207/api/usuarios/me
curl.exe -o NUL -w "%{http_code}`n" http://localhost:5207/swagger/index.html
curl.exe -o NUL -w "%{http_code}`n" http://localhost:8080/login
curl.exe -i http://localhost:8080/api/usuarios/me
```

Esperado: `401` con `application/problem+json` en `/api/usuarios/me` (directo y por proxy), `404` en Swagger dentro de `Production`, `200 text/html` en `/login`, y `Access-Control-Allow-Origin: http://localhost:8080` en el preflight solo para el origen configurado. El admin seed `admin@hospital.local` sigue requiriendo su contraseña fuera de banda; no se crea ningún admin desde Compose.

6. Limpieza de la demo:

```powershell
docker compose down -v
```

`-v` elimina el volumen `hospitalgestion_mssql-data` y deja la demo limpia para repetirla. No ejecutar `cleanup-localdb.ps1` contra este SQL Server en contenedor: está pensado para LocalDB y usa autenticación de Windows. Para producción real, usar un usuario SQL de mínimo privilegio en lugar de `sa`.

### 8.2.1 Limitaciones conocidas de la configuración actual

- `Program.cs` no tiene `UseForwardedHeaders()`. Si Nginx o un proxy inverso termina TLS y `UseHttpsRedirection` está activo, hay que agregar forwarded headers confiables o documentar/ajustar el esquema interno para evitar redirecciones incorrectas. Queda como mejora pendiente.
- No existe endpoint `/health`. El healthcheck de Compose solo cubre `db`; `api` y `frontend` se verifican con HTTP (`/api/usuarios/me` y `/login`). Agregar `/health` requiere modificar la API y quedó fuera de esta tarea.
- Docker Compose usa SQL Server con `sa` y `TrustServerCertificate=True` solo para demo local; no es una configuración de producción.
- La API escribe advertencias de Data Protection porque las claves efímeras del contenedor no se persisten; el flujo actual usa JWT y no depende de cookies, pero en producción conviene persistir esas claves si se agregan escenarios que las usen.
- Las migraciones se aplican desde el host; un despliegue productivo debe ejecutarlas como paso controlado con backup previo y no automáticamente al iniciar la API.
- Los build args de Docker quedan visibles en el historial de la imagen y `VITE_*` queda embebido en el bundle; `VITE_WHATSAPP_NUMBER` es un dato público y no debe usarse este mecanismo para secretos.

## 9. Checklist de despliegue

- [ ] `dotnet build backend/HospitalGestion.sln -c Release` sin errores.
- [ ] `dotnet test backend/HospitalGestion.sln -c Release` sin fallos.
- [ ] `scripts/release/build-release.ps1` genera `artifacts/backend` y `artifacts/frontend`.
- [ ] `npm ci` reproducible.
- [ ] `npm run lint` sin errores.
- [ ] `npm run build` sin errores.
- [ ] `VITE_API_BASE_URL` apunta al entorno correcto.
- [ ] Si se usa WhatsApp, `VITE_WHATSAPP_NUMBER` tiene 8–15 dígitos y se pasó al build; se reconstruyó el frontend después del último cambio.
- [ ] `dist/` generado y publicado.
- [ ] Fallback SPA configurado y probado en una ruta profunda.
- [ ] `/api/*` llega a la API y no al fallback.
- [ ] CORS limitado a los orígenes reales (o vacío solo con proxy `/api` en mismo origen).
- [ ] `AllowedHosts` restringido a los hosts reales en Production.
- [ ] Secretos inyectados por entorno (`ConnectionStrings__DefaultConnection`, `Jwt__Key`, etc.).
- [ ] `ASPNETCORE_ENVIRONMENT=Production` y `ASPNETCORE_URLS` correctos.
- [ ] Swagger deshabilitado en Production (`/swagger` y `/openapi/v1.json` devuelven 404).
- [ ] Migraciones aplicadas desde el host o paso controlado, con backup previo.
- [ ] HTTPS y cabeceras de seguridad configuradas en el proxy.
- [ ] Si se usa Docker Compose: `docker compose up -d db`, migración desde el host, `docker compose up -d --build api frontend`, preflight CORS y `docker compose down -v` verificados.
- [ ] Smoke test contra el entorno desplegado.
- [ ] Limpieza de datos QA si el entorno es compartido.

## 10. Prueba mínima posterior al despliegue

1. Abrir `https://<dominio>/login` directo.
2. Iniciar sesión como admin.
3. Abrir `/admin/usuarios` y recargar la página.
4. Crear un usuario de prueba con prefijo identificable.
5. Cerrar sesión y probar el login del usuario creado.
6. Abrir `/perfil` y guardar un cambio menor.
7. Verificar que un deep link como `/admin/usuarios/<id>/editar` funciona al recargar.
8. Ejecutar el smoke test si el entorno lo permite.
9. Verificar los widgets flotantes en una ruta autenticada: Chatbot abre/cierra con teclado y foco visible; WhatsApp aparece solo si se compiló con `VITE_WHATSAPP_NUMBER` válido; revisar `prefers-reduced-motion`, temas claro/oscuro, 360/768/escritorio, overlay móvil/sidebar/modal y consola sin errores.
10. Eliminar los datos de prueba con el procedimiento acordado.
