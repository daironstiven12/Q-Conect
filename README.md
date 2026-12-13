# Q-Conecta

**Q-Conecta** es una plataforma web y PWA de **información y conectividad turística de Quibdó y sus
alrededores, Chocó, Colombia**. Permite descubrir destinos, explorarlos en un mapa y ver conexiones
de referencia entre lugares. El proyecto tiene base académica en **teoría de grafos**, pero la interfaz
pública transmite turismo, naturaleza, cultura y exploración del territorio chocoano.

**Para quién:** visitantes y habitantes que quieren conocer Quibdó y su entorno, y el proyecto
académico **Universidad Tecnológica del Chocó (UTCH)**. *(Proyecto académico; datos por verificar.)*

---

## Capturas

| Inicio | Destinos |
|---|---|
| ![Inicio](docs/captura-inicio.png) | ![Destinos](docs/captura-destinos.png) |

| Mapa Turístico | Rutas |
|---|---|
| ![Mapa](docs/captura-mapa.png) | ![Rutas](docs/captura-rutas.png) |

---

## Funcionalidades (lo que realmente hace hoy)

- **Inicio:** hero con **vídeo de portada** (WebM VP9 + MP4 H.264, póster WebP, `muted loop autoplay
  playsInline`, sin audio, no precacheado; varios vídeos en `public/video/`, uno distinto por entrada;
  póster si falla / ahorro de datos); secciones editoriales; tarjetas; mapa; `Quiénes somos`.
- **Header:** `position: fixed`; **estado `top`** (transparente, logo/nombre blanco sobre el hero con
  sombra; color sobre crema) vs **estado `pill`** (píldora centrada, crema translúcida + `blur`, borde,
  sombra; logo a color); **histéresis 24px/8px + `requestAnimationFrame`**; `prefers-reduced-motion`;
  **`/mapa-turistico` siempre `pill`**; **móvil `<992px` menú a pantalla completa**; `--header-h`.
  (`useHeaderState`.) Botón **Explorar Mapa**.
- **Destinos:** **17 lugares**; tarjetas uniformes; **buscador + filtros por categoría**; **modal
  superpuesta**; **detalle `/destinos/:id`**; **imagen por existencia** `public/destinos/<id>/cover.webp`
  (`import.meta.glob`); **`Foto` / `Foto referencial` / `Foto próximamente`**; **`DestinoPlaceholder`**
  por categoría; **minimapa**; `cardImage`.
- **Mapa Turístico (`/mapa-turistico`):** **MapLibre GL + OpenFreeMap (estilo Liberty, sin clave)**;
  fullscreen `100dvh`; **buscador tiempo real insensible a mayúsculas/tildes** + chips + contador +
  `Sin resultados`; marcadores con foto; **ubicación verificada / `Ubicación aproximada, por verificar`
  / sin marcador**; `flyTo`, resaltar, ficha; `?destino=<id>`; `fitBounds`; **3D con botón**; **Vista
  inicial**; atribución; **offline/no-WebGL2 → mensaje**; **no precachear mosaicos**; página sin scroll
  + lista con scroll; **móvil panel inferior**; **patched worker**.
- **Rutas (`/rutas`):** origen/destino; **grafo `d3-force`**; **conexiones de referencia** (medio
  **terrestre/fluvial** color+icono); **menos tramos (BFS)**, **menor distancia (Dijkstra)**, **menor
  tiempo (Dijkstra)**; **sin dato no se supone ni se suma cero**; total solo si completo; **línea de
  tiempo con fotos**; **invertir**; **no camino→claro**; **sin costos**; encuadre; aviso
  *“Datos de una guía de 2011, por verificar. Las líneas no siguen el trazado real de vías o ríos.”*
- **Red de destinos** `d3-force` (nodos con foto, arrastrables, hover, reduce-motion, pausa).
- **PWA/offline:** manifiesto, service worker, precaché, `autoUpdate`, offline básico (`/offline` +
  fallback), **no precachear vídeo/API ni datos personales**; `/inicio`,`/inico`→`/`; `Créditos`.
- **Créditos de imágenes:** `/creditos` **generada desde `src/data/creditos-fotos.json`**.
- **Accesibilidad:** semántica, `lang="es"`, foco visible, `Escape`, teclado, `aria`, `alt`,
  `prefers-reduced-motion`, contraste, `scroll-margin`, `safe-area`.
