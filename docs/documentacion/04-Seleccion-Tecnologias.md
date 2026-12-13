# SELECCIÓN DE TECNOLOGÍAS

Las siguientes justificaciones son decisiones técnicas fundamentadas en los requisitos, la arquitectura implementada y la documentación oficial. **No afirmamos que el equipo haya comparado o probado formalmente alternativas**, ni que existan benchmarks. Las alternativas son razonables para el mismo problema; no son inferiores universales. Las versiones proceden de `package.json` y `npm ls`. Se trata de una maqueta sin backend, no de una arquitectura productiva optimizada.

## React

**Problema que resuelve.** Construir interfaz por componentes reutilizables, estado local, renderizado declarativo, formularios, rutas, galerías, paneles y grafos; actualizar solo partes de la interfaz cuando cambian datos; integrar hooks como `useMemo`, `useEffect`, `useState`, `useForm`, `useWatch`, contextos y `React.lazy`. Q-Conecta reutiliza `PageLayout`, `PanelLayout`, `ProtectedRoute`, `DestinoGallery`, `DestinoPlaceholder`, componentes `ui`, `DestinoOverlay`, `MapFeature`, `ForceGraph`, `SimpleGraph`, `DestinoForm`, `ConexionForm`, `RutaResultado` o `Ruta`, según módulo. React `19.3.1`.

**Alternativa razonable.** Vue, Svelte, Angular o JavaScript nativo; Vue y Svelte reducen cierta complejidad sintáctica, Angular ofrece una estructura más integrada, JavaScript nativo evita dependencias pero incrementa trabajo de estado, accesibilidad y reutilización. Reacción no se impone por popularidad, sino por ajustar componentes, hooks, React Router, formularios y visualizaciones SVG.

**Razón técnica.** React permite derivar vistas desde `destinos`, `referenceConnections`, resultados `RouteCandidate`, `EulerResult`, `AnalysisEdge`, `AdminDestino`, `AdminConexion`, `AuthUser`, `AuditEvent` y `CatalogItem`, sin mutar la fuente. Separa cálculo puro en `src/utils/graph.ts` de presentación; permite `motion` y SVG; mantiene estados `Cargando`, `EstadoVacio`, `EstadoError`, `Reintentar`, `Guardado de ejemplo`. El proyecto ya tenía React + Vite y las instrucciones prohíben migrar. No se introduce servidor de renderizado.

**Limitaciones.** El rendimiento depende de implementación; no se miden rendimiento ni memoización efectiva; `render` no sustituye accesibilidad; efectos incorrectos pueden producir renderizados repetidos; `react-hooks` aún reporta un warning `AuthProvider`; los paneles son memoria, no concurrencia real; estado local se pierde al recargar; no se afirma interoperabilidad verificada con React Server Components ni con librerías no probadas.

## TypeScript

**Problema que resuelve.** Dar contratos estáticos a nodos, conexiones, `null`, roles, permisos, formularios, eventos, servicios y resultados; evitar mezclar `DIRECTED`,`UNDIRECTED`, `pendiente`,`en_revisión`,`verificado`,`requiere_actualizacion`, `natural`,`cultural`,`historica`,`recreativa`, `terrestre`,`fluvial`,`aéreo`,`no especificado`. `strict`. `Destination`, `Connection`, `ConnectionOption`, `AdminDestino`, `AdminConexion`, `FuenteInfo`, `VerificacionInfo`, `AuthService`, `DestinosService`, `ChatService`, `Paginacion`, `Filtros`, `QConectaError`. `z.infer` conecta Zod con formulario.

**Alternativa razonable.** JavaScript con JSDoc, Flow, o TypeScript sin `strict`; reducen adopción inicial pero ofrecen menos comprobaciones; `any` simplifica prototipos a costa de perder seguridad. `PropTypes` no verifica contratos antes de compilar. Un backend tipado no sustituye tipos frontend.

**Razón técnica.** TypeScript `5.9.3`. Ayuda a refactorizar, expresar `number | null`, uniones discriminadas, `readonly`, mapas, `Record`, catálogos, resultados `WeightedResult`, `RouteCandidate`, `SimpleCycle`, `EulerResult`, `NetworkAnalysis`, y `Rol`, `Permiso`. `tsc -b`. `@types/react`, `@types/react-dom`, `@types/d3-force`, `@types/node`. El proyecto exige TypeScript estricto; no se reduce el `tsconfig`. Los checks `typecheck` + `build`. No se convierten `null` en `0` para satisfacer el compilador.

