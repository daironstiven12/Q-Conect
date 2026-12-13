# Despliegue de Q-Conecta en AWS Amplify Hosting

Guía paso a paso para publicar el frontend de **Q-Conecta** (React + Vite + TypeScript, PWA) en
**AWS Amplify Hosting** conectado a **GitHub**, sin backend propio en este despliegue.

> Este documento asume que es tu primer despliegue con Amplify. Cada paso indica qué verás en la
> consola de AWS y qué debes comprobar antes de continuar.

---

## 0. Cómo funciona el despliegue (resumen)

```
GitHub (rama main)  →  AWS Amplify ejecuta amplify.yml  →  npm ci  →  npm run build  →  dist/
                                                                                        │
                                                                    Amplify publica dist/ en el CDN
```

- Amplify lee `amplify.yml` de la raíz del repositorio.
- El resultado del build es la carpeta `dist/` (la genera Vite).
- Las rutas de React Router necesitan una **regla de reescritura SPA** que se configura en la
  consola de Amplify, **no** en `amplify.yml` (ver sección 6).

---

## 1. Requisitos previos

Antes de entrar a AWS Amplify:

1. **Cuenta de AWS** con permisos para crear aplicaciones de Amplify Hosting.
2. **Repositorio en GitHub** con el proyecto Q-Conecta y acceso a la rama `main`.
3. **Rama `main` actualizada** localmente y subida a `origin/main`.
4. **Todos los archivos del proyecto versionados en Git.** Esto es imprescindible: Amplify clona
   el repositorio de GitHub, no tu carpeta local. Si un archivo no está en Git, Amplify no lo verá.

   Comprueba que estos archivos existan en el repositorio remoto:

   ```bash
   git ls-files | grep -E '^(index\.html|vite\.config\.ts|tsconfig\.app\.json|amplify\.yml|customHttp\.yml)$'
   git ls-files public | head
   ```

   Si alguno falta, agrégalo y súbelo antes de desplegar:

   ```bash
   git add index.html vite.config.ts tsconfig.app.json public amplify.yml customHttp.yml
   git commit -m "chore: prepara el despliegue en Amplify"
   git push origin main
   ```

   > En el estado local auditado, `index.html`, `vite.config.ts`, `tsconfig.app.json`,
   > `prettier.config.js`, `CONTRIBUTING.md` y todo `public/` aún no estaban versionados.
   > Sin ellos, el build de Amplify falla o la aplicación sale sin estilos, iconos ni PWA.

5. **Node.js local recomendado:** 20.19+ o 22.12+ (probado con Node 24). Amplify usa su propia
   versión de Node durante el build.

---

## 2. Conectar el repositorio de GitHub con AWS Amplify

1. Entra a <https://console.aws.amazon.com/amplify/>.
2. Elige **Create new app** (o **New app**).
3. Selecciona **Host your web app** / **Amplify Hosting**.
4. Elige **GitHub** como proveedor de Git.
5. Autoriza a AWS Amplify en GitHub la primera vez:
   - Se abre GitHub pidiendo permisos.
   - Autoriza solo el repositorio `daironstiven12/Q-Conect` (o da acceso a la organización
     correspondiente).
6. De vuelta en Amplify, selecciona el repositorio **`Q-Conect`**.

> Si no aparece el repositorio, revisa en GitHub:
> _Settings → Applications → AWS Amplify_ y concede acceso al repositorio.

---

## 3. Seleccionar la rama `main`

En la pantalla de configuración de la aplicación:

- **Branch:** `main`
- **App name:** por ejemplo `q-conecta`
- **Environment name:** por ejemplo `prod`

Amplify creará un entorno y una URL provisional del tipo
`https://main.xxxxxxxxxxxx.amplifyapp.com`.

La rama `main` es la que se publicará automáticamente cada vez que hagas `git push`.

---

## 4. Configuración de compilación

Amplify detecta el archivo `amplify.yml` de la raíz y lo usa automáticamente. Contenido actual:

```yaml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: dist
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
```

Qué hace cada parte:

| Sección     | Significado                                                        |
| ----------- | ------------------------------------------------------------------ |
| `preBuild`  | Instala dependencias exactas del `package-lock.json` con `npm ci`. |
| `build`     | Ejecuta `tsc -b && vite build` (definido en `package.json`).       |
| `artifacts` | Publica todo el contenido de `dist/`.                              |
| `cache`     | Reutiliza `node_modules` entre builds para acelerar despliegues.   |

Si en la pantalla inicial Amplify te pide los campos manualmente, usa:

- **Install command:** `npm ci`
- **Build command:** `npm run build`
- **Output directory:** `dist`

### Versión de Node

Vite 8 requiere **Node 20.19+ o 22.12+**. Si el build falla con un error de versión de Node:

1. En Amplify: **App settings → Build settings → Edit**.
2. En **Live package updates**, selecciona una versión de Node.js 22 (o superior).
3. Vuelve a desplegar.

