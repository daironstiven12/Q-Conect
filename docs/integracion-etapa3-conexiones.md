# Etapa 3 — Integración del módulo de Conexiones

## 1. Objetivo

Conectar la gestión de conexiones del frontend con el backend real (`/api/v1/connections`). Se usan solo las operaciones, campos y permisos que existen en el backend. El mapa sigue igual. No se tocaron el backend, el esquema ni los datos de Supabase.

## 2. Arquitectura de integración

| Capa | Archivo | Responsabilidad |
|---|---|---|
| Servicio | `src/features/connections/api/connectionsService.ts` | Llamadas HTTP con el cliente compartido `apiClient` y validación de las respuestas con zod. |
| Reglas de vista | `src/features/connections/api/connectionView.ts` | Funciones puras: sentidos permitidos, extremos de cada sentido, validación previa con los límites del contrato y cambios para el PATCH. |
| Permisos | `src/features/gestion/sections/conexiones/permisosConexiones.ts` | Traduce los permisos de `/auth/me` en acciones. Es el único lugar con esta regla. |
| Interfaz | `src/features/gestion/sections/Conexiones.tsx` y `conexiones/*` | Listado, detalle, asistente de registro, edición, sentidos, alternativas y verificación. |

Se reutilizan piezas de las etapas anteriores, sin modificarlas:
- `useApiQuery` y `toUiError`;
- `conErrores` y `EstadoApiBadge`;
- los componentes de `gestion/ui` y los estilos `gx-*` del asistente original.

El servicio del mapa (`territorialMapService`) no cambió.

## 3. Endpoints utilizados

| Operación | Endpoint | Uso |
|---|---|---|
| Listar | `GET /connections` | Tabla con filtros y paginación en el servidor; también avisa de conexiones paralelas. |
| Detalle | `GET /connections/{id}` | Panel de detalle y formulario de edición. |
| Registrar | `POST /connections` | Asistente: conexión y sentidos en una sola transacción. |
| Editar | `PATCH /connections/{id}` | Nodos y direccionalidad. |
| Archivar | `DELETE /connections/{id}` | Archivado lógico. |
| Agregar sentido | `POST /connections/{id}/directions` | Agregar el sentido REVERSE a una conexión no dirigida. |
| Eliminar sentido | `DELETE /connections/{id}/directions/REVERSE` | Eliminar el regreso y sus alternativas. |
| Alternativas | `POST`, `PATCH` y `DELETE` en `.../directions/{sentido}/transport-options[/{id}]` | Administración por sentido. |
| Verificaciones | `GET` y `POST /connections/{id}/verifications` | Historial y registro. |
| Catálogos | `GET /catalogs/transport-modes`, `GET /catalogs/verification-statuses` | Medios (con `is_active`) y estados. |
| Territorio | `GET /nodes`, `GET /municipalities` | Selección de nodos y filtro por municipio. |

No se usa `GET /nodes/{id}/connections`: equivale a `GET /connections?node_id=` y el listado ya lo ofrece.

## 4. Contratos y modelos

- **`ConnectionResponse`:**
  - campos: `id`, `origin_node`, `destination_node`, `directionality` (`DIRECTED` o `UNDIRECTED`), `verification_status` y `directions[]`;
  - cada elemento de `directions[]` tiene `direction` (`FORWARD` o `REVERSE`) y `transport_options[]`;
  - zod rechaza una direccionalidad o un sentido desconocidos, en lugar de mostrarlos.
- **`TransportOptionResponse`:**
  - campos: `transport_mode`, `distance_km`, `estimated_time_minutes`, `estimated_cost_cop`, `availability`, `conditions` y `description`;
  - todos pueden ser `null`;
  - `null` se muestra como «Sin dato» y `0` se muestra como valor (0 km, 0 min, $0).
- **`ConnectionCreate`:**
  - campos: nodos, direccionalidad y de 1 a 2 sentidos;
  - FORWARD es obligatorio y no se puede repetir un sentido;
  - no recibe el estado de verificación: el backend asigna «pendiente».
- **`ConnectionUpdate`:**
  - solo admite `origin_node_id`, `destination_node_id` y `directionality`;
  - no admite `null` en esos campos;
  - el frontend envía únicamente los campos que cambiaron.
- **Validación previa:** repite las restricciones del backend:
  - `distance_km`: ≥ 0, 2 decimales, `NUMERIC(10,2)`;
  - `estimated_cost_cop`: ≥ 0, 2 decimales, `NUMERIC(14,2)`;
  - `estimated_time_minutes`: entero ≥ 0, `INTEGER`;
  - `availability`: hasta 100 caracteres;
  - `conditions` y `description`: hasta 10 000 caracteres;
  - un medio por sentido;
  - origen distinto del destino.

