# Diagnóstico de integración frontend + backend — Q-Conecta

Fecha: 11 de diciembre de 2026. Estado: **diagnóstico y plan**. Las etapas 1 y 2 (HTTP,
autenticación, sesión y perfil) ya están implementadas: ver
`docs/integracion-etapa1-autenticacion.md`. El inventario de servicios pendientes está en
`docs/integracion-etapa2-inventario-servicios.md`. Las secciones 3 y 4 describen el estado
**anterior** a la etapa 1.
Fuentes: código de `conectividad-turistica-frontend` y `conectividad-turistica-backend`
(esquema OpenAPI generado por la propia aplicación) y lecturas contra la base real.

## 1. Estado previo: optimización de rendimiento

La comparación de rendimiento **sí terminó**: dos rondas intercaladas antes/después en la
misma ventana de tiempo, sobre Supabase (Session Pooler `sa-east-1`).

| Medida | Antes | Después |
|---|---|---|
| Consultas SQL nodes / destinations / connections | 3 / 4 / 6 | 2 / 3 / 3 |
| Total por endpoint, pool caliente (ms) | 1333 / 1550 / 2000 | 1130 / 1310 / 1380 |
| Carga del mapa tras arrancar el backend | 7,4–8,8 s (abre 2–3 conexiones) | 4,1–4,4 s (no abre conexiones) |
| Panel del mapa visible | 5,4–5,9 s | 2,6–2,7 s |

Las respuestas de la API son idénticas antes y después en los 12 casos comparados
(listados, paginación con `offset`, filtros y detalle).

Verificación de esta entrega, solo lectura y sin carga:

- Backend en ejecución (`uvicorn`, puerto 8000) con 3 conexiones calentadas en el pool.
- `GET /api/v1/health/ready` → 200, con base de datos y almacenamiento disponibles.
- `municipalities`, `tourist-destinations` y `connections` → 200 con datos reales: 31
  municipios, 13 destinos y 10 conexiones.

**Pendiente:** abrir una conexión física con el pooler sigue costando entre 2 y 4 s, y
cada viaje de red entre 150 y 200 ms. La red local fue inestable durante las mediciones.

## 2. Inventario del backend

El backend expone 111 operaciones bajo `/api/v1`.

- **Lectura pública:** territorio, nodos, destinos, conexiones, fotografías, evidencias,
  fuentes y catálogos.
- **Requieren token:** escritura, verificaciones, rutas, análisis del grafo, perfil y
  administración.

### Autenticación

| Aspecto | Diseño actual del backend |
|---|---|
| Inicio de sesión | `POST /auth/login` `{email, password}` → `{access_token, token_type: "bearer", expires_in}` |
| Transmisión | Cabecera `Authorization: Bearer <token>`. No usa cookies (`credentials: omit` es compatible). |
| Vigencia | `ACCESS_TOKEN_EXPIRE_MINUTES`, 30 por defecto. **No hay refresh token ni endpoint de cierre de sesión**: el token sigue siendo válido hasta su vencimiento. |
| Usuario | `GET /auth/me` y `GET /profile` → `{id, first_name, last_name, email, role, permissions[]}` |
| Registro | `POST /auth/register`, rol fijo `usuario` (`PUBLIC_REGISTRATION_ROLE`). Contraseña de 8 a 128 caracteres. Limitado por tasa. |
| Verificación | `POST /auth/verify-email` `{token}`, más `POST /auth/resend-verification`. Enlace: `FRONTEND_BASE_URL` + `/verify-email?token=`. |
| Recuperación | `POST /auth/forgot-password` (202) y `POST /auth/reset-password` `{token, new_password}`. Enlace: `/reset-password?token=`. |
| Correo verificado | `REQUIRE_VERIFIED_EMAIL_FOR_PROTECTED_FEATURES` (hoy `false`) controla rutas y análisis. |

### Roles y permisos

Los códigos reales del backend son:

- `destinations.read`, `connections.read`, `profile.manage`;
- `nodes.create|update|delete`, `destinations.create|update|delete`;
- `connections.create|update|delete`;
- `media.manage`, `sources.manage`, `verifications.manage`;
- `users.read|create|update|deactivate`, `roles.manage`, `permissions.manage`;
- `system.manage`, `audit.read`.

Los permisos `users.*`, `roles.manage`, `permissions.manage`, `system.manage` y
`audit.read` pertenecen solo al superadministrador. El backend valida cada operación.

## 3. Inventario del frontend

