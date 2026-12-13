Prompts de OpenCode por fase: frontend de Q-Conecta
Dec 9, 2026 · @ds444
Un prompt por cada fase del plan de frontend, listo para pegar en OpenCode.
Cómo usar estos prompts
Cada persona copia el CONTEXTO BASE y, debajo, el prompt de su fase.
Trabaja en la rama indicada y no hace commit hasta revisar el resultado en el navegador.
Al terminar usa el prompt de revisión (al final) antes de abrir el Pull Request.
Los prompts usan las suposiciones de la sección 11 del plan de fases. Si el grupo decide otra cosa, se cambia en el prompt.
Contexto base
Se pega al inicio de todos los prompts.
CONTEXTO BASE

Proyecto: Q-Conecta, web turística de Quibdó y sus alrededores (Chocó). Vite + React + TypeScript. Repositorio en GitHub: se trabaja en una rama por fase y se entrega por Pull Request hacia main.
Alcance: solo frontend. No existe backend ni base de datos todavía; todo dato sale de datos de prueba (src/mocks) a través de la capa de servicios (src/services). Cuando el backend exista, se cambia esa capa y las pantallas no se tocan.
Roles del sistema: Usuario, Administrador y Superadministrador.
Diseño: usa las variables de color y los estilos que ya existen en src/assets/styles (verde oscuro, crema y dorado). Textos de la interfaz en español, con tildes y signos ¿ ¡. Debe verse bien en celular y computador, con etiquetas en los formularios, uso con teclado y buen contraste.
No toques: public/maplibre-*.mjs, DESTINOS.md ni public/images/CREDITS.md.

Reglas de trabajo
1. Primero lee el código existente y reutiliza lo que ya hay (componentes, estilos, utilidades) antes de crear algo nuevo.
2. Haz solo lo que pide esta fase. No cambies otras pantallas, textos ni estilos.
3. No instales dependencias nuevas sin avisarme antes y explicar por qué.
4. No hagas commits ni push; los hago yo.
5. Si una decisión depende del backend, usa la suposición indicada y márcala con un comentario TODO(backend).
6. Al terminar ejecuta npm run lint, npm run typecheck y npm run build, y corrige lo que falle.
7. Prueba en el navegador a 1920, 1280, 1024 y 390 px de ancho. Dime qué probaste y qué no pudiste probar.
8. Entrega la lista de archivos creados o modificados y los pasos para probar.
Fase 0. Preparación del equipo
Rama: fase-0-preparacion.
[CONTEXTO BASE]

FASE 0: Preparación del equipo. Rama: fase-0-preparacion.

Tareas
1. Crea .github/workflows/ci.yml: en cada Pull Request y en cada push a main, con Node LTS, npm ci, npm run lint, npm run typecheck y npm run build. Usa caché de npm.
2. Crea .github/pull_request_template.md con una lista de comprobación: qué fase es, qué se hizo, capturas en celular y computador, lint/typecheck/build en verde, sin claves ni .env, pantallas probadas.
3. Crea .env.example con estas variables y un comentario de una línea por cada una, sin valores reales: VITE_USE_MOCKS=true, VITE_API_URL=http://localhost:3000, y opcionales comentadas VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY (solo la clave pública).
4. Revisa .gitignore: debe ignorar .env y .env.* (excepto .env.example), node_modules, dist, dev-dist, .vite, logs y archivos de editor. Muéstrame lo que cambiaste.
5. Crea CONTRIBUTING.md en español: cómo clonar y ejecutar, cómo nombrar ramas (fase-N-nombre), formato de commits (tipo: descripción corta), cómo abrir un Pull Request, cómo pedir revisión, y los pasos manuales para proteger main en GitHub (Settings, Branches: exigir Pull Request, 1 aprobación y que pase el CI).
6. Documenta en el README, en una sección corta, la estructura de carpetas por módulo (src/features/<modulo>) y enlaza CONTRIBUTING.md.

Criterio de término: lint, typecheck y build pasan localmente, el YAML del workflow es válido y los archivos nuevos no contienen secretos.
Fase 1. Cuentas y acceso
Rama: fase-1-cuentas. Es la fase del login, el registro y la recuperación de contraseña.
[CONTEXTO BASE]

