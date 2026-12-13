# Pendientes backend / decisión — Q-Conecta

Generado al cierre. `TODO(backend)` = conectar con API real; `TODO(decisión)` = suposición a confirmar; `TODO(datos)` = dato a verificar/completar. **Sin backend real; interfaces simuladas.** 

## Autenticación
- **Conectada al backend real** (`HttpAuthService`, token en `sessionStorage`). Ver `docs/integracion-etapa1-autenticacion.md`.
- `src/features/auth/mockAuthService.ts`: código heredado, sin uso. 
- Pendiente en el backend: refresh token, cierre de sesión en el servidor y `email_verified` en `/auth/me`. 

## Destinos
- **Conectado al backend real** (páginas públicas y gestión). Ver `docs/integracion-etapa2-destinos.md`.
- `/panel/gestor/destinos` redirige a la gestión. El panel antiguo `/panel/gestor` se retiró (unificación de rutas del gestor): sus páginas se eliminaron y sus rutas redirigen a `/admin/gestion-conectividad`.
- Pendiente en el backend: parámetro de orden, filtro por foto principal, consultar y reactivar archivados, orden de fotos, exponer el tamaño máximo de foto, búsqueda por descripción.
- Análisis y asistente enlazan con ids del catálogo local: deben migrar a `/destinos/<id real>`; mientras, `/destinos/<texto>` abre la ficha solo con coincidencia exacta y única de nombre.

## Conexiones
- **Conectada al backend real** (sección «Conexiones» de la gestión). Ver `docs/integracion-etapa3-conexiones.md`.
- `/panel/gestor/conexiones` redirige a la gestión (`AdminConexionesPage` y `ConexionForm` se eliminaron al retirar el panel antiguo).
- Pendiente en el backend: búsqueda por nombre de nodo en `GET /connections`, parámetro de orden (hoy solo por identificador), consultar y reactivar conexiones archivadas, y trazado (geometría) de cada conexión para dibujarla en el mapa.
- Evidencias fotográficas de conexiones: **fuera del alcance de la Etapa 3** (decisión del responsable). El backend ya las ofrece (`/connections/{id}/evidences`); se integrarán en una etapa posterior.
- Resumen, Verificaciones y Nodos de la gestión siguen contando las conexiones del almacén demostrativo.

## Datos
- `src/services/*` `TODO(datos)`. `MockDestinosService`. 
- `src/mocks/destinos.ts`. **Datos de una guía de 2011, por verificar.** Sin inventar; `sin dato`. 
- Campos no existentes `municipioId`,`medio`,`sentido`,`disponibilidad`,`costo`,`altitud`,`precisionGps`,`imagenes`,`estadoVerificacion`,`recolecciones`. `docs/CONTRATO_API` pendiente. 
- `src/mocks/categories.ts`. 

## Fotos
- `src/mocks/destinos.ts`. `src/data/creditos-fotos.json`. `public/destinos/<id>/`. 
- `Foto referencial`/`Imagen ilustrativa`. `hasPhoto`. No inventar; no fotos MinCIT. 
- `npm run fotos`. 

## Chatbot
- `src/features/chatbot/ChatService` `TODO(backend)`. `MockChatService` keyword. `HttpChatService`. **No claves IA en frontend.** 

## Rutas
- `src/utils/graph.ts`. `referenceConnections`. `sin dato`. **No distancias/tiempos/costos inventados.** 
- `La Troje`. **`Conexión de referencia`.** Fase4 sentido/multi/varios medios pendiente. 
- **`TODO(backend)`:** grafo dirigido, sentidos, multi-conexiones, medio, costo, verificación. 

## Navegación
- **Fase 9 opcional no implementada.** Versión 1. `geolocation`, haversine. 

## Otros
- `docs/CONTRATO_API.md` propuesta pendiente. 
- `TODO(decisión)`. 

## Módulo de gestión (`/admin/gestion-conectividad`)
- Destinos y Conexiones ya usan el backend real. Las demás secciones: solo frontend, datos demostrativos en memoria: `src/features/gestion/data/` (`types.ts` refleja los modelos del backend; `store.ts` simula la API y sus reglas). `TODO(backend)`: sustituir `gestionApi` por servicios HTTP.
- `TODO(backend)`: evidencias de conexiones (decisión pendiente) y fuentes de información.
- Acceso: `ProtectedRoute` con roles `gestor_conectividad` y `superadministrador` (sin permisos finos por sección; `TODO(decisión)`).

## Etapa posterior a la aprobación de la Etapa 3: navegación del gestor y módulo público de rutas

> **Estado: pendiente, no iniciado.** Registrado el 2026-12-11. No se implementa hasta que se apruebe la Etapa 3 (Conexiones). Mientras se completan las pruebas de conexiones no se modifica el código funcional.

### R1. Encabezado público sin «Inicio» para `gestor_conectividad`
- Si el usuario autenticado tiene el rol real `gestor_conectividad` (según `/auth/me`, no solo porque exista una sesión), el encabezado público no muestra «Inicio».
- El gestor conserva Destinos, Mapa, Rutas y Análisis, el acceso a su panel de gestión, el menú de perfil y el cierre de sesión.
- El usuario normal sigue viendo «Inicio». La navegación del superadministrador no cambia.
- No se elimina la página pública de inicio ni se modifica la ruta `/`. No se cambian permisos del backend ni se oculta otra opción pública.
- Archivos previsibles: `src/components/layout/SiteHeader.tsx` y, si corresponde, `src/config/navigationRoles.ts`.