**Limitaciones.** Los tipos no validan datos externos en runtime; Zod hace validación formulario, pero `MockAuthService` y mocks deben ser validados por backend en integración. No se afirma que todo valor remoto sea confiable porque compile. Existen modelos antiguos en `src/types`, alias `name/nombre`, `category/categoria`, `reseña/descripcion`, `lngLat/coordenadas`, `estadoVerificacion`, migración incompleta. `satisfies` no sustituye pruebas.

## Vite

**Problema que resuelve.** Servir módulos ES en desarrollo, recarga rápida, transformación TSX, gestión de assets, alias, `import.meta`, `import.meta.glob`, builds de producción, code splitting, optimización de dependencias, plugins y PWA. Q-Conecta `vite.config.ts`. `@vitejs/plugin-react`. `index.html`. `public/`. `import.meta.glob('/public/destinos/*/cover.webp')`. `import.meta.env.DEV`. `import.meta.env.PROD`. Lazy `MapView`, `DestinosPage`, `MapaTuristicoPage`, `RutasPage`, `DestinoDetallePage`. Vite `8.4.0`. Build `dist`. 

**Alternativa razonable.** Create React App, webpack, Rollup, esbuild por sí solo, Parcel o Next.js. CRA reduce configuración inicial pero tiene menos control y no es recomendado para iniciar hoy; webpack ofrece flexibilidad a costa de configuración; Next.js añade SSR/routing backend no requerido; Rollup exige ensamblar experiencia dev. Un HTML + navegador no satisface TSX ni build PWA.

**Razón técnica.** Requisitos del repositorio: proyecto Vite + React + TypeScript, no migrar; Node `20.19+ / 22.12+`, probado Node 24; no se instalan plugins extra; `vite-plugin-pwa`, `@vitejs/plugin-react`. Vite proporciona dev `5173`, `preview` `4173`, `dev`,`build`,`preview`. `optimizeDeps`. No se afirma haber comparado velocidad. La PWA se integra como plugin, no framework.

**Limitaciones.** Build no ejecuta por sí solo pruebas; no se afirman métricas; assets públicos no pasan por todas las optimizaciones `public/`; despliegue GitHub Pages necesitaría `base`, SPA fallback, HTTPS y verificación, no implementado; CSP, service worker, caches y offline requieren revisión producción; navegadores modernos.

## Bootstrap

**Problema que resuelve.** Ofrecer reset, grid/flex, formularios, botones, tipografía, utilidades, responsive, componentes base y variables CSS; reducir CSS repetitivo; soportar navegadores con patrones conocidos. Q-Conecta `bootstrap@5.3.9`, **CSS**; `container`, `qc-field`, `btn`, `qc-btn-primary`, `qc-btn-secondary`, `qc-table`, `qc-form`, `qc-card`, `qc-filters`, `qc-toolbar`. `src/assets/styles`, variables proyecto. Bootstrap `responsive`, `focus`, `form`. 

**Alternativa razonable.** Tailwind CSS, Bulma, USWDS, CSS puro o componentes React accesibles. Tailwind maximiza utilidades locales; Bulma simplifica CSS; USWDS enfatiza accesibilidad gubernamental; CSS puro evita dependencias pero aumenta trabajo. Una biblioteca React completa puede solapar componentes `ui`. No se afirma haber comparado.

**Razón técnica.** Bootstrap 5 mantiene conocimiento de clases, responsive, formularios, accesibilidad base; no obliga backend ni JS propio si se usa CSS; el proyecto ya lo incluye. La paleta y estilos propios sobreescriben apariencia para no parecer otra aplicación. **No se añade Bootstrap JS si no se requiere**; componentes `Modal`, `Paginacion`, `Tabla`, `Mobile` propios o existentes. 

**Limitaciones.** Bootstrap no valida reglas académicas ni contraste automáticamente; sus valores pueden sobreescribir variables; no se certifica WCAG; no se carga CDN: dependencia local; no se usan todos sus componentes; los estilos heredados y añadidos requieren revisión visual en dispositivos. Registro says CSS only.

## React Router

**Problema que resuelve.** Asociar URLs a componentes; rutas públicas y protegidas; parámetros `/destinos/:id`; query `/mapa-turistico?destino=`, `/rutas?origen&destino&criterio&medio`; alias; `Navigate`; `Link`; `NavLink`; `useLocation`, `useNavigate`, `useParams`, `useSearchParams`; 404; `ScrollToTop`; `ProtectedRoute roles`,`rol`,`permiso`. `BrowserRouter`. `AppRouter`. `navigation`,`navigationRoles`. `React Router 8.5.3`. 

**Alternativa razonable.** `react-router-dom` antiguo, TanStack Router, Reach Router, Next.js router, `wouter`, o router propio. TanStack Router ofrece tipado avanzado; Next.js requiere framework; `wouter` es ligero; router propio aumenta responsabilidad. React Router es coherente con React + Vite y las rutas existentes.

