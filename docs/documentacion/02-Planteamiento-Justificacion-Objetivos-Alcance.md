# PLANTEAMIENTO DEL PROBLEMA, JUSTIFICACIÓN, OBJETIVOS, ALCANCE Y LIMITACIONES

## Planteamiento del problema

La información sobre destinos, itinerarios y relaciones entre lugares puede estar dispersa, incompleta o no corresponder al estado actual. Una lista de sitios no muestra por sí misma qué conexiones existen, por qué sentido pueden recorrerse, qué medio podría utilizarse, si faltan datos, si la red está conectada o si un recorrido satisface una condición formal. En Quibdó y el Chocó, esta situación obliga a separar la información conocida de la información por verificar, sin completar vacíos con valores inventados.

Q-Conecta propone representar lugares como nodos y referencias como aristas. Un destino puede consultarse por nombre, categoría, tipo, municipio, verificación o foto; una conexión puede ser dirigida o no dirigida y ofrecer alternativas por sentido. El problema académico es observar cómo conceptos de grafos sirven para organizar y analizar la información, no afirmar que el grafo simulado reproduce toda la conectividad territorial. La pregunta de investigación es cómo construir una interfaz comprensible que permita calcular rutas, inspeccionar propiedades estructurales y mantener la incertidumbre visible sin crear conexiones ficticias.

## Justificación

Desarrollar el proyecto permite practicar modelado, algoritmos, interfaces accesibles y arquitectura frontend con un caso territorial. BFS permite identificar caminos con menos tramos; Dijkstra permite minimizar distancia, tiempo o costo cuando los pesos no son negativos; el análisis de grados permite ver nodos aislados y estructura; la detección de componentes muestra fragmentación; los ciclos y condiciones de Euler ilustran propiedades clásicas. Mantener `null`, “Sin dato registrado” y “Sin dato completo” permite evaluar información incompleta sin falsear resultados. Una maqueta con servicios intercambiables reduce el riesgo de acoplar las pantallas a un backend que aún no existe.

El valor académico no equivale a valor operativo. Q-Conecta no certifica accesibilidad física, disponibilidad, seguridad, precios, horarios ni rutas reales. La separación entre `Destination`, `Connection`, `ConnectionOption`, servicios y componentes favorece que otro equipo reemplace los datos simulados por una API sin rediseñar todas las pantallas. La documentación, la trazabilidad de fuentes y el registro de pendientes son parte del producto.

## Objetivo general

Diseñar y construir una aplicación web progresiva, accesible y responsive para representar, consultar y analizar un grafo turístico de ejemplo de Quibdó y el Chocó, con datos simulados verificables, rutas calculadas localmente, información incompleta declarada, roles simulados y preparación para futura integración backend, sin modificar datos reales ni inventar información.

## Objetivos específicos

1. Definir nodos, conexiones, categorías, verificación, fotos, fuentes, roles, permisos y operaciones administrativas con tipos TypeScript.
2. Reunir diecisiete destinos existentes sin ampliar los datos con hechos no registrados; conservar como “por verificar” lo proveniente de la guía de 2011.
3. Implementar `/`, `/destinos`, `/destinos/:id`, `/mapa-turistico`, `/rutas`, `/analisis`, autenticación, perfil, `/panel/gestor`, `/panel/superadmin`, créditos, offline y páginas de error.
4. Reutilizar BFS y Dijkstra; hallar hasta tres rutas simples; mostrar distancia, tiempo, costo, medio, disponibilidad y condiciones; impedir sumar valores incompletos; permitir sentido, alternativas, medio y criterio.
5. Calcular grado, conexión, componentes, ciclos simples con límite, condiciones y recorridos de Euler para grafos dirigidos y no dirigidos.
6. Integrar mapa vectorial OpenFreeMap/MapLibre, grafo `d3-force`, mapa por destino, filtros, galería, enlace compartido y reporte simulado.
7. Proveer sesión, verificación y recuperación simuladas; roles `usuario`, `gestor_conectividad`, `superadministrador`; dieciséis permisos; protección `ProtectedRoute`; paneles con operaciones en memoria y `Guardado de ejemplo`.
8. Aplicar validación `react-hook-form` + `zod`, diseño, paleta, animaciones con reducción de movimiento, teclado, foco, contraste, responsive y PWA/offline.
9. Ejecutar `typecheck`, `lint`, `build`, verificaciones de navegador en anchos seleccionados y registrar pruebas y pendientes sin inflar resultados.