### R2. Integración real de `/rutas` con el backend
Hoy `/rutas` (`src/features/pages/RutasPage.tsx`) usa `src/utils/graph.ts` y `referenceConnections` de `src/mocks/destinos.ts`, con los avisos «Datos de una guía de 2011, por verificar», «Conexiones de referencia» y «Al calcular se muestra solo la ruta». Esos avisos y datos demostrativos deben desaparecer.

Contrato real verificado en el backend (`app/api/v1/endpoints/routes.py`, `app/schemas/route_planning.py`):
- `POST /api/v1/routes/plan` devuelve la mejor ruta. `POST /api/v1/routes/alternatives` devuelve hasta `max_routes` rutas (por defecto 3, máximo 10).
- Ambos exigen un usuario autenticado (`ProtectedFeatureUser`). Si `REQUIRE_VERIFIED_EMAIL_FOR_PROTECTED_FEATURES` está activa, también exigen el correo verificado. Respuestas de error: 400, 401, 403, 404 y 422.
- Cuerpo (`extra=forbid`): `origin_node_id`, `destination_node_id`, `optimization_criteria` (`distance` | `time` | `cost`) y `transport_mode_id` opcional (filtra las alternativas de ese medio).
- Respuesta por ruta:
  - `nodes`, `legs` (con conexión, sentido `direction`, alternativa de transporte, medio, y distancia, tiempo y costo que pueden ser nulos);
  - `total_distance_km`, `total_time_minutes` y `total_cost_cop`, que pueden ser nulos;
  - `has_complete_distance`, `has_complete_time` y `has_complete_cost`;
  - `legs_without_distance`, `legs_without_time` y `legs_without_cost`.

Requerimientos:
- Usar municipios y nodos reales (los servicios existentes `territorialMapService` y `connectionsService`) y el cliente compartido `apiClient`.
- Selección de origen y destino, criterio (distancia, tiempo, costo) y medio de transporte opcional.
- Mostrar las rutas y alternativas tal como las devuelve el backend, con la secuencia de conexiones, los medios y el sentido de cada tramo.
- Valores nulos como «Sin dato» o información no disponible, nunca como 0. Usar los indicadores `has_complete_*` y `legs_without_*` para explicar los totales incompletos (por ejemplo, «No hay información suficiente para calcular el costo total»).
- Mensajes claros cuando no exista conexión entre los lugares o falte información de transporte.
- No hay planificación en el frontend: no se reimplementan Dijkstra ni Yen ni se duplica la lógica del backend. No se inventan conexiones, distancias, tiempos, costos ni alternativas.
- Sin sesión, o con la sesión caducada, explicar que la planificación requiere iniciar sesión, conservando la ruta de regreso.

### R3. Rediseño funcional de `/rutas`
- A. Encabezado: título «Rutas» y una descripción breve.
- B. Panel de recorrido:
  - origen y destino con búsqueda sobre los nodos reales;
  - botón para invertir origen y destino;
  - criterio;
  - medio de transporte;
  - botón principal «Calcular ruta».
- C. Mapa destacado (reutilizar los componentes de `territorial-map`):
  - origen y destino identificados, y los puntos del recorrido diferenciados;
  - encuadre ajustado a la ruta;
  - controles de zoom y navegación;
  - información contextual de cada lugar.
  - **Sin líneas inventadas:** el backend no guarda la geometría de las conexiones (ver «Conexiones»). Mientras no exista, se informa la limitación y no se simula ningún trazado.
- D. Resultado:
  - por alternativa: origen, destino, secuencia de tramos, medios, sentidos, y distancia, tiempo y costo totales cuando existan;
  - los datos disponibles se distinguen de los no registrados.
- E. Estados: carga, cálculo en progreso, éxito, sin rutas, información insuficiente, error de conexión con el backend, y sesión no iniciada o caducada.
- Identidad visual:
  - verde institucional, amarillo de acento, tipografía del portal;
  - adaptable a escritorio, tableta y móvil;
  - sin acumular tarjetas innecesarias.

### Restricciones de esa etapa
- No crear endpoints sin autorización.
- No modificar Dijkstra ni Yen, las reglas de conexiones, el esquema de PostgreSQL ni los módulos administrativos de conexiones aprobados.
- No ejecutar SQL ni migraciones, y no escribir en Supabase.
- No usar datos simulados.
- No hacer commits sin autorización.

### Validación prevista
1. «Inicio» desaparece solo para `gestor_conectividad`; el usuario normal lo conserva y el superadministrador no cambia.
2. El gestor conserva Destinos, Mapa, Rutas y Análisis.
3. La planificación usa `POST /routes/plan` o `/routes/alternatives`, y sus resultados coinciden con los datos registrados.
4. Los valores nulos no aparecen como 0 y no queda ningún dato de la guía de 2011.
5. Los estados de carga y error funcionan, y el mapa no inventa conexiones.
6. La página funciona en escritorio y en móvil.
7. No hay regresiones en el mapa, destinos, autenticación ni gestión de conexiones.
8. TypeScript, ESLint, pruebas automatizadas y build de producción pasan.