- **Cliente HTTP** (`src/services/api/httpClient.ts`): centralizado, con tiempo máximo,
  cancelación, validación con zod y errores tipados (`AppError`). **Solo hace GET y sin
  credenciales.** Solo el Mapa Turístico lo usa.
- **Autenticación:**
  - `AuthProvider` instancia `MockAuthService`, con cuentas `@q-conecta.test`, tokens
    `mock-token-*` en `localStorage` y caducidad por inactividad simulada.
  - La interfaz `AuthService` ya está pensada para sustituirse por un adaptador HTTP.
- **Rutas protegidas:** `ProtectedRoute` admite `roles` y `permiso`, pero usa códigos
  simulados que no existen en el backend: `nodes.manage`, `connections.manage` y
  `users.manage`.
- **Datos simulados:**
  - Destinos (`MockDestinosService` y `src/mocks/destinos.ts`, guía de 2011).
  - Detalle de destino y Rutas (`src/utils/graph.ts`, red de referencia).
  - Análisis, Inicio (secciones con el catálogo simulado) y chatbot (`MockChatService`).
  - Paneles `features/admin` (`adminMock`, `superadminMock`).
  - Módulo `features/gestion` (almacén en memoria `store.ts`).
- **Proxy de Vite:** `/api` → `VITE_API_PROXY_TARGET`. Así se evita CORS en desarrollo,
  y `CORS_ALLOWED_ORIGINS` del backend sigue vacío, como es correcto.

## 4. Matriz de integración

Estados: **Real** (consume el backend), **Simulado** (datos de prueba), **Sin pantalla**
(hay endpoint, no hay interfaz) y **Sin endpoint** (hay interfaz, no hay endpoint).

