# Integración real, etapa 2: inventario de servicios del frontend

Estado: **inventario. Destinos ya está conectado** (ver `docs/integracion-etapa2-destinos.md`);
el resto sigue pendiente. Cada uno
se implementará en su etapa, sobre `apiClient` (`src/services/api`), con esquemas zod. Los
endpoints salen del OpenAPI del backend (111 operaciones bajo `/api/v1`). Los permisos son
los que exigen las dependencias del backend.

Convenciones:

- **Público:** GET sin token.
- **Sesión:** cualquier usuario autenticado.
- `nodes.*` significa `nodes.create`, `nodes.update` o `nodes.delete`, según la operación.

## Destinos (`/destinos`, `/destinos/:id`)

**Conectado.** Servicio `destinationsService` (`src/features/destinations/api`), sin pasar
por `DestinosService` (`src/services/destinosService.ts`), que siguen usando Análisis y el
chatbot. Detalle en `docs/integracion-etapa2-destinos.md`.

| Operación | Endpoint | Acceso |
|---|---|---|
| Listado con filtros | `GET /tourist-destinations` (`name`, `category_id`, `municipality_id`, `verification_status_id`, `limit`, `offset`) | Público |
| Detalle | `GET /tourist-destinations/{id}` | Público |
| Fuentes del destino | `GET /tourist-destinations/{id}/sources` | Público |
| Fotografías | `GET /nodes/{node_id}/photos`, `GET .../photos/{photo_id}/content` | Público |
| Conexiones del nodo | `GET /nodes/{node_id}/connections` | Público |
| Filtros | `GET /catalogs/destination-categories`, `GET /municipalities` | Público |

Notas:

- El `:id` de la ruta es el id real del destino; los ids de texto antiguos redirigen a la
  búsqueda por nombre.
- El listado no tiene parámetro de orden: el backend ordena por nombre y el selector de
  orden se sustituyó por el filtro de verificación.
- Fuentes y conexiones del nodo quedan para sus etapas.

## Mapa (`/mapa-turistico`)

Ya está conectado: `territorialMapService.ts` usa `municipalities`, `catalogs/...`,
`nodes`, `tourist-destinations` y `connections`, y se comprobó que sigue cargando.
Solo falta enlazar «Ver detalles» con `/destinos/:id` real.

## Rutas y análisis (`/rutas`, `/analisis`)

Servicio propuesto: `HttpRutasService`.

| Operación | Endpoint | Acceso |
|---|---|---|
| Ruta óptima | `POST /routes/plan` | Sesión |
| Alternativas | `POST /routes/alternatives` | Sesión |
| Resumen del grafo | `GET /graph-analysis/overview` | Sesión |
| Ciclos | `GET /graph-analysis/cycles` | Sesión |
| Camino y circuito euleriano | `POST /graph-analysis/eulerian-path`, `/eulerian-circuit` | Sesión |

Notas:

- **`/rutas` es pública hoy en el frontend, pero el backend exige sesión.** En su etapa
  habrá que protegerla o pedir el inicio de sesión al calcular.
- Si `REQUIRE_VERIFIED_EMAIL_FOR_PROTECTED_FEATURES=true`, también exigirá el correo
  verificado (hoy está en `false`).
- Los totales incompletos (`has_complete_*`, `legs_without_*`) se muestran como
  desconocidos, nunca como cero.

## Perfil (`/perfil`)

**Ya está conectado en la etapa 1:** `GET/PATCH /profile` y `POST /profile/change-password`,
que exigen `profile.manage`.

## Gestión (`/admin/gestion-conectividad/*`, `features/gestion`)

Según D2, abarca el territorio y la conectividad. Hoy usa el almacén en memoria
`data/store.ts`.

| Sección | Endpoints | Permiso en el backend |
|---|---|---|
| Municipios | `GET/POST/PATCH/DELETE /municipalities` | `nodes.*` |
| Nodos | `GET/POST/PATCH/DELETE /nodes` | `nodes.*` |
| Destinos (**conectado**) | `GET/POST/PATCH/DELETE /tourist-destinations`, `GET /nodes/{id}/tourist-destination` | `nodes.*` (no `destinations.*`) |
| Conexiones | `/connections` CRUD, `POST/DELETE .../directions/{direction}`, `POST/PATCH/DELETE .../transport-options/{option_id}` | `connections.*` |
| Galería | `GET/POST/PATCH/DELETE /nodes/{id}/photos` (multipart) — conectado dentro de Destinos; la sección Galería sigue simulada | `nodes.*` (no `media.manage`) |
| Evidencias (sin pantalla) | `/connections/{id}/evidences` CRUD y `.../content` | `connections.update` |
| Verificaciones | `GET/POST /tourist-destinations/{id}/verifications` (conectado dentro de Destinos), `GET/POST /connections/{id}/verifications` | `verifications.manage` |
| Fuentes territoriales | `GET/POST/DELETE /tourist-destinations/{id}/sources`, `/connections/{id}/sources` | `sources.manage` |
| Medios de transporte | `GET/POST/PATCH /catalogs/transport-modes` | **`system.manage`** |
| Panel principal | sin endpoint de estadísticas | — |

Hallazgos que la etapa de gestión debe resolver:

- **Medios:** escribir en `catalogs/transport-modes` exige `system.manage`, que el gestor
  no tiene. Para un gestor, la sección solo puede ser de lectura, o debe pasar a
  `features/admin` (catálogos). Tampoco existe `DELETE`.
- **Duplicación con `features/admin`:** `AdminDestinosPage`, `AdminConexionesPage` y
  `AdminVerificacionesPage` cubren lo mismo que la gestión. Según D2 corresponde a
  `features/gestion`; decidir cuáles se retiran o redirigen. No se eliminó nada en esta
  etapa.
- **Panel principal:** las cifras deben salir del `total` de los listados paginados o
  retirarse.

## Administración (`/panel/superadmin/*`, `features/admin`)

Según D2, abarca los usuarios, los roles, los catálogos, la auditoría y las fuentes
generales. Hoy usa `adminMock.ts` y `superadminMock.ts`.

| Pantalla | Endpoints | Permiso en el backend |
|---|---|---|
| Usuarios | `GET /users`, `GET/PATCH /users/{id}`, `POST .../activate`, `POST .../deactivate`, `PATCH .../role` | `users.read`, `users.update`, `users.deactivate`; el cambio de rol, solo el superadministrador |
| Roles y permisos | `GET /roles`, `GET /roles/{id}`, `GET/PATCH /roles/{id}/permissions`, `GET /permissions` | rol superadministrador |
| Catálogos | `GET/POST/PATCH /catalogs/{destination-categories, information-source-types, node-types, transport-modes, verification-statuses}`, `GET/POST/PATCH /departments` | `system.manage` |
| Auditoría | `GET /audit-logs`, `GET /audit-logs/{id}` | `audit.read` |
| Fuentes generales | `GET/POST/PATCH/DELETE /information-sources`, `GET .../details`, `GET .../relations` | `sources.manage` |

Notas:

- No existe `POST /users`: no se debe ofrecer «crear usuario».
- No existe `DELETE` de catálogos ni de departamentos.

## Fuera de este inventario

- **Inicio:** usa la red de referencia. Se decidirá aparte.
- **Asistente:** el módulo del backend no está montado en `api_router`.
- **Health:** `GET /health`, `/health/ready`; solo para diagnóstico.