FASE 1: Cuentas y acceso. Rama: fase-1-cuentas. Carpeta: src/features/auth.

Objetivo: login, registro, olvidé mi contraseña, restablecer contraseña, verificar correo y perfil, con rutas protegidas por rol. Mientras no haya backend, usa un servicio de cuentas simulado detrás de una interfaz AuthService (métodos: iniciarSesion, registrar, cerrarSesion, solicitarRecuperacion, restablecerContrasena, reenviarVerificacion, obtenerSesion, actualizarPerfil, cambiarContrasena), para poder reemplazarlo luego por el real sin tocar las pantallas.

Pantallas y rutas
- /iniciar-sesion: correo, contraseña, botón mostrar/ocultar contraseña, enlace «¿Olvidaste tu contraseña?» y enlace al registro.
- /registro: nombres, apellidos, correo, contraseña y confirmar contraseña.
- /olvide-contrasena: pide el correo y siempre muestra el mismo aviso («si la cuenta existe, enviamos un mensaje»).
- /restablecer-contrasena: nueva contraseña y confirmación (en la simulación se llega con un token de prueba en la URL).
- /verificar-correo: aviso de que se envió el mensaje y botón para reenviar con espera de 30 segundos.
- /perfil: ver y editar nombres y apellidos, cambiar contraseña y cerrar sesión.
- /sin-permiso: si no existe todavía, crea una página sencilla (la Fase 3 la mejorará).

Reglas
- Validación antes de enviar: correo con formato válido; contraseña de mínimo 8 caracteres con una mayúscula y un número; las dos contraseñas deben coincidir. Mensajes de error junto a cada campo y un mensaje general si falla el envío. Usa la librería de formularios que ya exista; si no hay, propónme react-hook-form y zod antes de instalarlas.
- Nunca reveles si un correo existe o no. Nunca guardes ni imprimas contraseñas en el navegador ni en la consola.
- Botón deshabilitado y con indicador de carga mientras se envía. Tras 5 intentos fallidos, espera de 30 segundos (solo aviso visual; el bloqueo real es del backend).
- Estados que debes simular y mostrar bien: credenciales incorrectas, cuenta deshabilitada, correo sin verificar, sesión vencida y error de red.
- AuthProvider con useAuth (usuario, rol, estado de carga, métodos). La sesión sobrevive a recargar la página (guarda solo un token de sesión simulado, nunca la contraseña).
- Rol como tipo: 'usuario' | 'administrador' | 'superadministrador'.
- Componente ProtectedRoute con prop roles: sin sesión lleva a /iniciar-sesion recordando a dónde iba; con sesión pero sin rol lleva a /sin-permiso.
- Después de iniciar sesión: el Usuario va al inicio; el Administrador y el Superadministrador van a /panel (puede ser una página provisional hasta las Fases 6 y 7).
- Header: agrega un botón «Iniciar sesión» (sin sesión) o un menú de cuenta con Perfil, Panel (solo administradores) y Cerrar sesión. No rompas el header transparente que pasa a píldora, ni su versión móvil.
- Cuentas de prueba (solo en el servicio simulado, documentadas en el README): usuario, administrador y superadministrador, más una cuenta deshabilitada y una sin verificar.
- Accesibilidad: label en cada campo, autocomplete correcto (email, current-password, new-password), foco en el primer error, uso completo con teclado.

Criterio de término
- Se recorre el ciclo completo (registrarse, verificar, entrar, olvidar y restablecer contraseña, cerrar sesión) con los datos de prueba.
- Un usuario sin el rol adecuado no abre /panel ni escribiendo la dirección.
- Todos los estados de error se ven y se entienden en celular y computador.
Fase 2. Datos de prueba y conexión con el backend
Rama: fase-2-datos.
[CONTEXTO BASE]

FASE 2: Datos de prueba y conexión con el backend. Rama: fase-2-datos. Carpetas: src/types, src/services, src/mocks.