- **Rendimiento:** WebP/WebM, tamaños, `lazy`, `width/height`, `fetchpriority`, **lazy `React.lazy`
  + `maplibre` + `d3-force`**, transform/opacity, pausa lo no visible. 

> **Estado de la integración:** el mapa turístico y la autenticación (registro, inicio de sesión,
> verificación, recuperación y perfil) usan la API real. Destinos, rutas, gestión y administración
> siguen con datos locales de ejemplo. Ver `docs/integracion-etapa1-autenticacion.md` y
> `docs/integracion-etapa2-inventario-servicios.md`.

---

## Tecnologías (según `package.json`, versiones reales)

**Runtime** (`dependencies`): `react@^19.3.1`, `react-dom@^19.3.1`, `react-router@^8.5.3`,
`bootstrap@^5.3.9`, `motion@^14.14.0`, `lucide-react@^1.85.0`, `d3-force@^3.0.1`,
`maplibre-gl@^6.20.0`, `@fontsource-variable/inter@^5.3.0`, `@fontsource-variable/fraunces@^5.3.0`,
`@fontsource/caveat@^5.3.0`.

**Desarrollo** (`devDependencies`): `vite@^8.4.0`, `typescript@^5.9.3`, `@vitejs/plugin-react@^6.3.0`,
`vite-plugin-pwa@^2.0.0`, `eslint@^10.16.0`, `@eslint/js@^10.0.1`, `typescript-eslint@^8.74.0`,
`eslint-plugin-react-hooks@^7.1.1`, `eslint-plugin-react-refresh@^0.4.26`, `eslint-config-prettier`,
`prettier`, `globals`, `@types/*`, `@types/d3-force@^3.0.0`. 

**Fuentes locales** Inter / Fraunces / Caveat (offline). **ffmpeg** (externo) para `npm run fotos` y
optimización de vídeo. Tipografía sans + manuscrita solo para “Turismo sostenible…”.

---

## Requisitos e instalación

**Requisitos:** **Node.js 20.19+ / 22.12+ (probado Node 24)**, **npm 11+**, **git**. Para `npm run
fotos`: **ffmpeg** en `PATH`. (MapLibre v6 necesita WebGL2.)

```bash
git clone <tu-repo>
cd q-conecta
npm install          # sin --force ni --legacy-peer-deps
npm run dev          # http://localhost:5173
```

### Scripts (`package.json`)

| script | qué hace |
|---|---|
| `npm run dev` | `vite --force --bypass-lock`. Dev en `localhost:5173`. **Sin service worker en dev** (desregistra viejos). |
| `npm run build` | `tsc -b && vite build`. Producción + PWA. |
| `npm run preview` | `vite preview`. Sirve `dist` en `localhost:4173`. |
| `npm run lint` | `eslint .`. |
| `npm run typecheck` | `tsc -b`. |
| `npm run format` / `format:check` | `prettier`. |
| `npm run fotos` | `scripts/fotos.mjs`. `public/destinos/<id>/cover.{jpg,jpeg,png}` → `cover.webp` (1000px, q80, EXIF); original a `originales/destinos/<id>/`. |

> Si `npm run dev` se queja de `vite:command-lock`, `pkill -f vite`. Caché: `node_modules/.vite`
> (ignorada). `npm run build && npm run preview` sirve producción.

---

## Estructura de carpetas (real)