| Módulo | Pantalla frontend | Endpoint backend | Estado actual | Trabajo pendiente |
|---|---|---|---|---|
| Infraestructura | `services/api` | — | Real, solo GET | Añadir POST, PATCH, DELETE y multipart; token Bearer; tratamiento de 401 y 403 |
| Registro | `/registro` | `POST /auth/register` | Simulado | Adaptador HTTP; mapear 409 (correo duplicado), 422 y 429 |
| Inicio de sesión | `/iniciar-sesion` | `POST /auth/login`, `GET /auth/me` | Simulado | Guardar el token según la decisión D1; cargar el usuario; errores 401, 403 y 429 |
| Sesión | `AuthProvider`, `/sesion-caducada` | `expires_in`, 401 | Simulado (inactividad) | Caducidad real por `expires_in` y por 401; quitar la inactividad simulada |
| Cierre de sesión | menú de usuario | — (sin endpoint) | Simulado | Solo en el cliente: borrar el token. El token sigue vigente hasta vencer; se documenta |
| Verificación de correo | `/verify-email` | `POST /auth/verify-email`, `/auth/resend-verification` | Simulado | Leer `?token=`; estados válido, vencido e inválido |
| Recuperación | `/olvide-contrasena`, `/reset-password` | `POST /auth/forgot-password`, `/auth/reset-password` | Simulado | Conectar; respuesta neutra (202). Requiere `FRONTEND_BASE_URL` en el backend |
| Protección de rutas | `ProtectedRoute`, `navigationRoles.ts` | `role`, `permissions[]` de `/auth/me` | Simulado | Reemplazar los códigos simulados por los reales; proteger `/admin/gestion-conectividad` |
| Perfil | `/perfil` | `GET/PATCH /profile`, `POST /profile/change-password` | Simulado | Conectar; mostrar el rol y el estado de verificación |
| Destinos: listado | `/destinos` | `GET /tourist-destinations` (`name`, `category_id`, `municipality_id`, `verification_status_id`), `GET /catalogs/destination-categories`, `GET /municipalities` | Simulado | Servicio HTTP; filtros solo con esos parámetros; el orden se aplica en el cliente |
| Destinos: detalle | `/destinos/:id` | `GET /tourist-destinations/{id}`, `/sources`, `/nodes/{id}/photos` | Simulado (ids del mock) | El `:id` pasa a ser el id real del destino; datos complementarios |
| Fotografías | galería de destino, tarjetas | `GET /nodes/{id}/photos`, `.../content` | Real solo en el mapa | Reutilizar `resolveUrl` y los estados de imagen fallida del mapa |
| Mapa turístico | `/mapa-turistico` | nodos, destinos, conexiones, municipios y categorías | **Real** | Conservar; enlazar «Ver detalles» con `/destinos/:id` real |
| Inicio | `/` (categorías, red, mapa) | mismos listados públicos | Simulado | Decidir si las secciones de Inicio usan datos reales; fuera del alcance mínimo |
| Rutas | `/rutas` | `POST /routes/plan`, `/routes/alternatives` | Simulado (red de referencia) | Requiere sesión; criterios `distance`, `time` y `cost`; mostrar totales incompletos (`has_complete_*`, `legs_without_*`) sin convertirlos en cero |
| Análisis | `/analisis` | `GET /graph-analysis/overview`, `/cycles`, `POST /eulerian-path`, `/eulerian-circuit` | Simulado | Conectar con sesión |
| Gestión: municipios | `gestion/Municipios`, `admin/SuperadminCatalogos` | `GET/POST/PATCH/DELETE /municipalities`, `/departments` | Simulado | El borrado es un archivo; la decisión D2 define la pantalla |
| Gestión: nodos | `gestion/Nodos` | `/nodes` CRUD (sin municipios) | Simulado | Conectar con `nodes.*` |
| Gestión: destinos | `gestion/Destinos`, `admin/AdminDestinos` | `/tourist-destinations` CRUD | Simulado | Conectar con `destinations.*` |
| Gestión: conexiones | `gestion/Conexiones`, `admin/AdminConexiones` | `/connections` más `directions` y `transport-options` | Simulado | Conectar; respetar FORWARD y REVERSE y la direccionalidad |
| Gestión: medios | `gestion/Medios` | `GET/POST/PATCH /catalogs/transport-modes` | Simulado | **Sin endpoint de borrado**: quitar o deshabilitar «Eliminar» |
| Gestión: galería | `gestion/Galeria` | `POST/PATCH/DELETE /nodes/{id}/photos` | Simulado (imágenes de `public/`) | Subida multipart real a Supabase Storage (`media.manage`) |
| Evidencias | sin pantalla en `gestion` | `/connections/{id}/evidences` | Sin pantalla | Valorar si entra en la gestión de conexiones |
| Fuentes | `admin/AdminFuentes` | `/information-sources`, `/tourist-destinations/{id}/sources`, `/connections/{id}/sources` | Simulado | Conectar con `sources.manage` |
| Verificaciones | `gestion/Verificaciones`, `admin/AdminVerificaciones` | `POST/GET .../verifications` de destinos y conexiones | Simulado | Conectar con `verifications.manage` |
| Catálogos | `admin/SuperadminCatalogos` | `/catalogs/*` (GET, POST y PATCH; **sin DELETE**) | Simulado | Conectar; sin borrado |
| Usuarios | `admin/SuperadminUsuarios` | `GET/PATCH /users`, `activate`, `deactivate`, `PATCH /users/{id}/role` | Simulado | Conectar. **No hay `POST /users`** aunque exista el permiso `users.create`: no ofrecer «crear usuario» |
| Roles y permisos | `admin/SuperadminRoles` | `GET /roles`, `/permissions`, `PATCH /roles/{id}/permissions` | Simulado | Conectar |
| Auditoría | `admin/SuperadminAuditoria` | `GET /audit-logs`, `/audit-logs/{id}` | Simulado | Conectar con filtros y paginación |
| Resumen o panel | `admin/AdminResumen`, `gestion/Dashboard` | sin endpoint de estadísticas | Simulado | Calcular con `total` de los listados paginados o retirar cifras sin respaldo |
| Asistente o chatbot | widget global | módulo `territorial_assistant` **no montado** en `api_router` | Simulado | Fuera de esta fase: la etapa G del asistente no está autorizada |

## 5. Endpoints faltantes

Ninguno impide la integración. Las pantallas se ajustan a lo que existe:

- **Cierre de sesión e invalidación de tokens:** no existen; el cierre es local. Revisar
  `app/api/v1/endpoints/auth.py` si se requiere revocación.
- **Refresh token:** no existe. Al vencer el token (30 min), se vuelve a iniciar sesión.
- **`POST /users`:** no existe, aunque esté el permiso `users.create`. Revisar
  `app/api/v1/endpoints/admin_users.py`.
- **`DELETE` de catálogos y departamentos:** no existe. Revisar
  `app/api/v1/endpoints/catalogs.py`.
- **Estadísticas del panel:** no hay un endpoint agregado.
- **Registros de recolección** (`collection_records`): existen en el esquema, sin
  endpoint.

## 6. Riesgos técnicos

1. **Interfaces de administración duplicadas** (D2): `features/admin` (`/panel/...`,
   enlazada desde `navigationRoles.ts`) y `features/gestion` (`/admin/gestion-conectividad`,
   enlazada desde `PanelPage`). Integrar ambas duplicaría el trabajo.