Objetivo: que ninguna pantalla lea src/mocks directamente. Todas piden los datos a servicios con una interfaz fija; un servicio entrega datos de prueba y otro llama a la API real, y una variable de entorno elige cuál (VITE_USE_MOCKS=true usa datos de prueba; VITE_API_URL es la dirección de la API).

Tareas
1. Tipos TypeScript (en camelCase) para estas entidades:
   - Destino: id, nombre, descripcion, categoriaId, municipioId, referenciaUbicacion, latitud, longitud, altitudM?, precisionGpsM?, observaciones?, activo, fechaCreacion, fechaActualizacion, imagenes.
   - Conexion: id, origenId, destinoId, medioTransporteId, distanciaKm?, tiempoMinutos?, costoCop?, direccionalidad ('unidireccional' | 'bidireccional' | 'no_determinada'), disponibilidad ('disponible' | 'no_disponible' | 'condicionada' | 'no_determinada'), condicionesRecorrido?, descripcion?, observaciones?, activo, fechas, imagenes, estadoVerificacion?.
   - Catálogos (id, nombre, descripcion?): Categoria, MedioTransporte, EstadoVerificacion (verificado en campo, con fuente oficial, con fuente confiable, parcialmente verificado, pendiente, información contradictoria), TipoFuente; además Municipio (con departamentoId) y Departamento.
   - Usuario: id, nombres, apellidos, correo, rol, habilitado, fechas.
   - Imagen: id, url, nombreArchivo, tipoMime, tamanoBytes, fechaCarga.
   - Recoleccion: id, destinoId, conexionId?, responsable, fechaRecoleccion, estadoVerificacionId, fuentes, observaciones.
   - EventoAuditoria: id, usuarioId?, accion, entidad, registroId, detalle, fechaEvento.
2. Un servicio por tema (destinos, conexiones, catalogos, usuarios, imagenes, recolecciones, auditoria) con la interfaz listar(filtros), obtener(id), crear, actualizar y desactivar. Implementación mock (sobre los datos actuales) e implementación http (fetch con VITE_API_URL, tiempo límite, errores normalizados en un tipo AppError con código, mensaje y errores por campo, y un lugar para añadir el token de sesión).
3. Adapta los datos actuales: los 17 destinos y sus conexiones pasan a los tipos nuevos. Los campos que hoy no existen (municipio, medio de transporte, sentido, disponibilidad) se rellenan con valores razonables y marcados TODO(datos). No inventes distancias, tiempos ni costos: déjalos vacíos si no están en DESTINOS.md.
4. Hooks para las pantallas (por ejemplo useDestinos y useConexiones) con estados de carga, error y vacío. Si no hay una librería de datos instalada, propón TanStack Query antes de instalarla; si no, hooks propios.
5. Componentes mínimos de estado reutilizables: cargando, error con botón de reintentar y sin resultados.
6. Migra Destinos, Mapa Turístico y Rutas a estos servicios sin cambiar su aspecto ni su comportamiento.
7. Los servicios mock deben simular una demora corta, guardar los cambios en memoria (crear, editar, desactivar) y registrar un EventoAuditoria por cada cambio, para que luego los paneles y la auditoría funcionen.
8. Escribe docs/CONTRATO_API.md con la propuesta de endpoints REST (GET, POST y PATCH de destinos, conexiones, catálogos, usuarios, imágenes, recolecciones y auditoría), ejemplos de respuesta en JSON, formato de errores y paginación (page, pageSize, total). Márcalo como propuesta para revisar con backend.

Criterio de término
- Cambiar VITE_USE_MOCKS alterna entre datos de prueba y API sin editar pantallas (con la API apagada se ve el estado de error con reintento).
- No queda ningún import de src/mocks fuera de src/services.
- El sitio público se ve y funciona igual que antes.
Fase 3. Componentes comunes y menús por rol
Rama: fase-3-componentes.
[CONTEXTO BASE]

FASE 3: Componentes comunes y menús por rol. Rama: fase-3-componentes. Carpetas: src/components/ui, src/components/layout.

Objetivo: piezas reutilizables para los paneles y la navegación según el rol, para que nadie repita trabajo.

