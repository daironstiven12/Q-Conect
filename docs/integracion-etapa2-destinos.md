# Integración real, etapa 2: destinos turísticos

Estado: **conectado al backend real**. Las páginas públicas `/destinos` y `/destinos/:id` y
la sección de gestión `/admin/gestion-conectividad/destinos` usan la API FastAPI a través de
`apiClient` (etapa 1). No hay datos simulados en estas pantallas.

## Arquitectura

```
src/features/destinations/api/
  destinationsService.ts   createDestinationsService(http): un único servicio tipado (zod)
  destinationErrors.ts     toUiError(): HttpError → mensaje en español y errores por campo
  destinationView.ts       ayudas de presentación puras (sin dato, coordenadas, portada…)
  useApiQuery.ts           consulta con cancelación (AbortController) y reintento
  index.ts                 destinationsService = createDestinationsService(apiClient)
src/features/gestion/sections/destinos/
  permisosDestinos.ts      permisos reales (/auth/me) → acciones visibles
  shared.ts                usePermisosDestinos, conErrores (→ GestionError), useDebounced
  DestinoForm.tsx          registro y edición
  NodePhotos.tsx           fotografías del nodo (carga, principal, descripción, eliminar)
  VerificacionDestino.tsx  registro de una verificación
  EstadoApiBadge.tsx       estado de verificación con el nombre del catálogo
```

- No hay un segundo cliente HTTP: el servicio recibe `apiClient` y usa sus `get`, `send`,
  `resolveUrl`. El token, el 401 y los tiempos de espera son los de la etapa 1.
- Los esquemas del destino, del nodo y de las fotos son los del mapa
  (`territorial-map/api/schemas.ts`): un único contrato para ambas pantallas.
- Filtros y página viven en la URL (`?q=&categoria=&municipio=&verificacion=&pagina=`), así
  un enlace reproduce la búsqueda.

## Endpoints conectados

| Operación | Endpoint | Acceso |
|---|---|---|
| Listado paginado y filtrado | `GET /tourist-destinations?name&category_id&municipality_id&verification_status_id&limit&offset` | Público |
| Detalle | `GET /tourist-destinations/{id}` | Público |
| Registro | `POST /tourist-destinations` (`node_id`, `category_id`, `description`, `additional_observations`) | `nodes.create` |
| Edición | `PATCH /tourist-destinations/{id}` (solo `category_id`, `description`, `additional_observations`) | `nodes.update` |
| Archivado lógico | `DELETE /tourist-destinations/{id}` (204) | `nodes.delete` |
| Categorías | `GET /catalogs/destination-categories` | Público |
| Estados de verificación | `GET /catalogs/verification-statuses` | Público |
| Municipios (filtro) | `GET /municipalities` | Público |
| Nodos (registro) | `GET /nodes` | Público |
| Fotos: listar / ver | `GET /nodes/{id}/photos`, `GET …/photos/{photo_id}/content` | Público |
| Fotos: subir | `POST /nodes/{id}/photos` (multipart: `file`, `description`, `is_primary`) | `nodes.create` |
| Fotos: descripción o principal | `PATCH /nodes/{id}/photos/{photo_id}` | `nodes.update` |
| Fotos: eliminar | `DELETE /nodes/{id}/photos/{photo_id}` | `nodes.delete` |
| Verificaciones: historial / registro | `GET/POST /tourist-destinations/{id}/verifications` | `verifications.manage` |

## Comportamiento

- **Datos nulos:** se muestran como «Sin dato registrado», «Sin coordenadas registradas» o
  «Sin fotografía registrada»; nunca como 0 ni con valores inventados.
- **Municipio:** si el nodo es de tipo municipio y la API no trae `municipality`, se muestra
  el nombre del propio nodo (caso Nuquí).
- **Departamento:** sale de `GET /municipalities` (`department.name` del municipio del nodo),
  en la ventana de detalle y en la ficha completa. Si el catálogo no cargó, la fila se omite.
- **Orden:** el backend ordena por nombre del nodo (`order_by(Node.name, id)`); la página lo
  indica junto al número de resultados («· por nombre (A–Z)»). No hay otro orden.
- **Registro:** se elige un nodo existente; los que ya tienen perfil activo aparecen
  deshabilitados. No se crean nodos. El estado inicial lo fija el backend («Pendiente»).
- **Edición:** el nodo es fijo y el PATCH envía solo los campos que cambiaron; un texto
  vaciado se envía como `null`.