También puedes fijarla en `amplify.yml`, dentro de `preBuild`:

```yaml
preBuild:
  commands:
    - nvm use 22
    - npm ci
```

(Usa esta opción solo si la imagen de build tiene Node 22 disponible.)

---

## 5. Variables de entorno

**Para un despliegue estático de Q-Conecta no se necesita ninguna variable de entorno.**

La aplicación compila y funciona sin `.env`. Ten en cuenta:

- **No subas nunca** `.env`, `.env.local`, `.env.production` ni credenciales al repositorio
  (ya están excluidos en `.gitignore`).
- **Opcionales**, solo si existe un backend público accesible:

  | Variable              | Uso                                                            |
  | --------------------- | -------------------------------------------------------------- |
  | `VITE_API_URL`        | URL base del backend (por ejemplo `https://api.ejemplo.com`).  |
  | `VITE_API_TIMEOUT_MS` | Tiempo máximo de espera de las peticiones (por defecto 12000). |
  | `VITE_USE_MOCKS`      | Solo afecta al chatbot: `false` usa la API real.               |

  Si no defines `VITE_API_URL`, las peticiones van al mismo dominio (`/api/...`). En Amplify no
  hay backend por defecto, así que las pantallas de autenticación que consultan la API mostrarán
  un error de conexión hasta que configures una URL válida.

- Las variables de Vite se **inyectan en el build**: si las cambias, debes volver a desplegar.
- En Amplify se configuran en **App settings → Environment variables**.

---

## 6. Configuración de redirecciones para SPA

React Router gestiona las rutas en el navegador. Sin una regla de reescritura, al abrir o
recargar una ruta interna (`/destinos`, `/rutas`, `/mapa-turistico`, `/admin/...`) Amplify
responde **404**, porque no existe un archivo en esa ruta.

En **Amplify → Hosting → Rewrites and redirects → Manage rewrites and redirects**, agrega:

| Source address                                                                                                                                                                  | Target address | Type            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | --------------- |
| `</^[^.]+$\|\.(?!(css\|gif\|ico\|jpg\|jpeg\|js\|mjs\|png\|txt\|svg\|woff\|woff2\|ttf\|otf\|eot\|map\|json\|webp\|avif\|mp4\|webm\|webmanifest\|xml\|pdf\|wasm\|md)$)([^.]+$)/>` | `/index.html`  | `200 (Rewrite)` |

Cópiala en una sola línea, sin espacios añadidos:

```text
</^[^.]+$|\.(?!(css|gif|ico|jpg|jpeg|js|mjs|png|txt|svg|woff|woff2|ttf|otf|eot|map|json|webp|avif|mp4|webm|webmanifest|xml|pdf|wasm|md)$)([^.]+$)/>
```

Qué hace:

- Reescribe a `index.html` las rutas **sin extensión** (`/destinos`, `/rutas`, `/perfil`).
- Deja pasar los archivos estáticos con extensión conocida (`.js`, `.css`, `.webp`, `.mp4`,
  `.mjs` del worker de MapLibre, `.webmanifest`, etc.).
- **No** uses una regla `/* → /index.html`: también reescribiría JavaScript, CSS, imágenes y el
  service worker, y la aplicación se rompería.

> Las reglas de reescritura **no** se guardan en `amplify.yml`. Se configuran en la consola de
> Amplify (o por CLI/API, ver más abajo) y se aplican al volver a desplegar.

### Alternativa por CLI (opcional)

Si prefieres dejar las reglas versionadas, puedes aplicarlas con AWS CLI desde un archivo JSON:

```json
[
  {
    "source": "</^[^.]+$|\\.(?!(css|gif|ico|jpg|jpeg|js|mjs|png|txt|svg|woff|woff2|ttf|otf|eot|map|json|webp|avif|mp4|webm|webmanifest|xml|pdf|wasm|md)$)([^.]+$)/>",
    "target": "/index.html",
    "status": "200"
  }
]
```

```bash
aws amplify update-app --app-id TU_APP_ID --custom-rules file://customRules.json
```

### Si usas un backend en el mismo dominio

Agrega las reglas de `/api/*` **antes** de la regla SPA para que esas peticiones no se reescriban a
`index.html`. Si el backend está en otro dominio, basta con `VITE_API_URL` y no necesitas reglas
adicionales.

---

## 7. Ejecutar el primer despliegue

1. Revisa la configuración y pulsa **Save and deploy** (o **Deploy**).
2. Amplify clona `main`, ejecuta `npm ci`, `npm run build` y publica `dist/`.
3. Observa el **build log**:
   - Debe terminar con algo similar a `✓ built in ...` y `PWA vX.X.X ... files generated`.
   - La fase de despliegue debe indicar que se publicaron los artefactos.
4. Al terminar, Amplify muestra la URL del sitio (`https://main.xxxx.amplifyapp.com`).

