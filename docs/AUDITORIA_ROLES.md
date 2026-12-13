# FASE H1 — Auditoría de interfaz por rol

**No se modifica código.** Fuente `AppRouter`, `navigation`, `navigationRoles`, `SiteHeader`, `PanelLayout`, `SiteFooter`, `src/features`. **No inventar.** 

**Convención.** `Sí`. `No`. `Parcial`. `Global`. `Cargando…`. 

**Verificación 390 px.** No se pudo ejecutar H1 porque `playwright-core` no está disponible; se marcan `Parcial`. Hay verificación previa Fase G `390`. 

## VISITANTE sin sesión

| Pantalla | Ruta | ¿Existe? | ¿Se llega desde el menú? | ¿Tiene estados vacío/carga/error? | ¿Funciona en 390 px? | Observaciones |
|---|---|---|---|---|---|---|
| Inicio | `/`; `/inicio`,`/inico`. | Sí | Sí `Inicio`. | Parcial. `Suspense`. `Cargando…`. | Parcial. | `Footer`. |
| Destinos | `/destinos`. | Sí | Sí `Destinos`. | Vacío `Sin resultados.`; global `Cargando…`. No error propio. | Parcial. | Filtros; overlay. |
| Detalle destino | `/destinos/:id`. | Sí | No | Global `Cargando…`. No error propio. Sin datos `No hay datos`. | Parcial. | No-id. |
| Mapa Turístico | `/mapa-turistico`. | Sí | Sí `Mapa`. | Cargando mapa; `Sin resultados`. `EstadoError`. Offline. | Parcial. | `?destino`. |
| Rutas | `/rutas`. | Sí | Sí `Rutas`. | Sesión; `Cargando…`. `EstadoError`. `Reintentar`. Vacío `No hay camino`. | Parcial. | `REQUIRE_LOGIN_FOR_ROUTES`. |
| Aviso de sesión rutas | `/rutas`. | Sí | Sí `Rutas`. | Cargando sesión; sin sesión. | Parcial. | `Iniciar sesión`. `/iniciar-sesion`. return. |
| Créditos | `/creditos`. | Sí | No | Vacío si no hay créditos; no `Cargando`. | Parcial. | Lista. |
| Iniciar sesión | `/iniciar-sesion`. | Sí | Sí `Iniciar sesión`. | Error `role=alert`. Enviando `Entrando…`. No `EstadoVacio`. | Parcial. | Rate. |
| Registro | `/registro`. | Sí | No | Enviando; `EstadoError`. | Parcial. | No. |
| Olvidé mi contraseña | `/registro`. | Sí | No | Enviando; `EstadoError`. No `EstadoVacio`. | Parcial. | No crear. |
| Verificar correo | `/verify-email`. | Sí | No | Enviando; aviso. No error propio. | Parcial. | `/verificar-correo`. |
| Restablecer contraseña | `/reset-password`. | Sí | No | Aviso. No error propio. | Parcial. | `/restablecer`. |
| Página no encontrada | `*`. | Sí | No | Enviando; `EstadoError`. | Parcial. | 404. |
| Sin permiso | `/sin-permiso`. | Sí | No | Vacío. | Parcial. | 403. |

## USUARIO `usuario`

| Pantalla | Ruta | ¿Existe? | ¿Se llega desde el menú? | ¿Tiene estados vacío/carga/error? | ¿Funciona en 390 px? | Observaciones |
|---|---|---|---|---|---|---|
| Perfil ver/editar | `/perfil`. | Sí | Sí `Perfil`. | Mensaje; `EstadoError`. ProtectedRoute `Cargando…`. | Parcial. | Editar `nombre`,`apellido`. |
| Estado del correo | `/perfil`. | Sí | Sí `Perfil`. | Verificado / sin verificar. | Parcial. | Verificado / sin verificar. |
| Cerrar sesión | `/perfil`. | Sí | Sí `Perfil`. | No. | Parcial. | `cerrarSesion`. |
| Rutas | `/rutas`. | Sí | Sí `Rutas`. | Cargando; error; vacío. | Parcial. | Calcular. |
| Análisis | `/analisis`. | Sí | Sí `Análisis`. | Cargando; error; vacío. | Parcial. | Sesión. |
| Mis favoritos | No existe. | No | No | No. | No. | No inventar. |
| Historial | No existe. | No | No | No. | No. | No inventar. |
| Cambiar contraseña | `/perfil`. | Sí | Sí `Perfil`. | Mensaje; `EstadoError`. | Parcial. | Zod + actual/nueva/confirmar. |

## GESTOR `gestor_conectividad`