- **Archivado:** pide confirmación, avisa de que el backend no permite reactivarlo y
  recarga el listado. Si el servidor rechaza, nada cambia en la pantalla.
- **Fotos:** la principal va primero; si una imagen no carga se muestra un aviso en su
  lugar. El formato se comprueba antes de enviar (además del servidor); el tamaño lo decide
  solo el servidor y su mensaje se muestra tal cual. Al elegir otro archivo se borra el error
  anterior.
- **Errores:** 400/403/404/409/413/415/429 muestran el mensaje del backend; 422 marca los
  campos; red, tiempo de espera y 5xx usan un texto fijo; un 401 cierra la sesión y lleva a
  «Tu sesión caducó».
- **Búsqueda en gestión:** espera a que termine la pausa de escritura (350 ms) y lanza una
  sola consulta.

## Permisos aplicados

| Rol | Ver | Registrar | Editar | Archivar | Fotos | Verificaciones |
|---|---|---|---|---|---|---|
| Sin sesión | Sí (páginas públicas) | — | — | — | Solo ver | — |
| `usuario` | Sí (páginas públicas); gestión → `/sin-permiso` | — | — | — | Solo ver | — |
| `gestor_conectividad` | Sí | Sí | Sí | Sí | Sí | Sí |
| `superadministrador` | Sí | Sí | Sí | Sí | Sí | Sí |

La interfaz decide con los permisos de `/auth/me`, no con el rol: `nodes.create`,
`nodes.update`, `nodes.delete` y `verifications.manage`. El backend sigue siendo la
autoridad y responde 403 aunque se llame a la API directamente.

## Rutas y enlaces anteriores

- `/panel/gestor/destinos` → `/admin/gestion-conectividad/destinos` (`<Navigate replace>`). El
  destino conserva su `ProtectedRoute` (`gestionConectividad`) y no redirige de vuelta, así que
  no hay ciclos. Comprobado: sin sesión → inicio de sesión; `usuario` → `/sin-permiso`;
  gestor → gestión de destinos.
- **Enlaces `/destinos/<texto>`** (Análisis y el asistente usan los ids del catálogo local
  `src/mocks/destinos.ts`):
  1. Un id numérico se trata como id real (`GET /tourist-destinations/{id}`).
  2. Un texto se busca en el catálogo local; si no existe → «Destino no encontrado».
  3. Su nombre se compara con todos los destinos reales con `normalizeName` (sin tildes, sin
     mayúsculas, espacios simples). Solo si hay **una** coincidencia **exacta** se abre esa
     ficha (`uniqueByName`).
  4. Si no hay coincidencia exacta y única (parcial, repetida o ninguna) se abre
     `/destinos?q=<nombre>` con el aviso: «El enlace que seguiste usa un identificador anterior
     y no corresponde a un único destino registrado…». El aviso desaparece al cambiar la
     búsqueda.
  Ejemplos comprobados: `tutunendo` → ficha de Tutunendo; `catedral-san-francisco-de-asis` →
  ficha de la catedral; `rio-atrato` → búsqueda (solo «Malecón del Río Atrato» contiene el
  nombre: no se abre); `mercado-publico` → búsqueda sin resultados con aviso.
- **Pendiente:** Análisis y el asistente deben pasar a enlazar con el id real del destino
  (`/destinos/<id>`) cuando se integren sus módulos. Entonces se podrá retirar este puente;
  hasta entonces se mantiene.

## Funcionalidades retiradas: revisión

Ninguna se sustituyó por otra. El filtro de estado de verificación es un filtro pedido en esta
etapa (parámetro `verification_status_id`), no un reemplazo del orden.

