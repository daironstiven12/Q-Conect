# Reporte de capturas del panel de administración

Fecha: 12 de diciembre de 2026 · Proyecto: Q-Conecta (React 19 + Vite 8) · Rama: `dashboard-bento`

## Preparación y método

- **Herramienta**: la misma de fases anteriores: Playwright 1.66 con Brave headless (`/opt/brave.com/brave/brave`). Los scripts de captura viven en `/tmp/opencode/pw-test/`, fuera del repositorio. No se instaló nada nuevo.
- **Servidor**: Vite 8 en `http://localhost:5173` con `VITE_USE_MOCKS=true` (`npm run dev`).
- **Cuentas**: leídas de `src/features/auth/mockAuthService.ts` (`gestor@…` y `superadministrador@…`). La contraseña simulada se usó solo en memoria del script: **no aparece en este reporte, en las capturas ni en los logs**.
- **Sesión**: como la autenticación de la app usa la API real (`VITE_USE_MOCKS` solo afecta al chatbot, `src/features/chatbot/useChat.ts`), el navegador de pruebas interceptó `/api/v1/auth/login` y `/api/v1/auth/me` y se inició sesión desde el formulario real con las cuentas simuladas.
- **Permisos**: `mockAuthService` conserva códigos antiguos (`nodes.manage`, `users.manage`…) que ya no coinciden con los de `access.ts` (`nodes.create`, `users.read`…). Para poder recorrer el panel se **añadieron** los códigos actuales del rol leídos de `types.ts`: todos para el superadministrador y todos menos `users.*` para el gestor. No se modificó el código fuente.
- **Intro**: la animación de entrada se oculta solo en el navegador de capturas para no tapar las páginas (no se toca el proyecto).
- **Volumen**: 297 imágenes. De cada ruta se guarda la ventana visible en los cinco anchos y, además, página completa en 1280 y 390. Se incluyen 14 capturas de estados de menú y 3 de interacciones.

Nombres: `<rol>_<ruta-simplificada>_<ancho>[_estado].png` (`_full` = página completa). Galería: [`index.html`](./index.html).

---

## 1. Rutas por rol

Todas las rutas de panel de `AppRouter` se recorrieron con ambos perfiles. `¿Llega desde el menú?` se refiere al menú lateral visible del rol en esa pantalla.

### Gestor de conectividad

| Ruta | ¿Carga? | Título visible | ¿Llega desde el menú? | Observaciones |
| --- | --- | --- | --- | --- |
| `/panel` | Redirige | Panel principal | Sí, vía redirección | Redirige a `/admin/gestion-conectividad`. Se renderiza dentro del header/footer público. |
| `/panel/gestor` | Redirige | Panel principal | Sí, vía redirección | Redirige a `/admin/gestion-conectividad`. Header/footer público. |
| `/panel/gestor/destinos` | Redirige | Destinos turísticos | Sí, vía redirección | Redirige a `/admin/gestion-conectividad/destinos`. |
| `/panel/gestor/conexiones` | Redirige | Conexiones y rutas | Sí, vía redirección | Redirige a `/admin/gestion-conectividad/conexiones`. |
| `/panel/gestor/verificaciones` | Redirige | Verificaciones | Sí, vía redirección | Redirige a `/admin/gestion-conectividad/verificaciones`. |
| `/panel/gestor/fuentes` | Redirige | Panel principal | Sí, vía redirección | Redirige a `/admin/gestion-conectividad`. |
| `/panel/gestor/ruta-inexistente` | Redirige | Panel principal | No (redirige al panel) | Comodín `/panel/gestor/*` → `/admin/gestion-conectividad`. |
| `/admin/gestion-conectividad` | Sí | Panel principal | Sí (menú lateral) | Resumen bento del gestor con el store simulado. |
| `/admin/gestion-conectividad/municipios` | Sí | Municipios | Sí (menú lateral) | Store simulado. |
| `/admin/gestion-conectividad/nodos` | Sí | Nodos y lugares | Sí (menú lateral) | Store simulado. |
| `/admin/gestion-conectividad/destinos` | Sí (error de API) | Destinos turísticos | Sí (menú lateral) | API 502: sin backend se muestra el estado de error; el formulario de nuevo destino no aparece. |
| `/admin/gestion-conectividad/conexiones` | Sí (error de API) | Conexiones y rutas | Sí (menú lateral) | API 502: estado de error; el formulario de nueva conexión no aparece. |
| `/admin/gestion-conectividad/medios` | Sí | Medios de transporte | Sí (menú lateral) | Store simulado. |
| `/admin/gestion-conectividad/galeria` | Sí | Galería fotográfica | Sí (menú lateral) | Store simulado. |
| `/admin/gestion-conectividad/verificaciones` | Sí | Verificaciones | Sí (menú lateral) | Store simulado. |
| `/analisis` | Sí | Análisis de la red | No | Solo por URL; no está en el menú lateral. |
| `/perfil` | Sí | Perfil | Sí (menú de perfil) | Menú de perfil del topbar de gestión. |

### Superadministrador

Además de las anteriores:

| Ruta | ¿Carga? | Título visible | ¿Llega desde el menú? | Observaciones |
| --- | --- | --- | --- | --- |
| `/panel/superadmin` | Sí | Resumen | No | Resumen bento. Header/footer público envolviendo el panel. |
| `/panel/superadmin/usuarios` | Sí | Usuarios | No | Tabla con 5 filas y modal de confirmación. Solo por URL o enlaces del resumen. |
| `/panel/superadmin/roles` | Sí (aviso React) | Roles y permisos | No | Matriz de permisos. Aviso: falta `key` única en una lista. |
| `/panel/superadmin/permisos` | Sí (aviso React) | Roles y permisos | No | Misma página que roles. Mismo aviso. |
| `/panel/superadmin/catalogos` | Sí | Catálogos y territorio | No | Editores de catálogo con datos simulados. |
| `/panel/superadmin/auditoria` | Sí | Auditoría | No | Tabla sin eventos (estado vacío). |

> El menú lateral del superadministrador solo muestra cuatro enlaces del gestor (`/admin/gestion-conectividad`, destinos, conexiones y verificaciones). Las rutas `/panel/superadmin/*` no aparecen en el menú; solo se llega por URL o por los enlaces del resumen.

---

## 2. Comprobación K1

Medido en `/panel/superadmin` (layout `PanelLayout`), que es la única pantalla que conserva el panel K1 tras la fusión de `origin/main`.

| Punto K1 | Resultado | Evidencia |
| --- | --- | --- |
| Logo blanco arriba | **Cumple** | `.qc-panel__brand img[src="/logo-nombre-blanco.webp"]` en 390, 768, 1024 y 1280. |
| Video en el menú | **Cumple** (escritorio) | A 1024, 1280 y 1920 existe `<video>`; carga `panel-menu.webm` (`readyState 4`). A 390 no hay video por diseño: solo degradado. Observación: en móvil tampoco aparece el póster (solo el degradado). |
| Píldora activa con indicador dorado | **No observable** | La regla CSS existe (`.qc-panel__nav a.is-active .qc-panel__nav-indicator { background: var(--qc-gold) }`), pero en `/panel/*` el menú solo lista enlaces de `/admin/gestion-conectividad` y ninguno queda activo: no hay píldora que medir. |
| Menú contraído a íconos entre 1024 y 1279 | **Cumple** | A 1024: ancho del menú 76 px, etiquetas `display:none`, hamburguesa `none`. A 1280: 272 px y etiquetas visibles. |
| Hamburguesa < 1024, con Escape y clic fuera | **Parcial** | Visible en 390/768 (`display:flex`); Escape cierra y el clic fuera cierra. Pero el header público se superpone y **intercepta el clic real** en la hamburguesa; el estado abierto se capturó con un clic DOM. |
| Barra superior: migas, insignia del rol y cuenta | **Cumple** | Migas `Inicio / Resumen`, insignia «Superadministrador», cuenta «Laura Ríos». A 390 el texto de la miga actual queda con ancho 0 (recortado). |
| Cuadrícula bento en el Resumen | **Cumple** | Columnas medidas: 1 a 390, 8 a 768 y 1024, 12 a 1280 y 1920 (resumen superadmin y dashboard del gestor). |

Estados de menú capturados: expandido (1280 y 1920), contraído (1024), y cerrado/abierto (390 y 768) tanto en el panel K1 como en el módulo de gestión.

---

## 3. Problemas observables

1. **El header y el footer públicos envuelven las rutas `/panel/*`.** En `/panel/superadmin` el header mide 84 px de alto y la barra superior del panel ocupa de 12 a 78 px, así que se solapan. A 390 y 768 la hamburguesa (23–67 px) queda debajo del header y un clic real es interceptado. Captura: `superadministrador_panel-superadmin_390_menu-cerrado.png` (y 768).
2. **Miga recortada a 390.** El texto de la página actual («Resumen», 53 px de contenido) queda con ancho visible 0. Captura: `superadministrador_panel-superadmin_390.png`.
3. **Tablas con scroll horizontal interno.** En el módulo de gestión, a 390 y 1024 las cabeceras y celdas de `.gx-table` desbordan su contenedor (p. ej. tabla hasta x=1201 con ventana de 1024). No hay scroll horizontal de página: el contenedor de la tabla es el que desplaza. Capturas: `gestor_conectividad_admin-gestion-conectividad-municipios_390.png`, `..._verificaciones_1024.png`.
4. **Error de API en Destinos y Conexiones.** Sin backend, ambas secciones responden 502 y muestran estado de error; los formularios de nuevo destino y nueva conexión no se pueden abrir. Captura: `gestor_conectividad_admin-gestion-conectividad-destinos_1280_estado-error.png`.
5. **Aviso de React en Roles y permisos.** `Each child in a list should have a unique "key" prop` (grupos de la matriz renderizados con fragmentos sin `key`). Captura: `superadministrador_panel-superadmin-roles_1280.png`.
6. **Título largo recortado con elipsis a 768.** `gx-latest__title` («Catedral San Francisco de Asís») tiene 222 px de contenido en una caja de 67 px. Puede ser intencional; el texto queda truncado. Captura: `gestor_conectividad_admin-gestion-conectividad_768.png`.
7. **Contraste: no evaluado.** No hay juicio visual fiable en este entorno; no afirmo nada sobre contraste. Los elementos `visually-hidden` marcados como «recortados» por la medición son intencionales y no son un problema.
8. **Sin scroll horizontal de página** en las 200 combinaciones ruta-ancho medidas. El único desbordamiento es el interno de las tablas (punto 3).