```
q-conecta/
├── index.html
├── vite.config.ts              # React + VitePWA; optimizeDeps; no precachear video
├── public/
│   ├── Logo.png                # logotipo original (intacto)
│   ├── logo-nombre.webp / logo-nombre-blanco.webp / logo-emblema.png
│   ├── favicon-32.png / favicon.ico / icons/
│   ├── manifest.webmanifest    # PWA
│   ├── offline.html            # fallback offline
│   ├── maplibre-worker-patched.mjs / maplibre-gl-shared.mjs   # worker mapa
│   ├── images/                 # fotos WebP + CREDITS.md
│   ├── destinos/<id>/cover.webp# foto por destino (escaneado por import.meta.glob)
│   └── video/                  # portada*.webm/mp4 + póster WebP
├── originales/                 # (no-GitHub) originales, candidatas, video duplicados, destinos
├── src/
│   ├── main.tsx
│   ├── app/{App.tsx, providers/AppProviders.tsx, router/AppRouter.tsx, router/ScrollToTop.tsx}
│   ├── assets/styles/          # variables, globals, components, intro
│   ├── components/{common,layout,navigation,sections,motion}/
│   ├── features/
│   │   ├── home/ ├── intro/ ├── destinations/ ├── map/ ├── pages/ ├── destination-network/
│   ├── config/{site.ts,navigation.ts}
│   ├── data/creditos-fotos.json
│   ├── mocks/destinos.ts       # FUENTE ÚNICA (17 lugares + conexiones + legal)
│   ├── services/api/ ├── hooks/ ├── utils/ ├── types/
│   └── …
├── scripts/fotos.mjs
├── docs/ ├── DESTINOS_choco.md ├── ASSETS.md ├── captura-*.png ├── capturas/
├── DESTINOS.md                 # fuente original (no modificado)
└── originales/…
```

---

## Estructura por módulo (`src/features/<modulo>`)

Cada feature vive en `src/features/<modulo>/` (componentes, hooks, servicio propio, types);
compartido en `src/components`, `src/hooks`, `src/utils`, `src/services`, `src/mocks`,
`src/data`. Módulos actuales: `home`, `intro`, `destinations`, `map`, `pages`,
`destination-network`, `auth`*, `admin`*… (*fases siguientes.) 

## Contribuir

Ver [CONTRIBUTING.md](CONTRIBUTING.md). Progreso por fase en `docs/PROGRESO.md`. 
Fases/prompts en `docs/PROMPTS_FASES.md`. CI + plantilla de PR en `.github/`. 

---

## Cómo se construyó, paso a paso (orden cronológico; `git log` + código)

1. **Fuente de datos `DESTINOS.md`.** MinCIT *Guía Turística Chocó (2011)*; 17 lugares + conexiones
   por verificar; prohibición de fotos/textos. `docs/DESTINOS_choco.md`. → `src/mocks/destinos.ts`
   (fuente única; reseñas propias; sin inventar; OSM coords; `GUIDE_NOTE`/`ROUTES_NOTE`).
2. **Proyecto Vite + React + TypeScript estricto**; `@vitejs/plugin-react`; ESLint + Prettier.
3. **Paleta + tipografía.** `#164B35 #0E352B #6B986C #397F91 #F8F7F1 #E9E4D8 #D5A83F #18352F`;
   Inter/Fraunces/Caveat local; orgánico; accesible.
4. **Layout + header.** `Layout`; **`useHeaderState` top/pill**; logo; nav; móvil; **header consolidado**
   (base→overlay→scrolled→≥992→<992); `--header-h`. `<header>` plain + **no `transform` centering**.
5. **Intro + pantalla de carga.** `IntroSplash`; **SVG animada encima de `Logo.png`**; **2.2s; timer
   único; no eventos CSS; StrictMode-safe; no-`Saltar`; `?intro=1`/`?calibrar=1`.**
6. **Hero con vídeo.** `100svh`; transparente; left; gold “conecta”; `motion`; vídeo optimizado
   **ffmpeg WebM+MP4 720 + póster WebP**; `muted loop autoplay playsInline preload=auto`;
   `play().catch`; no `.pause`; no precachear.
7. **Destinos + modelo de datos.** tarjetas; filtros; modal; `/destinos/:id`; `cardImage`;
   **existencia `import.meta.glob`**; placeholder; `Foto*`.
8. **Mapa con MapLibre + OpenFreeMap.** Liberty; `setWorkerUrl` + worker patcheado; OSM; filtros;
   `flyTo`; `fitBounds`; 3D; offline; no precachear tiles; `?destino`.
9. **Grafo de rutas + algoritmo de ruta.** `d3-force`; `src/utils/graph.ts`; **BFS + Dijkstra**;
   conexiones `referenceConnections` (terrestre/fluvial; `sin dato`; no inventar; no costos).
10. **PWA.** `vite-plugin-pwa`; manifiesto; SW; `autoUpdate`+`skipWaiting`+`clientsClaim`; offline;
    `/offline`; no precachear vídeo/API; **no SW en dev**.