## 5. Permisos por operación

| Operación | Permiso del backend | En la interfaz |
|---|---|---|
| Consultar | Público | Siempre. La sección está dentro de la gestión, protegida por rol de gestión. |
| Registrar | `connections.create` | Botón «Nueva conexión». |
| Editar nodos y direccionalidad; sentidos y alternativas | `connections.update` | Editar, agregar o quitar el regreso, y agregar, editar o eliminar alternativas. |
| Archivar | `connections.delete` | Botón «Archivar». |
| Historial y registro de verificaciones | `verifications.manage` | Sección «Verificaciones» del detalle y botón «Verificar». |

Cada control depende de su propio permiso, no del rol. El backend vuelve a autorizar cada petición.

Según los datos iniciales:
- `gestor_conectividad` y `superadministrador` tienen los cuatro permisos;
- `usuario` solo tiene `connections.read` y no entra en la gestión (`/sin-permiso`).

## 6. Funcionalidades implementadas

- **Listado:**
  - **Filtros reales:**
    - nodo, como origen, destino o cualquiera (`origin_node_id`, `destination_node_id`, `node_id`);
    - municipio;
    - direccionalidad;
    - medio en cualquiera de los sentidos;
    - estado de verificación.
  - **Paginación:** en el servidor, con los filtros y la página en la URL.
  - **Columnas:**
    - origen y destino, con tipo de nodo y municipio;
    - flecha → o ↔;
    - direccionalidad;
    - alternativas por sentido;
    - verificación.
- **Detalle:**
  - nodos con tipo y municipio;
  - direccionalidad explicada;
  - cada sentido con su recorrido («Ida · A → B», «Regreso · B → A»);
  - alternativas con «Sin dato» para los nulos;
  - enlace para ver el nodo de destino en el mapa;
  - historial de verificaciones, si hay permiso.
- **Registro:** asistente de 6 pasos: origen, destino, direccionalidad, sentidos, alternativas y revisión.
  - Nada se elige por defecto: ni la direccionalidad, ni el regreso, ni las alternativas.
  - Un sentido puede quedar sin alternativas, como permite el backend.
  - Avisa, sin bloquear, si ya existen conexiones entre esos nodos en cualquier orden; el backend admite conexiones paralelas.
  - «Copiar alternativas de ida» solo se ejecuta si el usuario lo pide, con un aviso para revisar los valores.
- **Edición:**
  - nodos y direccionalidad;
  - pasar a dirigida con regreso se avisa antes de enviar, con la misma regla y mensaje que el 409 del backend;
  - si cambian los nodos, avisa de que los sentidos se conservan y deben revisarse.
- **Sentidos y alternativas:** cada cambio se guarda al momento en su propio endpoint.
  - Un medio repetido (409) muestra el mensaje junto al campo.
  - Eliminar una alternativa o el regreso pide confirmación y explica que el borrado es definitivo en el backend.
- **Archivado:**
  - con confirmación, presentado como archivado y no como eliminación;
  - avisa de que no se puede reactivar.
- **Verificación:** de la conexión completa, nunca de un sentido ni de una alternativa.
- **Estados de la interfaz:**
  - carga, vacío y vacío con filtros;
  - error con «Reintentar»;
  - errores por campo y foco en el primer campo con error;
  - mensajes de éxito.

## 7. Funcionalidades no implementadas y razones

| Funcionalidad del módulo anterior (datos simulados) | Motivo |
|---|---|
| Búsqueda por texto del nombre de origen o destino | `GET /connections` no tiene parámetro de texto. Filtrar en el navegador solo cubriría la página visible. Se ofrece el filtro real por nodo. |
| Ordenar por columnas | El backend ordena por identificador y no tiene parámetro de orden. Junto al recuento se indica «por identificador». |
| Filtro «Activas/Archivadas» y reactivar | El backend solo devuelve conexiones activas y no tiene un endpoint para reactivar. |
| Eliminación física | `DELETE` es un archivado lógico. Se ofrece «Archivar». |
| Editar sentidos y alternativas dentro del asistente | El `PATCH` del backend no modifica sentidos. Se administran desde el detalle, cada uno con su endpoint, en vez de simular una edición conjunta que no sería atómica. |
| Fecha «Actualizada» | `ConnectionResponse` no incluye fechas de auditoría. |