2. **`/admin/gestion-conectividad/*` sin `ProtectedRoute`** en `AppRouter.tsx`, aunque
   `PENDIENTES_BACKEND.md` dice que está protegida. El backend sigue autorizando cada
   escritura, pero la pantalla es visible sin sesión.
3. **Códigos de permiso inexistentes** en las rutas y la navegación: con datos reales,
   esas pantallas quedarían inaccesibles para todos.
4. **Almacenamiento del token** (D1): el backend solo admite el token Bearer. Cualquier
   almacenamiento legible desde JavaScript se expone ante XSS. Una cookie `httpOnly`
   exigiría cambiar el contrato del backend.
5. **Correos no enviados:** `FRONTEND_BASE_URL` estaba vacío en el `.env` del backend.
   Corrección: con ese valor vacío el backend **no envía** los correos de verificación ni
   de recuperación (solo registra el error). Ya se configuró `http://localhost:5173` en el
   `.env` local; en producción debe ser la URL https del frontend.
6. **Operaciones reales sobre Supabase:** probar el registro, la verificación, el cambio
   de contraseña o la administración **crea o modifica registros reales**. Requiere
   autorización explícita, o una base de datos de pruebas separada.
7. **Latencia:** cada solicitud cuesta más de 1 s. Las pantallas necesitan estados de
   carga visibles y no deben encadenar solicitudes innecesarias.
8. **Identificadores de `/destinos/:id`:** hoy son los del catálogo simulado. Los enlaces
   compartidos o guardados dejarán de coincidir.
9. **Inicio, Análisis y Rutas** usan la red de referencia de `utils/graph.ts`. Con datos
   reales (10 conexiones, varias sin tiempo ni costo de regreso) muchas consultas
   devolverán «sin información suficiente».

## 7. Decisiones necesarias

**D1. Almacenamiento del token**

| Opción | Efecto |
|---|---|
| Solo memoria | Más segura ante XSS; se pierde al recargar la página |
| `sessionStorage` (recomendada) | Sobrevive a recargas en la misma pestaña; se borra al cerrarla; legible por JavaScript |
| `localStorage` | Compartida entre pestañas y persistente; mayor exposición |

En todos los casos se descarta el token al vencer `expires_in` o al recibir un 401.

**D2. Interfaz de administración**

| Opción | Efecto |
|---|---|
| A (recomendada) | `features/gestion` para municipios, nodos, destinos, conexiones, medios, galería y verificaciones; `features/admin` solo para superadministración (usuarios, roles, catálogos, auditoría) y fuentes. Las rutas `/panel/gestor/*` redirigen al módulo de gestión |
| B | Conservar `features/admin` y retirar `features/gestion` |
| C | Integrar ambas (duplicación; no recomendada) |

**D3. Pruebas con escritura:** autorizar escrituras de prueba sobre Supabase con cuentas
y registros identificables, o disponer de una base de pruebas.

## 8. Plan por etapas

Cada etapa termina con lint, tsc, pruebas, build y prueba en el navegador.

1. **Infraestructura HTTP**
   - Métodos de escritura y multipart.
   - Inyección del token y tratamiento de 401 y 403 en un solo punto.
   - Pruebas unitarias del cliente.
2. **Autenticación**
   - `HttpAuthService` detrás de la interfaz `AuthService` existente.
   - Sesión según D1 y caducidad real.
   - Códigos de permiso reales en `ProtectedRoute` y en la navegación.
   - Protección de la gestión.
   - Registro, inicio de sesión, verificación, recuperación y cierre de sesión.
3. **Perfil:** consulta, edición y cambio de contraseña.
4. **Destinos**
   - Listado con filtros reales, detalle por id real y fotografías.
   - Estados de carga, vacío, error e información incompleta.
   - «Ver detalles» del mapa hacia `/destinos/:id`.
5. **Mapa:** se conserva; solo el enlace del punto 4 y regresiones.
6. **Rutas y análisis:** `routes/plan` y `alternatives` con sesión; análisis del grafo;
   valores desconocidos explícitos.
7. **Gestión** (según D2), en este orden:
   1. municipios y nodos;
   2. destinos;
   3. conexiones;
   4. medios;
   5. galería;
   6. fuentes;
   7. verificaciones.
8. **Superadministración:** usuarios, roles y permisos, catálogos y auditoría.
9. **Validación integral y mediciones de tiempos**, separando frontend, backend y base de
   datos, más la documentación final.

**Configuración previa en el backend, sin cambiar código:** `FRONTEND_BASE_URL` para los
enlaces de correo. Opcional en desarrollo: `DEVELOPMENT_EMAIL_VERIFICATION_CODE`.