| Funcionalidad | Qué hacía antes (datos simulados) | Qué necesitaría | ¿Lo permite el backend actual? | ¿Se conserva sin inventar contratos? | Decisión |
|---|---|---|---|---|---|
| Ordenamiento | `/destinos`: «Orden de la guía», «Nombre A-Z», «Nombre Z-A», «Ubicados en el mapa primero». Gestión: columnas ordenables. | Parámetro de orden en `GET /tourist-destinations` (campo y sentido). | No: sin parámetro; orden fijo por nombre A–Z. | Solo el orden A–Z, que es el del servidor: se indica junto al recuento. Ordenar en el cliente solo ordenaría la página visible (falso con paginación). | Pendiente de backend (etapa posterior). |
| Filtro de foto principal | Gestión: «Con / sin foto principal». | Parámetro tipo `has_primary_photo`. | No. | No: filtrar en el cliente solo filtraría la página visible y el total sería falso. | Pendiente de backend. |
| Consulta de archivados | Gestión: filtro «Archivados». | Parámetro para incluir archivados en el listado o detalle. | No: listado y detalle devuelven solo activos (`archived_at IS NULL`). | No. | Pendiente de backend. |
| Reactivación | Gestión: «Activar» un destino archivado. | Endpoint de reactivación. | No existe; además el backend impide otro perfil sobre el mismo nodo (409). | No. | Pendiente de backend. El diálogo de archivado lo advierte. |
| Eliminación | Gestión: borrado físico (si no tenía verificaciones). | `DELETE` físico. | No: `DELETE` es archivado lógico. | No. Se conserva el archivado lógico. | Retirada por diseño del backend; decidir si se quiere. |
| Reordenamiento de fotos | Gestión: subir/bajar cada foto. | Campo de orden en `NodePhoto` y su `PATCH`. | No: solo `is_primary`. | Solo «principal» (va primero). | Pendiente de backend. |
| Minimapa | Ventana de detalle con un minimapa de la ubicación. | Coordenadas del nodo (ya disponibles) y un mapa. | Sí (los datos). | Sí, pero el minimapa anterior usaba el mapa simulado; reutilizar el mapa real exige tocar el módulo del mapa, que esta etapa no puede modificar. Se ofrece «Ver en el mapa» (`?nodo=`). | Etapa posterior (con aprobación para tocar el mapa). |
| Información de fuentes | Fila «Fuente» con la fuente de la guía. | `GET /tourist-destinations/{id}/sources` (público). | Sí. | Sí: endpoint y esquema (`InformationSourceResponse`) existen. No se integró porque es otro recurso que el inventario asigna a la etapa de fuentes. | Etapa de fuentes (o aquí, si se aprueba). |
| Departamento | Fila «Departamento». | Departamento del municipio del nodo. | Sí: `GET /municipalities` incluye `department`. | Sí. | **Restituida** en la ventana de detalle y en la ficha completa. |

## Error 413 y proxy de Vite

**Causa.** El backend tiene dos controles de tamaño:

1. `RequestBodyLimitMiddleware`: si `Content-Length` supera `PHOTO_MAX_SIZE_BYTES` + 64 KiB
   (margen multipart), responde 413 «La solicitud supera el tamaño máximo permitido.» **sin
   leer el cuerpo** y con `Connection: close`.
2. El servicio de imágenes: si el archivo supera `PHOTO_MAX_SIZE_BYTES` sin pasar el margen,
   lee el cuerpo y responde 413 «La fotografía supera el tamaño máximo permitido.».

El caso 2 siempre llegaba bien. En el caso 1, el proxy de Vite (http-proxy, el mismo en
`vite` y `vite preview`) seguía escribiendo el archivo sobre la conexión que el backend ya
había cerrado: `write ECONNRESET`. El cierre con datos sin leer produce un reset TCP que
descarta la respuesta, y el manejador de errores del proxy de Vite responde `502` vacío. El
backend registraba 413 cada vez; el cliente recibía 502.

**Solución (solo `vite.config.ts`, sin tocar el backend).** Para las cargas
`multipart/form-data`, el proxy envía primero las cabeceras con `Expect: 100-continue` y
retiene el cuerpo. uvicorn responde «100 Continue» cuando la aplicación empieza a leer; solo
entonces se envía el archivo. Si el backend contesta directamente (413), el cuerpo no se envía
y la respuesta llega intacta. No se cambian límites, almacenamiento ni contrato, y el frontend
no conoce el límite.

**Comprobado contra el backend aislado:**

| Prueba | Antes | Después |
|---|---|---|
| 6 MB, 8 MB (×5), 20 MB por el proxy | 502 | 413 «La solicitud supera…» |
| 5 MB + 10 KB por el proxy | 413 | 413 «La fotografía supera…» |
| BMP / JPEG falso | 415 | 415 |
| Imagen válida | 201 | 201 |
| `vite preview` (6 MB) | — | 413 |
| Navegador directo al backend con CORS (6–50 MB, sin proxy) | 413 | 413 |

El formulario muestra el mensaje del backend en cada caso.

**Producción:** si el frontend llama al backend directamente (`VITE_API_URL`), el navegador ya
recibe el 413. Si se pone un proxy inverso delante, hay que comprobar que no convierta en 502
una respuesta temprana (o que reenvíe `Expect: 100-continue`).

## Validación previa del tamaño de las fotos