**Razón técnica.** SPA sin backend; URLs compartibles; enlaces internos; restauración `from`; roles `usuario`, `gestor_conectividad`, `superadministrador`; redirigir `/panel/admin`, `/restablecer-contrasena`, `/verificar-correo`, `/inicio`, `/inico`; mantener página offline. No se usa modo `framework`; se usa componentes `Routes`,`Route`, declarativo. `AnimatePresence`,`motion` no cambian lógica si `prefers-reduced-motion`. 

**Limitaciones.** No hay protección server-side; `ProtectedRoute` es interfaz, no seguridad real; permisos cliente deben repetirse backend; carga directa en producción requiere SPA fallback; rutas lazy requieren `Suspense`; no se verifica enrutamiento en SSR; estado `from` no equivale autorización.

## Progressive Web App (vite-plugin-pwa + Workbox)

**Problema que resuelve.** Instalabilidad, `manifest`, iconos, service worker, precache, actualización, soporte offline básico, `navigateFallback`, runtime cache de imágenes no precacheadas. Q-Conecta `vite-plugin-pwa@2.0.0`. `public/manifest.webmanifest`. `siteConfig`. `registerType:autoUpdate`. `OfflineBanner`,`UpdatePrompt`,`OfflinePage`. `includeAssets`. `globPatterns`. `cleanupOutdatedCaches`. `skipWaiting`. `clientsClaim`. `safe-area`,`prefers-reduced-motion`. 

**Alternativa razonable.** Service worker escrito a mano, `Workbox` directamente, `vite-pwa`, `PWA-Update`, aplicación web simple, o soporte offline por IndexedDB/Cache API selectivo. Workbox reduce boilerplate; PWA-Update añade UI; IndexedDB permite datos offline que no son requeridos; web simple es más sencilla pero no es PWA. No se afirma comparación.

**Razón técnica.** Requisitos explícitos `PWA`, `offline`, `no inventar`, `no precachear vídeo/API`, `no datos personales`. `vite-plugin-pwa` se integra con Vite; `Workbox generateSW`. Precachea app shell + recursos estáticos permitidos; `globIgnores` vídeo; `navigateFallbackDenylist`. No inyecta registro (`injectRegister:false`); registro en `AppProviders`. No se cachea backend. 

**Limitaciones.** Offline no incluye mapa remoto, API, nuevo contenido, vídeo, correo, chatbot externo, verificación real; precache actual puede incluir más recursos que necesita una pantalla; CacheFirst de imágenes no verifica actualización inmediata; service worker no se habilita en dev; no se afirma instalación en navegadores reales ni HTTPS producción; `autoUpdate` no garantiza que usuario vea datos nuevos.

## MapLibre + OpenFreeMap (+ OpenStreetMap)

**Problema que resuelve.** Mapa vectorial interactivo, marcadores, popups, centrar, `fitBounds`, `flyTo`, zoom, navegación, fullscreen, 3D, capas, atribución, estilos sin clave; renderizar solo nodos con coordenadas verificadas o registradas; filtrar por categoría, municipio, nombre; conectar `/mapa-turistico?destino=`. Q-Conecta `maplibre-gl@6.20.0`. `MAP_STYLE_URL`. `public/maplibre-worker-patched.mjs`. `public/maplibre-gl-shared.mjs`. **No** `public/maplibre-*.mjs`. 

**Alternativa razonable.** Leaflet + OSM raster, OpenLayers, Mapbox GL con proveedor, Google Maps, Kepler, SVG propio, mapa estático, o autohospedaje de OpenFreeMap. Leaflet es más simple pero raster; OpenLayers es potente con más complejidad; Mapbox/Google requieren proveedor/clave y condiciones; SVG no escala igual para mapas geográficos; autohospedaje reduce dependencia externa con costo operativo. No se afirma haber comparado.

**Razón técnica.** MapLibre es renderizador vectorial open-source; OpenFreeMap style `liberty`, sin registro ni clave, ofrece teselas basadas en OpenStreetMap; `MapLibre` + `OpenFreeMap` separa cliente y servicio; `OSM` contribuye datos; atribución. `MapView`. `markerLngLat`. `Destination.lngLat`. `[longitud,latitud]`. Sin `lngLat`, no hay marcador; no se inventan coordenadas; `Ubicación aproximada`. Se verifica `webgl2Supported`. `setWorkerUrl`. 

**Limitaciones.** Requiere WebGL2, navegador actual, internet para estilo/mosaicos y CSP adecuada; `navigator.onLine` no garantiza respuesta remota; no hay cobertura universal; no hay verificación de calidad cartográfica; no se afirma SLA de OpenFreeMap; los datos de OpenStreetMap pueden ser incompletos; mapa sin coordenadas no muestra lugar; no se publican fotos no autorizadas. 