| Pantalla | Ruta | ¿Existe? | ¿Se llega desde el menú? | ¿Tiene estados vacío/carga/error? | ¿Funciona en 390 px? | Observaciones |
|---|---|---|---|---|---|---|
| Nodos | `/panel/gestor/destinos`. | Sí | `nodes.manage`. | `Cargando`. `EstadoVacio`. `EstadoError`. `Reintentar`. | Parcial. | Crear/editar; `archivado`. |
| Perfil destino | `/panel/gestor/destinos`. | Sí | `nodes.manage`. | Msg; `EstadoError`. | Parcial. | Cat; desc; verif; fuente; `Foto`. |
| Conexiones | `/panel/gestor/conexiones`. | Sí | `connections.manage`. | `Cargando`. `EstadoVacio`. `EstadoError`. | Parcial. | Opciones; sentidos. |
| Fuentes | `/panel/gestor/fuentes`. | Sí | `sources.manage`. | `Cargando`. `EstadoVacio`. `EstadoError`. | Parcial. | `Fuente`. |
| Verificaciones | `/panel/gestor/verificaciones`. | Sí | `verifications.manage`. | `Cargando`. `EstadoVacio`. `EstadoError`. | Parcial. | Estados. |
| Fotos | `/panel/gestor/destinos`. | Sí | `nodes.manage`. | `Formato`. `5`. `Foto`. | Parcial. | JPEG/PNG/WebP; principal; desc; preview. |
| Resumen panel | `/panel/gestor`. | Sí | Sí. | `Cargando`. `EstadoError`. No `EstadoVacio`. | Parcial. | Conteos. |
| Panel provisional | `/panel`. | Sí | Sí. | `Cargando`. | Parcial. | No panel completo. |

## SUPERADMINISTRADOR `superadministrador`

| Pantalla | Ruta | ¿Existe? | ¿Se llega desde el menú? | ¿Tiene estados vacío/carga/error? | ¿Funciona en 390 px? | Observaciones |
|---|---|---|---|---|---|---|
| Usuarios | `/panel/superadmin/usuarios`. | Sí | `users.manage`. | Cargando; Vacío; Error. | Parcial. | Buscar/filtrar; activar; rol; confirm; no create; no email. |
| Roles | `/panel/superadmin/roles`. | Sí | `roles.manage`. | Cargando; Vacío; Error. | Parcial. | Matriz rol/permiso; grupos; Super no edit. |
| Permisos | `/panel/superadmin/permisos`. | Sí | `permissions.manage`. | Cargando; Vacío; Error. | Parcial. | Alias. |
| Catálogos | `/panel/superadmin/catalogos`. | Sí | `system.manage`. | Cargando; Vacío; Error. | Parcial. | Categorías; medio; estado; fuente; dep; municipio. |
| Auditoría | `/panel/superadmin/auditoria`. | Sí | `audit.read`. | Cargando; Vacío; Error. | Parcial. | Filtros; paginación; detalle. |
| Resumen panel | `/panel/superadmin`. | Sí | Sí. | Cargando; Vacío; Error. | Parcial. | Usuarios + acceso. |
| Acceso gestor | `/panel/gestor`. | Sí | Sí. | Cargando. | Parcial. | Super + permisos. |
| Acceso nodos | `/panel/gestor/destinos`. | Sí | Sí. | Cargando; Vacío; Error. | Parcial. | `nodes`. |
| Acceso conexiones | `/panel/gestor/conexiones`. | Sí | Sí. | Cargando; Vacío; Error. | Parcial. | `connections`. |
| Acceso fuentes | `/panel/gestor/fuentes`. | Sí | Sí. | Cargando; Vacío; Error. | Parcial. | `sources`. |
| Acceso verificaciones | `/panel/gestor/verificaciones`. | Sí | Sí. | Cargando; Vacío; Error. | Parcial. | `verifications`. |

## Pantallas adicionales

| Pantalla | Ruta | ¿Existe? | ¿Se llega desde el menú? | ¿Tiene estados vacío/carga/error? | ¿Funciona en 390 px? | Observaciones |
|---|---|---|---|---|---|---|
| Cambiar contraseña | `/perfil`. | Sí | `Perfil`. | Mensaje; error; Zod. | Parcial. | Aquí + dentro perfil duplicado. |
| Ayuda / FAQ | No existe. | No | No | No. | No. | Faltante. |
| Panel inicio resumen por rol | No hay home `/panel`. | Parcial `/panel`. | No `rol`. | Parcial. | `/panel`. | Faltante. |
| Favoritos / historial | No existe. | No | No | No. | No. | No inventar. |

## Pantallas faltantes ordenadas por importancia

1. **Panel inicio `/panel` resumen por rol.** 
2. **Ayuda / FAQ.** 
3. **Favoritos / historial.** 
4. **Estado `Cargando` propio y `EstadoError` en `Creditos`.** 
5. **Estado `Cargando` propio + error en `Destinos`.** 