No se implementa. Un límite escrito en el frontend (constante o variable `VITE_`) quedaría
desincronizado de `PHOTO_MAX_SIZE_BYTES` en cuanto cambie la configuración del servidor. Para
validar antes de enviar sin desincronización, el valor tendría que salir del backend (p. ej.
en un endpoint de configuración pública o en la respuesta de error), lo que requiere un cambio
de contrato que esta etapa no hace. Con la corrección del proxy, el usuario recibe el mensaje
del servidor sin subir el archivo completo cuando el `Content-Length` excede el límite.

## Pruebas

**Unitarias** (`npm test`, 83 en total, 26 de esta etapa):

- `destinationsService.test.ts`: filtros y paginación en la URL; detalle con nulos;
  catálogos; respuesta con otra estructura rechazada; registro sin estado; errores 400/409
  del registro; 422 por campo; PATCH solo con campos admitidos; DELETE; 404 y 403 sin cerrar
  sesión; 401 cierra la sesión una vez; consultas públicas sin token; fotos (listar,
  FormData, principal, eliminar, 415); verificaciones.
- `destinationView.test.ts`: sin dato, coordenadas, enlace al mapa, foto principal, textos
  del formulario, parámetros de URL, errores técnicos, municipio de un nodo municipio,
  coincidencia exacta y única de enlaces anteriores, departamento.
- `permisosDestinos.test.ts`: sin sesión, usuario, gestor, superadministrador; que
  `destinations.*` no basta y cada permiso habilita solo su acción.

**En navegador, contra un backend aislado** (PostgreSQL 16 local desechable en el puerto
55432, backend en 8001, correo falso, frontend en 5175). La base se llenó con el script del
proyecto `scripts/load_territory.py` (31 municipios, vía API) y la semilla
`database/seeds/q_conecta_destinos_iniciales.sql` (13 destinos, 10 conexiones), **solo en esa
base local**. Se comprobó:

- sin sesión: listado (13, 2 páginas), filtros por categoría, municipio, nombre y
  verificación hechos en el servidor, resultado vacío, detalle con departamento, 404, enlaces
  anteriores (exacto, parcial, sin coincidencia, desconocido) y `?nodo=` en el mapa;
- gestor: listado paginado, búsqueda con una sola consulta, registro sobre un nodo
  municipio (estado «Pendiente»), validación de campos vacíos, nodos con perfil
  deshabilitados, 409 por perfil archivado, edición con PATCH parcial, fotos (cargas válidas,
  cambio de principal, descripción, eliminar con confirmación, imagen rota, formato y tamaño
  rechazados con el mensaje del servidor), verificación registrada, archivado;
- contrato: 409 duplicado, 400 nodo o categoría inexistentes, 422 por campos no admitidos
  (`node_id`, `verification_status_id`, `category_id: null`), 404 al archivar, 413 y 415 de
  fotos;
- usuario: gestión → `/sin-permiso`; todas las escrituras, cargas y verificaciones → 403 sin
  perder la sesión;
- superadministrador: todas las acciones;
- token inválido durante una edición → sesión cerrada, «Tu sesión caducó», sin cambios;
- regresión: mapa (`?nodo=` abre su ficha), perfil, inicio de sesión y redirecciones.

**Contra el backend real** (Supabase), solo lectura y sin sesión: `/destinos` cargó los 13
destinos en 2 páginas. El registro del backend real solo contiene peticiones GET.

Capturas en `docs/capturas/etapa2-*` (1366x768 y 375x812).

## Pendientes

- **Backend:** parámetro de orden; filtro por foto principal; consulta y reactivación de
  archivados; orden de fotografías; búsqueda por descripción; exponer el tamaño máximo de foto
  si se quiere validar antes de enviar.
- **Fuentes del destino:** endpoint público disponible; integrar en la etapa de fuentes.
- **Minimapa:** requiere usar el mapa real dentro de la ficha (etapa con permiso para tocar el
  mapa).
- **Análisis y asistente:** migrar sus enlaces a ids reales; luego retirar el puente de enlaces
  anteriores.
- **Perfil archivado:** no se puede saber de antemano si un nodo tuvo un perfil archivado; el
  backend responde 409 y el mensaje aparece junto al campo.
- **Estado de verificación en la ventana pública:** la clase `qc-verify` no tiene estilos en
  el proyecto (igual que en la ficha del mapa); se muestra como texto.
- **Título en móvil:** el encabezado fijo tapa el título de `/destinos/:id` al desplazarse;
  ocurre también en otras páginas con `PageLayout` (p. ej. `/creditos`).