Fuera del alcance de esta etapa:
- **Evidencias fotográficas** (`/connections/{id}/evidences`): el backend las ofrece, pero la interfaz anterior no las tenía. Se dejan a decisión.
- **Fuentes de información:** tienen su propia etapa.
- **Planificación de rutas y análisis de grafos:** tienen su propia etapa.

## 8. Limitaciones del backend

- **Sin trazado en el mapa:** no hay geometría de las conexiones. El mapa no dibuja líneas y lo indica: «conexión(es) registrada(s). Aún no se dibujan: el backend no tiene su trazado». Esta etapa no lo cambió.
- **Borrados definitivos:** eliminar el regreso o una alternativa borra el registro, porque esas tablas no tienen `archived_at`; el backend conserva los valores en la auditoría.
- **Errores 422 anidados:** de un error en una alternativa solo llega el nombre del campo, sin el índice del sentido ni de la alternativa. Por eso el frontend valida antes de enviar; si aun así llega un 422 de este tipo, se muestra «Los datos enviados no son válidos.».
- **Decimales:** distancia y costo llegan como números de punto flotante.
- **Medios inactivos:** el backend acepta un medio inactivo en una alternativa. La interfaz, como la anterior, solo ofrece los activos, salvo el que ya tenga la alternativa.

## 9. Pruebas y resultados

Las pruebas de escritura se hicieron solo con el backend aislado:
- puerto 8001;
- PostgreSQL 16 local y desechable en el puerto 55432;
- correo falso.

Supabase no recibió ninguna escritura.

| Prueba | Resultado |
|---|---|
| Pruebas unitarias (`npm test`) | 107/107 (24 nuevas: servicio, reglas de vista y permisos). |
| TypeScript (`tsc -b`) | Sin errores. |
| ESLint | 0 errores; 1 advertencia previa (`AuthProvider.tsx`, react-refresh). |
| Build de producción | Correcto. |
| Backend (`pytest`, SQLite en memoria): conexiones, evidencias y catálogos | 105/105. |
| API sin sesión: POST, PATCH, DELETE y historial | 401. |
| API con token inválido | 401. |
| Filtros reales (direccionalidad, nodo, medio, municipio, estado) y paginación | Correctos. Un valor inválido responde 422. Una conexión inexistente responde 404 y un nodo inexistente también. |
| Rutas sin sesión: `/panel/gestor/conexiones` y `/admin/gestion-conectividad/conexiones` | Inicio de sesión. |
| Mapa (`?nodo=40`, Tutunendo) | Consulta `/connections` (200), no traza líneas y conserva su aviso. |
| Pruebas en navegador con sesión: gestor, usuario y superadministrador; creación, edición, sentidos, alternativas y archivado | **Pendientes:** se necesita iniciar sesión con las cuentas de prueba del backend aislado. |

## 10. Archivos

**Nuevos:**
- `src/features/connections/api/`:
  - `connectionsService.ts`
  - `connectionView.ts`
  - `index.ts`
  - `connectionsService.test.ts`
  - `connectionView.test.ts`
- `src/features/gestion/sections/conexiones/`:
  - `permisosConexiones.ts` y `permisosConexiones.test.ts`
  - `shared.ts`
  - `OpcionCampos.tsx`
  - `OpcionesTabla.tsx`
  - `OpcionForm.tsx`
  - `SentidosConexion.tsx`
  - `ConexionWizard.tsx`
  - `ConexionEditar.tsx`
  - `VerificacionConexion.tsx`
- `docs/integracion-etapa3-conexiones.md`

**Modificados:**
- `src/features/gestion/sections/Conexiones.tsx`: reescrita sobre la API real.
- `src/app/router/AppRouter.tsx`: `/panel/gestor/conexiones` redirige a la gestión.
- `src/config/navigationRoles.ts`: el enlace «Conexiones» apunta a la gestión.
- `src/assets/styles/gestion.css`: cuatro reglas para las acciones por sentido y por alternativa.
- `docs/PENDIENTES_BACKEND.md`

**Sin cambios:**
- el mapa (`territorial-map`, `MapaTuristicoPage`);
- la autenticación;
- destinos y fotografías;
- el backend.

`AdminConexionesPage.tsx` y `ConexionForm.tsx` quedan sin ruta, pero no se borraron.

## 11. Riesgos y pendientes

- Resumen, Verificaciones y Nodos de la gestión siguen usando el almacén demostrativo para contar conexiones. Sus enlaces `?ver=<id simulado>` no abren nada en la sección real.
- Pendientes del backend:
  - búsqueda por nombre de nodo;
  - parámetro de orden;
  - consultar y reactivar archivadas;
  - geometría de las conexiones.
- Decisión pendiente: integrar las evidencias fotográficas de conexiones.