Tareas
1. Componentes en src/components/ui, con las variables de color existentes: Boton (variantes principal, secundario y peligro; estado cargando), CampoTexto, CampoArea, Selector, CasillaVerificacion, Interruptor (para activo/inactivo), Tabla (orden por columna, paginación, estado de carga y vacío, y versión móvil legible), Modal y ModalConfirmacion, Aviso (avisos de éxito, error e información con aria-live), Insignia (variantes para verificación, disponibilidad y activo/inactivo), EstadoVacio, EstadoError, Cargando y Paginacion.
2. Formularios: un contenedor con validación y mensajes de error junto a cada campo, compatible con la librería de formularios que ya use el proyecto (si ya existe la de la Fase 1, reutilízala).
3. Layout de paneles en src/components/layout: PanelLayout con menú lateral y encabezado propio (distinto del header del sitio público); en celular el menú es plegable con botón. Debe mostrar el nombre y el rol de la persona y el botón de cerrar sesión.
4. Menú por rol: una configuración única (rol y lista de enlaces) que usan el header público y el panel: público, Administrador y Superadministrador. Los enlaces que el rol no puede ver no se muestran.
5. Páginas: /sin-permiso (403) y la de no encontrada (404), con aspecto cuidado y botón para volver.
6. Una página de muestra /guia-componentes que solo exista en desarrollo (import.meta.env.DEV), con cada componente y sus variantes.
7. Accesibilidad: foco visible, Escape cierra los modales, foco atrapado dentro del modal, roles ARIA correctos en tabla y avisos.

Criterio de término
- Cada componente aparece en /guia-componentes y funciona con teclado.
- Los paneles usan PanelLayout y no el header público.
- Todo se ve bien a 390 px y a 1920 px.
Fase 4. Planificador de rutas
Rama: fase-4-rutas.
[CONTEXTO BASE]

FASE 4: Planificador de rutas. Rama: fase-4-rutas. Archivos: la página de Rutas y src/utils/graph.ts.

Objetivo: hoy, al elegir origen y destino, se ve el mapa completo. Cambia esto: al elegir ambos, muestra solo los dos nodos y la o las conexiones (aristas) que los unen, con sus datos. Reutiliza los algoritmos y el grafo que ya existen.

Tareas
1. Vista de resultado (componente RutaResultado): dos nodos circulares con la foto o el placeholder del destino y su nombre, unidos por la arista. Dibújalo en SVG responsive, con role y texto alternativo.
2. Cada arista muestra: ícono y nombre del medio de transporte, tiempo (min o h:min), distancia (km), costo (COP o «sin dato»), disponibilidad (insignia), condiciones del recorrido e insignia de verificación. Los valores vacíos se muestran como «sin dato».
3. Sentido: si la conexión es unidireccional, flecha solo hacia el destino; si es bidireccional, flecha doble; si es no determinada, línea sin flecha y aviso «sentido no confirmado». Nunca se asume que una conexión funciona en ambos sentidos.
4. Varias conexiones entre el mismo par: dibuja las aristas separadas (curvas) y lista tarjetas comparables debajo; al elegir una tarjeta se resalta su arista.
5. Si no hay conexión directa: calcula el camino con el grafo dirigido (respetando sentidos) y muéstralo como cadena de nodos con las aristas de cada tramo, más el total de tiempo y distancia (sumando solo los datos disponibles y avisando si faltan).
6. Criterios de orden: menor tiempo, menor distancia, menos tramos y menor costo. Cambiar el criterio reordena las alternativas.
7. Selector de medio de transporte: construye los chips desde el catálogo de medios que entrega el servicio (no escribas la lista a mano). Deja un TODO(backend) para el subtipo de vehículo (carro, moto, bicicleta, a pie), que aún no está decidido.
8. Mensajes claros: sin ruta, origen igual a destino, datos incompletos y error de carga.
9. Botón «Ver en el mapa» que abre el Mapa Turístico con la ruta resaltada (por parámetros en la URL) y botón «Intercambiar origen y destino».
10. La selección (origen, destino y criterio) queda en la URL para poder compartir el enlace.

