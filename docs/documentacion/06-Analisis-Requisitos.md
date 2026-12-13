# ANÁLISIS Y REQUISITOS

## Actores

**Visitante** consulta contenido público. **Usuario** (`usuario`, “Usuario”) consulta destinos, mapa, rutas, `/analisis`, perfil; tiene tres permisos iniciales. **Gestor de conectividad** (`gestor_conectividad`, “Gestor de conectividad”) administra recursos concedidos; **Superadministrador** (`superadministrador`) administra usuarios, roles, permisos, catálogos, sistema y auditoría. No existe rol `administrador`. No se inventa una jerarquía distinta.

## Roles y permisos iniciales

Fuente `src/features/admin/superadminMock.ts`. `Rol`, `Permiso`. `ProtectedRoute`. 

- **Usuario.** `profile.edit`, `nodes.view`, `connections.view`. 
- **Gestor.** `nodes.view`, `nodes.manage`, `nodes.archive`, `connections.view`, `connections.manage`, `connections.archive`, `sources.view`, `sources.manage`, `verifications.view`, `verifications.manage`, `profile.edit`, `audit.read`, `system.manage`, `roles.manage`, `permissions.manage`. 
- **Superadministrador.** todos los dieciséis. 

| Permiso | Grupo | Usuario | Gestor | Superadministrador |
|---|---|---|---|---|
| `nodes.view` | nodos | Sí | Sí | Sí |
| `nodes.manage` | nodos | No | Sí | Sí |
| `nodes.archive` | nodos | No | Sí | Sí |
| `connections.view` | conexiones | Sí | Sí | Sí |
| `connections.manage` | conexiones | No | Sí | Sí |
| `connections.archive` | conexiones | No | Sí | Sí |
| `sources.view` | fuentes | No | Sí | Sí |
| `sources.manage` | fuentes | No | Sí | Sí |
| `verifications.view` | verificaciones | No | Sí | Sí |
| `verifications.manage` | verificaciones | No | Sí | Sí |
| `profile.edit` | perfil | Sí | Sí | Sí |
| `users.manage` | usuarios | No | No | Sí |
| `roles.manage` | sistema | No | Sí | Sí |
| `permissions.manage` | sistema | No | Sí | Sí |
| `system.manage` | sistema | No | Sí | Sí |
| `audit.read` | auditoría | No | Sí | Sí |

Totales iniciales: **Usuario 3; Gestor 15; Superadministrador 16**. Permisos no listados no se conceden. 

### Protecciones

- Superadministrador no se puede editar. 
- No auto-desactivar. 
- No autoquitarse rol. 

## Requisitos funcionales