11. **Fotos + créditos.** Wikimedia CC + propias; `npm run fotos`; `src/data/creditos-fotos.json`;
    `/creditos`; `CREDITS.md`; no MinCIT; no duplicados. `originales/`.
12. **Rutas extra.** `/creditos`, `/offline`, `/inicio`,`/inico`, `/mapa-turistico?destino=`,
    `/destinos/:id`, 404. scroll-top.
13. **Limpieza.** `.gitignore`; knip; eliminar no usados; `README`.

### Decisiones de diseño y problemas resueltos
- **Loader con StrictMode.** No `startedRef` que cancele timers; `clearTimers` + **timer único
  independiente de `animationend`** + `setPhase('done')` + `try/catch`; reduce-motion; `matchMedia`
  cross-browser. **(Sin `motion.header`.)**
- **Header + `motion.header`.** `motion` escribe `transform` inline → **centrar con `left:0;right:0;
  margin-inline:auto`, no `translateX(-50%)`**; `<header>` plain. `data-state`.
- **`quibdo` duplicado** React `key`; `hasPhoto` desync → **existencia `import.meta.glob`.**
- **Pill móvil.** `nav-toggle` dentro; safe-area; fullscreen.
- **Mapa.** `maplibre` worker `setWorkerUrl` + shared; no precachear mosaicos; `networkidle`.
- **SW.** `autoUpdate`; dev sin SW; no cachear vídeo/API; no versión vieja.

---

## Datos y aviso legal

- **Fuente:** **Ministerio de Comercio, Industria y Turismo, “Guía Turística Chocó” (2011)**, cap.
  “San Francisco de Quibdó”. `DESTINOS.md`. 
- **Aviso `Datos de una guía de 2011, por verificar`.** Distancias/tiempos/conexión **La Troje**
  ambigua; `sin dato`; **no se inventa**; ubicaciones no confirmadas `Ubicación…por verificar`;
  conexiones **ilustrativas/referencia**; **no siguen el trazado real**; **no se usan fotos ni textos
  de la guía**; **sin costos**. Reseñas resumidas con palabras propias. 
- Coordenadas **OpenStreetMap**; por verificar. 

## Cómo agregar una foto de destino (2 pasos)

1. Pon tu foto como **`public/destinos/<id>/cover.jpg`** (o `.jpeg`/`.png`). 
2. **`npm run fotos`.** Genera `cover.webp`; original a `originales/destinos/<id>/`. 
   **Etiqueta `Foto` + crédito `Foto: Dairon Orejuela`.** Para eso, añade en
   `src/data/creditos-fotos.json`: `"<id>": { "autor": "Foto: Dairon Orejuela", "licencia": "propia",
   "tipo": "propia" }`. Sin entrada → `Foto referencial` + aviso en consola dev. 

## Créditos y licencias

- **Mapa:** `maplibre-gl`, **OpenFreeMap** (estilo Liberty), **© OpenStreetMap contributors**;
  atribución visible. OSM/OpenFreeMap. 
- **Fotos:** Wikimedia Commons **(CC BY / CC BY-SA / CC0 / dominio público)** + **propias
  (Dairon Orejuela)**; **no MinCIT**. **Autor + licencia + URL** en `public/images/CREDITS.md` +
  `src/data/creditos-fotos.json` + `/creditos`. Ilustraciones propias. 
- **Logotipo original `public/Logo.png`** intacto; copias derivadas `logo-nombre*`. 
- **Librerías:** React, Vite, TypeScript, Bootstrap, react-router, motion, lucide-react, d3-force,
  maplibre-gl, vite-plugin-pwa, fontsource. *(No se declara licencia de software.)* 

## Despliegue

- **`npm run build`** → `dist/`. PWA `scope`/`start_url` `/`. 
- **GitHub Pages (pendiente/verificable):** servir `dist/`; **`base`** en `vite.config.ts`
  (`base: '/<repo>/'`); **SPA fallback a `index.html`** (para rutas `/destinos`,`/mapa-turistico`,
  `/rutas`,`/creditos`); SW `navigateFallback`; `scope`; `start_url` con `base`; **HTTPS** (PWA);
  `404.html`→`index.html`. **No precachear vídeo/API.** *(No se ha desplegado; no se afirma.)* 

# Q-Conect