Criterio de término
- Quibdó y Tutunendo muestran una conexión con sus datos.
- Un par sin conexión muestra el mensaje correcto.
- Con varias conexiones se pueden comparar y cambiar el criterio reordena.
- Se ve y se usa bien en celular.
Fase 5. Destinos y su detalle
Rama: fase-5-destinos.
[CONTEXTO BASE]

FASE 5: Destinos y su detalle. Rama: fase-5-destinos. Carpetas: src/features/destinations y src/features/pages.

Tareas
1. Página de detalle /destinos/:id (revisa DestinoDetallePage): galería de fotos con visor ampliado (teclado y gestos), descripción, categoría, municipio, referencia de ubicación, mapa pequeño con el punto, observaciones, insignia de verificación y las conexiones que salen de ese destino (con medio, tiempo y enlace para verla en Rutas).
2. Estados de foto: foto, foto referencial y «Foto próximamente» (reutiliza cardImage y DestinoPlaceholder). Créditos de la foto visibles.
3. Aviso visible de «datos por verificar» cuando el destino o sus conexiones no estén verificados.
4. En Destinos: filtros por categoría y municipio combinables con el buscador, con orden por nombre; los filtros viven en la URL. Los destinos inactivos no se muestran al público.
5. Botón para compartir el enlace (Web Share API, con copiar enlace como alternativa) y título de la página con el nombre del destino.
6. Destino inexistente o inactivo: página de no encontrado, sin errores en consola.
7. Botón «Reportar un dato incorrecto» que abre un formulario simple (con servicio simulado) con tipo de problema y comentario.

Criterio de término
- Cada destino abre su página; los filtros funcionan juntos y se conservan al recargar.
- Un destino sin foto, sin descripción o inactivo no genera errores.
- Todo se ve bien en celular.
Fase 6. Panel del Administrador
Rama: fase-6-admin. Requiere las Fases 1, 2 y 3 ya integradas.
[CONTEXTO BASE]

FASE 6: Panel del Administrador. Rama: fase-6-admin. Carpeta: src/features/admin.

Objetivo: zona privada (rutas bajo /panel/admin) para que el Administrador mantenga la información que ya existe. Solo entran los roles Administrador y Superadministrador (usa ProtectedRoute). Usa los componentes de la Fase 3 y los servicios de la Fase 2.

Pantallas
1. Resumen: conteos de destinos, conexiones, usuarios y datos pendientes de verificar.
2. Destinos: tabla con búsqueda, filtros por categoría, municipio y estado, orden y paginación. Formulario de edición con nombre, descripción, categoría, municipio, referencia de ubicación, latitud y longitud (con un mapa para hacer clic y ubicar el punto, reutilizando el componente de mapa existente), altitud, precisión y observaciones. Interruptor para activar o desactivar con confirmación. No hay botón de borrar.
3. Conexiones: tabla y formulario de edición (medio, distancia, tiempo, costo, sentido, disponibilidad, condiciones y descripción). Activar o desactivar con confirmación.
4. Fotos: subir, ver y quitar fotos de un destino o de una conexión, con vista previa antes de subir. Acepta solo JPG, PNG y WebP, máximo 5 MB (TODO(backend): confirmar el límite). La subida usa el servicio simulado.
5. Verificación: ver y cambiar el estado de verificación y la fuente de cada dato, con el historial de recolecciones.
6. Usuarios: tabla con búsqueda para habilitar o deshabilitar cuentas con rol Usuario.

Reglas
- Validar: coordenadas dentro de rango, números no negativos, origen distinto de destino y aviso de posibles nombres duplicados.
- Aviso de éxito o error en cada acción, y advertencia si se sale con cambios sin guardar.
- Cada cambio queda registrado en la auditoría simulada.
- Sin acceso para el rol Usuario ni para visitantes, incluso escribiendo la dirección.

Criterio de término
- Se edita, activa y desactiva un destino y una conexión de punta a punta con los datos de prueba, y el cambio se ve en el sitio público.
- Los errores de validación aparecen junto al campo.
- Todo se ve bien en celular.
Fase 7. Panel del Superadministrador
Rama: fase-7-superadmin. Requiere las Fases 1, 2, 3 y 6.
[CONTEXTO BASE]

FASE 7: Panel del Superadministrador. Rama: fase-7-superadmin. Carpeta: src/features/superadmin.