| Identificador | Requisito |
|---|---|
| RF-01 | `/`, `/inicio`, `/inico`, `/destinos`, `/destinos/:id`, `/mapa-turistico`, `/rutas`, `/creditos`, `/offline`, `/analisis`, `/sesion-caducada`, `/sin-permiso`, `*`. |
| RF-02 | `/registro`, `/iniciar-sesion`, `/olvide-contrasena`, `/reset-password`, `/restablecer-contrasena`, `/verify-email`, `/verificar-correo`, `/perfil`. |
| RF-03 | Registro `nombre`, `apellido`, `correo`, `contraseña`, `confirmarContraseña`. Rol `usuario`. |
| RF-04 | `contraseña`. `min(8).max(128)`. `correo`. No crear cuenta en superadmin. No cambiar correo. |
| RF-05 | `iniciarSesion`, `registrar`, `cerrarSesion`, `solicitarRecuperacion`, `restablecerContrasena`, `reenviarVerificacion`, `obtenerSesion`, `actualizarPerfil`, `cambiarContrasena`. |
| RF-06 | `session`. `token`. `30*60*1000`. `SesionCaducada`. `Volver`. `__simularCaducidad`. |
| RF-07 | `session`. `localStorage`. `qc-session-token`. `qc-session-started`. No contraseñas. |
| RF-08 | `Destination`. `17`. `id`, `nombre`, `tipoNodo`, `categoria`, `municipio`, `departamento`, `coordenadas`, `descripcion`, `estadoVerificacion`, `fuente`, `fotos`. |
| RF-09 | `tipoNodo`. `municipio`, `atractivo`, `comunidad`, `punto_referencia`. |
| RF-10 | `categoria`. `natural`, `cultural`, `historica`, `recreativa`. No `Rutas`, no `Experiencias`. |
| RF-11 | `estado`. `pendiente`, `en_revisión`, `verificado`, `requiere_actualizacion`. Datos guía 2011 pendiente. |
| RF-12 | `fuente`. `fuentes`. No inventar. |
| RF-13 | `fotos`. `JPEG`, `PNG`, `WebP`. `5 MB`. `Foto`. `principal`. `descripcion`. `Formato no permitido`. `Supera 5 MB`. |
| RF-14 | `Imagen ilustrativa`. `Foto`. `Foto referencial`. `Foto próximamente`. |
| RF-15 | `/destinos`. `query`. `categoria`. `municipio`. `tipo`. |
| RF-16 | `/destinos`. `DestinoOverlay`. `municipio`. `verificacion`. `Foto`. |
| RF-17 | `/destinos/:id`. `DestinoGallery`. `CompartirDestino`. `ReportarDatoIncorrecto`. `Pronto disponible`. |
| RF-18 | `CompartirDestino`. `navigator.share`. `clipboard`. `url`. `message`. |
| RF-19 | `ReportarDatoIncorrecto`. `form`. `validation`. `Pronto`. no backend. |
| RF-20 | `DestinoGallery`. `open`. `Escape`. `focus`. `Arrow`. `swipe`. `max`. `close`. |
| RF-21 | `Map`. `search`. `category`. `municipio`. `marker`. `popup`. `fitBounds`. `flyTo`. `3D`. `offline`. `coordenadas`. `Ubicación`. `Guide`. |
| RF-22 | `Mapa`. `destino`. `query`. `category`. `municipio`. `count`. `Sin`. `Carga`. `error`. |
| RF-23 | `Rutas`. `origen`. `destino`. `criterio`. `medio`. `url`. `invertir`. `loading`. `error`. `empty`. |
| RF-24 | `distancia`. `tiempo`. `costo`. `medio`. `condiciones`. `disponibilidad`. `Sin`. `3`. `DIRECTED`. `UNDIRECTED`. |
| RF-25 | `Análisis`. `nodes`. `edges`. `grado`. `connected`. `components`. `cycles`. `euler`. `sort`. `page`. no. |
| RF-26 | `RF`. `page`. `loading`. `empty`. `error`. `responsive`. `a11y`. |
| RF-27 | Panel gestor `nodes`. `create`. `edit`. `archive`. `fotos`. `fuentes`. `verificacion`. `audit`. no `restore`. |
| RF-28 | Panel super `users`. `activar`. `desactivar`. `rol`. `confirm`. no `create`. no `email`. |
| RF-29 | Super roles. `matrix`. `groups`. `checked`. `disabled`. `super`. `user`. `gestor`. `system`. `audit`. |
| RF-30 | Super catalogs. `categorias`. `medios`. `estados`. `fuentes`. `departamentos`. `municipios`. `create`. `edit`. `municipio`. `departamento`. |
| RF-31 | Audit. `filters`. `user`. `action`. `date`. `page`. `detail`. `events`. `conditions`. |
| RF-32 | Chatbot. `Mock`. `session`. `message`. `suggestion`. `error`. `reset`. `max`. `a11y`. `link`. `offline`. no `IA`. |
| RF-33 | PWA. `offline`. `manifest`. `sw`. `update`. no `video`. no `api`. no `personal`. |
| RF-34 | Accessibility. `keyboard`. `focus`. `Escape`. `aria`. `labels`. `contrast`. `motion`. `responsive`. `lang`. |

## Casos de uso principales

