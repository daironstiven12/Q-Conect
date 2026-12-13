# Mapa Turístico conectado al backend

La página `/mapa-turistico` usa el backend FastAPI real. Las demás vistas con mapa siguen con datos de prueba.

## Endpoints públicos usados (GET, sin autenticación)
- `/api/v1/municipalities`: municipios para el selector y el municipio de referencia (por código DIVIPOLA).
- `/api/v1/nodes?municipality_id=`: nodos del municipio. No incluye el nodo del propio municipio.
- `/api/v1/tourist-destinations?municipality_id=`: perfiles turísticos con sus fotografías. Incluye el del propio municipio.
- `/api/v1/connections?municipality_id=`: conexiones. Se consultan y tipan, pero no se dibujan: el backend solo da sus extremos, no el trazado.
- `/api/v1/catalogs/destination-categories`: categorías turísticas.
- `/api/v1/nodes/{id}/photos` y `.../photos/{id}/content`: fotografías de nodos sin perfil turístico. Se consultan al seleccionar el lugar.

Los listados se recorren con `limit=200` y `offset` hasta reunir `total`.

## Configuración
- **`VITE_API_URL`:** vacía significa mismo origen. En desarrollo y vista previa, Vite reenvía `/api` a `VITE_API_PROXY_TARGET` (por defecto `http://127.0.0.1:8000`), así que no hace falta configurar CORS en local.
- **URL absoluta:** si `VITE_API_URL` apunta a otro origen, el backend debe incluir el origen del frontend en `CORS_ALLOWED_ORIGINS`.
- **`VITE_API_TIMEOUT_MS`:** tiempo máximo por petición (12 s por defecto).
- **Municipio de referencia:** `DEFAULT_REFERENCE_DIVIPOLA` en `src/features/territorial-map/config.ts` (Quibdó, 27001). El panel permite cambiarlo.

## Estructura
- `src/services/api/httpClient.ts`: cliente GET sin credenciales, con tiempo máximo, errores tipados y validación con zod.
- `src/features/territorial-map/api`: esquemas de las respuestas y servicio de endpoints.
- `src/features/territorial-map/model`: modelo del mapa, adaptadores, conversión a GeoJSON y filtros.
- `src/features/territorial-map/hooks`: carga por municipio y fotografías del lugar seleccionado.
- `src/features/territorial-map/components`: mapa MapLibre (fuente GeoJSON agrupada y capas de círculos), lista, ficha y estado de los datos.

## Funcionalidades que siguen con datos de prueba (provisional)
`src/mocks/destinos.ts` sigue alimentando:
- el mapa de Inicio;
- Rutas;
- la ficha emergente de Destinos (`MapView`, `DestinoOverlay`);
- la página Destinos y el grafo de destinos.

Esas vistas no mezclan datos reales. El mapa real solo toma de ese archivo la vista inicial de la cámara y la URL del estilo base.

El enlace `?destino=` de esas vistas usa identificadores de prueba. El mapa real usa `?nodo=<id del nodo>` y descarta los identificadores que no son numéricos.

## Pruebas
`npm test` ejecuta con `node --test` las pruebas del cliente HTTP, del servicio, de los adaptadores y de los filtros. No requiere dependencias nuevas.