Objetivo: rutas bajo /panel/superadmin, accesibles solo al rol Superadministrador. Reutiliza los formularios y tablas de la Fase 6; no repitas código.

Pantallas
1. Nuevo destino: formulario completo con mapa para ubicar el punto. Avisa si ya existe un destino con un nombre parecido.
2. Nueva conexión: elegir origen, destino y medio, y llenar distancia, tiempo, costo, sentido, disponibilidad y condiciones. Permite varias alternativas entre el mismo par de destinos y avisa solo si ya existe una conexión idéntica para el mismo medio.
3. Catálogos: un componente genérico, configurado por catálogo, para crear, editar y desactivar categorías, municipios, departamentos, medios de transporte, estados de verificación y tipos de fuente. No permitir desactivar un elemento en uso sin confirmación y aviso de cuántos registros lo usan.
4. Usuarios y roles: crear Administradores, cambiar el rol de una cuenta y habilitar o deshabilitar cuentas. Confirmación antes de cambiar un rol. Impedir que el Superadministrador se quite su propio rol por accidente.
5. Auditoría: lista de eventos con filtros por usuario, acción, entidad y fecha, y detalle del evento (JSON legible). Solo lectura.

Reglas
- Todo cambio se registra en la auditoría simulada.
- Un Administrador que intente abrir estas rutas va a /sin-permiso.

Criterio de término
- Se crea un destino y una conexión nuevos y aparecen en el sitio público.
- Un cambio de rol se refleja la próxima vez que esa persona inicia sesión.
- La auditoría muestra los cambios hechos desde ambos paneles.
Fase 8. Chatbot (interfaz)
Rama: fase-8-chatbot.
[CONTEXTO BASE]

FASE 8: Chatbot (interfaz). Rama: fase-8-chatbot. Carpeta: src/features/chatbot.

Objetivo: botón flotante en las pantallas públicas que abre una ventana de chat sobre turismo en Quibdó y el Chocó (cultura, comida, lugares, rutas y fiestas). Solo interfaz: la inteligencia la pone el backend. Nunca pongas claves de IA en el frontend.

Tareas
1. Servicio ChatService con la interfaz enviar(mensaje, historial), que devuelve la respuesta completa o por partes. Implementación mock y http (VITE_API_URL), elegida por VITE_USE_MOCKS.
2. El mock responde buscando palabras clave en los destinos de los datos de prueba. Si la pregunta no tiene que ver con turismo local, responde con un mensaje de cortesía que invita a preguntar por lugares, cultura, comida o rutas.
3. Botón flotante abajo a la derecha, con espacio de seguridad en celular, que no tape el footer, el aviso de modo sin conexión ni el aviso de actualización de la web.
4. Ventana de chat: burbujas del usuario y del asistente, campo de texto (Enter envía, Shift+Enter hace salto de línea, máximo 500 caracteres), indicador de «escribiendo», botón para reiniciar la conversación y botón para cerrar. En celular ocupa casi toda la pantalla.
5. Sugerencias rápidas al abrir (por ejemplo «¿Qué puedo visitar cerca de Quibdó?»).
6. Las respuestas pueden incluir enlaces solo a rutas internas del sitio (destinos y rutas). Renderiza el texto de forma segura, sin HTML crudo.
7. Estados: error con reintento, límite de uso (espera), sin conexión y respuesta lenta.
8. Accesibilidad: el botón y la ventana se manejan con teclado, Escape cierra, el foco vuelve al botón y los mensajes nuevos se anuncian con aria-live.
9. La conversación se conserva mientras la pestaña esté abierta (sessionStorage). No guardes datos personales.

Criterio de término
- El chat abre y cierra con mouse, teclado y celular sin tapar contenido importante.
- Una pregunta fuera de tema recibe el mensaje de cortesía; una pregunta sobre un destino recibe una respuesta con enlace.
- Los estados de error se ven.
Fase 9 (opcional). Navegación guiada
Rama: fase-9-navegacion. Requiere la Fase 4.
[CONTEXTO BASE]

FASE 9 (opcional): Navegación guiada. Rama: fase-9-navegacion.

