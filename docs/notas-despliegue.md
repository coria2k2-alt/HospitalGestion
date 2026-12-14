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

LocalDB es solo para desarrollo. En producción se debe usar SQL Server con una cadena de conexión segura.

## 2. Variables del frontend

Vite expone solo variables con prefijo `VITE_` y las resuelve **en tiempo de build**, no en tiempo de ejecución.

```text
VITE_API_BASE_URL=/api
```

Opciones:

- **Mismo origen:** `/api` (recomendado si hay proxy reverso).
- **API separada:** `https://api.example.com/api`.

Crear `.env.production` o pasar la variable al comando de build:

```powershell
$env:VITE_API_BASE_URL = "https://api.example.com/api"
npm run build
```

El resultado queda en `frontend/dist/`. No se debe editar el `dist/` a mano; se regenera con el build.

> Si se cambia la URL de la API, hay que volver a compilar. Cambiar `.env` después del build no modifica los archivos ya generados.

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

La API actual permite en Development `http://localhost:5173` y `http://127.0.0.1:5173`. Para producción, agregar una política equivalente con los dominios reales.

## 6. Secretos y configuración de API

En producción, no usar User Secrets. Inyectar configuración por variables de entorno o un gestor de secretos:

```text
Jwt__Key=<clave-de-produccion>
ConnectionStrings__DefaultConnection=<cadena-de-produccion>
ASPNETCORE_ENVIRONMENT=Production
```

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

## 9. Checklist de despliegue

- [ ] `dotnet build backend/HospitalGestion.sln -c Release` sin errores.
- [ ] `dotnet test` (si existen tests) sin fallos.
- [ ] `npm ci` reproducible.
- [ ] `npm run lint` sin errores.
- [ ] `npm run build` sin errores.
- [ ] `VITE_API_BASE_URL` apunta al entorno correcto.
- [ ] `dist/` generado y publicado.
- [ ] Fallback SPA configurado y probado en una ruta profunda.
- [ ] `/api/*` llega a la API y no al fallback.
- [ ] CORS limitado a los orígenes reales.
- [ ] Secretos inyectados por entorno.
- [ ] Swagger deshabilitado en Production.
- [ ] Migraciones aplicadas con backup previo.
- [ ] HTTPS y cabeceras de seguridad configuradas en el proxy.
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
9. Eliminar los datos de prueba con el procedimiento acordado.