- **CU-01 Consultar destino.** Visitante busca/filtra `/destinos`, abre `DestinoOverlay` o `/destinos/:id`, consulta `fuente`,`verificación`,`foto`,`condiciones`. 
- **CU-02 Consultar mapa.** Usuario filtra `categoria`,`municipio`,`query`; abre marcador; recibe `Ubicación aproximada`; excluye nodos sin coordenadas; `/mapa-turistico?destino=`. 
- **CU-03 Calcular ruta.** Usuario inicia sesión; elige `origen`,`destino`,`criterio`,`medio`; recibe hasta tres `RouteCandidate`; inspecciona `distancia`,`tiempo`,`costo`,`condiciones`,`disponibilidad`,`Sin`. 
- **CU-04 Analizar red.** Usuario consulta `grado`,`connected`,`components`,`SimpleCycle`,`Euler`, `highlight`. 
- **CU-05 Foto.** Usuario abre galería, amplía por teclado/touch, cierra, restaura foco; comparte enlace; reporta dato. 
- **CU-06 Registro e inicio.** Registro `nombre`,`apellido`,`correo`,`contraseña`; `rol`; login; `session`. 
- **CU-07 Perfil.** Usuario edita `nombre`,`apellido`, cambia contraseña, cierra sesión. 
- **CU-08 Sesión.** Usuario recibe `Tu sesión caducó`, vuelve a iniciar; no se conservan contraseñas. 
- **CU-09 Gestor nodos.** `nodes.manage`; buscar/filtrar/crear/editar/archivar; archivados lectura; no reactivar. 
- **CU-10 Gestor conexiones.** `connections.manage`; `DIRECTED`,`UNDIRECTED`,`opciones`,`medio`,`distancia`,`tiempo`,`costo`,`disponibilidad`,`condiciones`; duplicado; self. 
- **CU-11 Gestor fuentes/verificaciones.** `sources.manage`,`verifications.manage`; `Fuente`,`Verificacion`,`TipoFuente`,`estado`. 
- **CU-12 Super usuarios.** `users.manage`; `rol`,`habilitado`,`correoVerificado`,`detalle`,`confirm`. 
- **CU-13 Super roles.** `roles.manage`,`permissions.manage`. 
- **CU-14 Super catálogos.** `system.manage`. 
- **CU-15 Auditoría.** `audit.read`. 

## Requisitos no funcionales

| Identificador | Requisito |
|---|---|
| RNF-01 | Interfaz española con tildes y signos ¿ ¡ cuando corresponda; comentarios código cortos en español. |
| RNF-02 | Accesibilidad teclado, foco visible, `aria`, labels, `role`, `aria-live`, `Escape`, focus restore, contraste, lectura; no requiere solo ratón. |
| RNF-03 | Responsive `390`, `1024`, `1280`, `1920`; verificación proyecto `390`,`1024`,`1280`; sin overflow horizontal; tablas adaptativas; `100dvh` mapa; `safe-area`. |
| RNF-04 | `prefers-reduced-motion`; animación no indispensable; no exigir movimiento; `reduced`. |
| RNF-05 | TypeScript `strict`; `npm run typecheck`; `npm run lint`; `npm run build`. |
| RNF-06 | PWA `manifest`, service worker, offline seleccionado; no precachear vídeo/API/personales; no datos remotos. |


| RNF-07 | Falta de dato `null`; `Sin dato registrado`. |
| RNF-08 | No afirmar datos reales, pruebas no ejecutadas, métricas de rendimiento ni resultados con usuarios. |
| RNF-09 | No contraseñas, claves ni `.env` en repo; no `.env` commit; no `localStorage` contraseña; `session` simulado; validación server-side futura. |
| RNF-10 | Servicios inyectables; tipos reutilizables; no `backend`; no `deps`; no `src`; no `maplibre`. |
| RNF-11 | Node 20.19+/22.12+, recomendado Node24; navegadores actuales; mapa requiere WebGL2 + remoto. |
| RNF-12 | Lazy `React.lazy`, `Suspense`, `dynamic`, assets optimizados; **no** medición `Lighthouse`. |