## d3-force

**Problema que resuelve.** Simulación física para visualizar un grafo no jerárquico: `forceLink`, `forceManyBody`, `forceCenter`, `forceCollide`, `forceX`, `forceY`, arrastre, reacción, `hover`, `tick`, posiciones SVG, grado, proximidad y distribución. Q-Conecta `d3-force@3.0.1`. `ForceGraph`. `GNode`,`GLink`. Renderizado SVG; `circle-crop`, `<pattern>`, fotos o placeholder; `Quibdó`. `prefers-reduced-motion`. Pausa no visible. **No altera algoritmos `bfsPath`,`dijkstra`,`findRoutes`,`eulerAnalysis`.**

**Alternativa razonable.** `d3-hierarchy`, `cytoscape`, `sigma`, `reagraph`, `visx`, SVG manual, layout circular o `MapLibre`. `d3-hierarchy` solo árboles/agrupaciones; Cytoscape/Sigma añaden APIs; SVG manual aumenta trabajo; mapa geográfico no reemplaza layout estructural; un layout estático reduce animación pero no propiedades del grafo. No se afirma haber evaluado.

**Razón técnica.** `d3-force`. No inventa conexiones; consume `buildAnalysisEdges`/`buildGraph` o datos simulados; no transforma `null`; no confunde posición visual con distancia registrada; no verifica conectividad real; el cálculo de ciclos y Euler se delega al módulo puro. Una simulación de fuerzas no significa menor distancia. `render` no cambia `distanciaKm`,`tiempoMin`,`costoCop`. **No se altera `ForceGraph`.** 

**Limitaciones.** Coste computacional en grafos grandes; resultado no determinista o depende inicialización; `prefers-reduced-motion` reduce animación, no la existencia de layout; sin conexión no cambia datos; arrastre no edita backend; posición `x/y` no es coordenada geográfica; accesibilidad del grafo requiere tabla/lista complementaria. 

## react-hook-form + Zod

**Problema que resuelve.** Estado de formulario, registro, validación, errores por campo, `setError`, `setFocus`, `reset`, `watch`, `useWatch`, `useFieldArray`, envío async; evitar renderizados innecesarios; validar tipos + restricciones; inferir TypeScript. Q-Conecta `react-hook-form@7.93.0`. `zod@4.6.7`. `schemas`. `schemasSuperadmin`. `DestinoForm`. `ConexionForm`. `transportOptionSchema`. `destinoSchema`. `conexionSchema`. `fuenteSchema`. `verificacionSchema`. `loginSchema`. `registroSchema`. `recuperacionSchema`. `restablecerSchema`. `cambiarContrasenaSchema`. `Formulario`. `CampoTexto`. `CampoArea`. `Selector`. `CasillaVerificacion`. `Modal`. 

**Campos reales.** `nombre`,`apellido`,`correo`,`contraseña`,`confirmarContraseña`. `tipoNodo`. `categoria`. `municipio`. `departamento`. `descripcion`. `estadoVerificacion`. `fuente`. `fotos`. `origen`,`destino`. `tipo`. `opcionesIda`. `opcionesVuelta`. `medio`. `distanciaKm`. `tiempoMin`. `costoCop`. `disponibilidad`. `condiciones`. `disponibilidad`. `condiciones`. `Sin dato registrado`. **Contraseña `min(8).max(128)`.** 

**Reglas** `transportOption`. `medio`. `distanciaKm`. `tiempoMin`. `costoCop`. `disponibilidad`. `condiciones`. `distancia`,`tiempo`,`costo`. `null`. No se permite negativos. `maxLength` `disponibilidad`. 

**Alternativa razonable.** `react-hook-form` con Yup/Joi/Ajv, `Formik`, `react-final-form`, `TanStack Form`, validación nativa, `zod-form`. RHF + Zod reduce código; `Yup`. `Ajv`. `TanStack Form`. `HTML5`. No se afirma haber comparado.

**Razón técnica.** react-hook-form mantiene formulario; Zod construye schemas reutilizables, mensajes en español, refinamientos como `contraseña=confirmar`, `origen!=destino`, tipos enum, nullable, `max`. `safeParse`. `parsed.error.issues`. **No se persiste contraseña**, no se imprime, no se usa `localStorage`, no se inventa. El backend futuro revalida independientemente; validación frontend no es permiso. 

**Limitaciones.** Validación frontend no sustituye backend; errores servidor requieren mapeo a `setError`; schemas pueden crecer; restricciones no documentadas no se inventan; `null` no se confunde con `0`.