## Alcance

Se construye solo la parte visual y funcional frontend con datos de prueba; no existe backend, base de datos, API real, correo real, almacenamiento persistente, autenticación productiva, consulta a usuarios reales ni publicación. No se modifica `src/` en esta tarea documental; no se tocan `public/maplibre-*.mjs`, `DESTINOS.md`, `public/images/CREDITS.md`, `public/Logo.png`. No se instalan dependencias. No se copian textos ni fotos de la guía del Ministerio. No se inventan distancias, tiempos, costos, coordenadas, referencias, contactos, enlaces, municipios, fuentes, fotos ni datos de rendimiento. `Sin dato registrado` comunica falta de información. Los mapas requieren conexión para estilos y mosaicos remotos cuando no estén disponibles; no se afirma cobertura offline del mapa remoto. El chatbot es determinístico simulado, no conversación con inteligencia artificial. Las capturas pueden revisarse, pero el modelo no puede verificar contenido visual; la revisión visual pertenece al equipo.

## Limitaciones

- **Datos:** la guía de 2011 requiere revisión; categorías, sentidos, verificación, ubicación, fuentes, fotos, municipios, departamento y otros campos pueden permanecer incompletos; `UNDIRECTED` de las conexiones iniciales no equivale a verificación terrestre; el `departamento` inicial `Chocó` no verifica municipio por destino.
- **Rutas:** los pesos conocidos no implican ruta real, trazado vial/fluvial, disponibilidad actual ni costo total; las condiciones no se evalúan automáticamente; las alternativas no constituyen recomendación operativa; `DIRECTED` condiciona el análisis; en grafos mixtos no se reclama una condición de Euler universal.
- **Ciclos:** el listado está limitado a cincuenta ciclos y un tope interno de exploración; no es enumeración exhaustiva en grafos grandes; el informe distingue “no se encontraron” de completitud exhaustiva.
- **Dijkstra:** requiere pesos no negativos; no se aplica Dijkstra con pesos desconocidos ni negativos; una ruta con total incompleto no se ordena como si el dato faltante valiera cero; cuando el criterio es costo y faltan datos, la interfaz advierte que no se puede ordenar con certeza.
- **Sesión:** contraseñas, roles, permisos, fotos, cambios y auditoría son simulados; no se imprimen contraseñas; no se persiste en localStorage salvo token simulado y fecha de inicio; no hay registro de correo verificado real; las contraseñas de prueba configuradas por el equipo no se revelan ni se incluyen.
- **Mapa:** OpenFreeMap requiere internet, navegador compatible con WebGL2, CSP adecuada y disponibilidad remota; los nodos sin coordenadas quedan fuera del mapa y reciben `Ubicación aproximada`; no se fabrican coordenadas; las etiquetas verificada/aproximada no sustituyen verificación.
- **Fotos:** una imagen ilustrativa no acredita el destino; `Foto`, `Foto referencial`, `Foto próximamente`, `Imagen ilustrativa`, licencias y créditos requieren revisión; no se inventan autores; las fotos del panel no salen del navegador; JPEG/PNG/WebP máximo 5 MB en maqueta.
- **Calidad:** no hay pruebas automáticas unitarias, de integración o E2E; no se ejecutaron Lighthouse ni pruebas con usuarios reales; no se miden rendimiento, encuestas, accesibilidad certificada, costos, adopción ni resultados turísticos; `lint` conserva warnings documentados; los navegadores, lectores de pantalla, dispositivos y tecnologías asistivas requieren verificación adicional.