---

## 8. Cómo comprobar que el sitio funciona

Con la URL del despliegue:

1. **Inicio:** abre `/` y comprueba que cargan estilos, logo, tipografías y el vídeo de portada.
2. **Rutas internas:** abre cada una directamente (no solo navegando):
   - `/destinos` y `/destinos/quibdo`
   - `/mapa-turistico`
   - `/rutas`
   - `/creditos`
   - `/admin/gestion-conectividad`
3. **Recarga (F5):** recarga una ruta interna. Debe seguir funcionando (200), no mostrar 404.
4. **Ruta inexistente:** abre `/ruta-que-no-existe`. Debe mostrarse la página 404 propia de la app.
5. **PWA:**
   - DevTools → Application → Manifest: nombre `Q-Conecta`, iconos 192/512.
   - Application → Service Workers: debe estar registrado en producción.
   - Application → Cache Storage: debe existir la caché de Workbox.
   - Prueba el modo offline: navega una vez, desconecta la red y recarga una página cacheada;
     `/offline` muestra el fallback.
6. **Consola del navegador:** sin errores rojos (los avisos de tamaño de chunk no son errores).
7. **HTTPS:** la URL de Amplify ya es HTTPS, requisito de la PWA.

---

## 9. Despliegues posteriores mediante GitHub

Una vez conectada la rama `main`, cada push despliega automáticamente:

```bash
git add .
git commit -m "feat: ..."
git push origin main
```

Amplify detecta el cambio y ejecuta de nuevo `amplify.yml`. Puedes seguir el estado en
**Amplify → App → Deployments**.

Recomendaciones:

- No despliegues directamente archivos sueltos: usa Git para que el historial y el rollback sean
  fiables.
- Amplify guarda builds anteriores: puedes volver a una versión previa desde **Deployments**.
- Si quieres revisar cambios antes de producción, activa **preview deployments** para otras ramas.

---

## 10. Solución de problemas frecuentes

| Síntoma                                           | Causa probable y solución                                                                                                                                   |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 404 al recargar `/destinos`                       | Falta la regla SPA de la sección 6, o se añadió después y no se redesplegó.                                                                                 |
| La página carga sin estilos                       | `public/` o `index.html` no están en el repositorio remoto. Verifica `git ls-files`.                                                                        |
| Error de build `Cannot find module 'vite.config'` | `vite.config.ts` no está versionado. Agrégalo y haz push.                                                                                                   |
| Error de Node en el build                         | Selecciona Node.js 22+ en Build settings.                                                                                                                   |
| El service worker sirve una versión vieja         | La PWA usa `autoUpdate` + `skipWaiting` + `clientsClaim`; fuerza recarga o borra la caché del sitio. Revisa que `/sw.js` no se cachee con `customHttp.yml`. |
| `/maplibre-worker-patched.mjs` devuelve HTML      | La regla SPA no incluye la extensión `.mjs`. Usa la regla completa de la sección 6.                                                                         |
| Las peticiones `/api/...` devuelven HTML          | No hay backend en Amplify o falta una regla/`VITE_API_URL`. Ver sección 5.                                                                                  |
| 403 / Access Denied al entrar                     | Revisa la regla de reescritura y que `baseDirectory` sea `dist`.                                                                                            |

---

## 11. Archivos implicados en el despliegue

| Archivo             | Función                                                      |
| ------------------- | ------------------------------------------------------------ |
| `amplify.yml`       | Build de Amplify: instalar, compilar y publicar `dist/`.     |
| `customHttp.yml`    | Cabeceras de caché y seguridad (opcional, recomendado).      |
| `package-lock.json` | Versiones exactas para `npm ci`.                             |
| `vite.config.ts`    | Build de Vite + PWA.                                         |
| `index.html`        | Documento de entrada de la aplicación.                       |
| `public/`           | Iconos, imágenes, vídeos, manifest PWA y worker de MapLibre. |
| `dist/`             | Salida del build (ignorada por Git; la genera Amplify).      |

> `customHttp.yml` es opcional: si prefieres configurar las cabeceras en la consola de Amplify,
> puedes hacerlo en **Hosting → Custom headers**. Las cabeceras de caché ayudan a que una nueva
> versión de la PWA se detecte rápido y a que los recursos con hash se sirvan desde caché.

---

## 12. Checklist antes de conectar Amplify

- [ ] `git status` limpio o con solo cambios intencionados.
- [ ] `index.html`, `vite.config.ts`, `tsconfig.app.json`, `public/`, `amplify.yml` y
      `customHttp.yml` están en `origin/main`.
- [ ] `npm ci` funciona en local.
- [ ] `npm run typecheck`, `npm test` y `npm run build` pasan en local.
- [ ] Existe `dist/index.html` después del build.
- [ ] No hay `.env` ni credenciales en el repositorio.
- [ ] Regla SPA preparada para añadir en la consola (sección 6).