Aviso: el modelo de datos solo guarda distancia y tiempo de cada conexión, no el recorrido exacto. Por eso hay dos versiones; haz primero la 1.

Versión 1
1. En el resultado de una ruta, botón «Seguir mi posición» que pide el permiso de ubicación con un mensaje claro previo.
2. Muestra la posición de la persona en el Mapa Turístico (watchPosition con precisión y frecuencia razonables) y detén el seguimiento al salir de la pantalla.
3. Muestra la distancia en línea recta al destino y un tiempo restante estimado (proporcional a la distancia que falta frente a la distancia total), rotulado como estimación.
4. Maneja estos casos, cada uno con su mensaje: permiso denegado, ubicación no disponible, tiempo de espera agotado, página sin HTTPS y baja precisión.
5. Aviso de que los tramos por río pueden no tener indicaciones precisas.

Versión 2 (solo detrás de una bandera y si la conexión trae un campo trazado)
1. Define en los tipos un campo opcional trazado (lista de coordenadas) y márcalo TODO(backend). Para pruebas, genera un trazado simulado de una conexión como una línea entre las coordenadas de sus dos destinos, rotulado claramente como dato de prueba.
2. Dibuja el trazado, muestra el siguiente punto y la distancia hasta él, y avisa si la persona se aleja más de 50 m del trazado (calcula distancias con la fórmula de haversine, sin librerías nuevas).

Criterio de término
- La versión 1 funciona en celular con el permiso concedido y con el permiso negado.
- Sin HTTPS aparece el aviso en vez de un error.
Fase 10. Calidad y publicación
Rama: fase-10-calidad. Se hace por bloques y al final.
[CONTEXTO BASE]

FASE 10: Calidad y publicación. Rama: fase-10-calidad. Hazlo por bloques y avísame antes de instalar dependencias.

Bloques
1. Pruebas automáticas (propón Vitest y Testing Library y espera mi aprobación): graph.ts (camino más corto, sentidos y múltiples conexiones), validaciones de formularios, ProtectedRoute con cada rol y filtros de Destinos.
2. Pruebas de recorrido de punta a punta de lo principal (propón Playwright): inicio, destinos, ruta, login y panel.
3. Accesibilidad: revisa contraste, foco visible, uso con teclado, textos alternativos y etiquetas de formularios; corrige lo que encuentres y dame la lista.
4. Rendimiento: carga diferida (React.lazy) de paneles, chatbot y mapa; peso de imágenes y videos; reporte de Lighthouse en celular antes y después.
5. Publicación en GitHub Pages: configurar base en vite.config.ts; que el router funcione al recargar rutas internas (404.html o HashRouter, dime cuál recomiendas y por qué); que el service worker y el manifest funcionen con esa base; y un workflow de despliegue con las variables de entorno de producción como secretos del repositorio.
6. Revisa los textos legales, el aviso de datos por verificar, los créditos de imágenes y que no haya claves ni archivos .env en el repositorio.
7. Actualiza el README: funciones nuevas, roles, cuentas de prueba, variables de entorno, scripts y cómo contribuir.

Criterio de término: la web publicada recorre sus flujos principales sin errores de consola; lint, typecheck, build y pruebas pasan; el README está al día.
Prompt de revisión (para cualquier fase)
Se usa al terminar cada fase, antes de abrir el Pull Request. Pega en el hueco la ficha de la fase (pantallas, reglas y criterio de término).
[CONTEXTO BASE]

REVISIÓN DE FASE. Rama: <nombre de la rama>. Revisa el trabajo de esta fase como un revisor exigente y NO modifiques archivos.

Contrasta el código con esta lista (pega aquí la ficha de la fase) y devuélveme una tabla: requisito | cumple / parcial / no cumple | evidencia (archivo y línea) | qué falta.

Además revisa: cambios fuera del alcance de la fase, secretos o claves en el código, textos sin tildes o en inglés, accesibilidad básica, código duplicado de componentes que ya existen, estados de carga, error y vacío, y el comportamiento en 390 px.

Termina con una lista de lo que debe corregirse antes del Pull Request, ordenada por importancia.
