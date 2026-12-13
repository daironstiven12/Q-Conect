# Integración real, etapa 1: cliente HTTP, autenticación y protección de rutas

Estado: **implementada y probada contra un backend aislado** (PostgreSQL local desechable).
No se probó contra Supabase ninguna operación de escritura (decisión D3). Las únicas
peticiones a la base real fueron lecturas públicas (`GET`).

Decisiones aplicadas:

- **D1:** el token se guarda en `sessionStorage`.
- **D2:** `features/gestion` y `features/admin` se conservan con responsabilidades
  separadas.
- **D3:** sin escrituras de prueba en producción.

## 1. Arquitectura HTTP

Hay un único cliente, `src/services/api/httpClient.ts`, y una sola instancia:
`apiClient` en `src/services/api/apiClient.ts`. No existe otro cliente.

| Aspecto | Comportamiento |
|---|---|
| Base | `VITE_API_URL` + `/api/v1`. Si está vacía, usa el mismo origen; en desarrollo Vite reenvía `/api` a `VITE_API_PROXY_TARGET`. |
| Métodos | `get`, `request(método, ruta, opciones)` con validación zod, y `send` para respuestas sin cuerpo (204 o 202). Admite GET, POST, PUT, PATCH y DELETE. |
| Cuerpo | JSON, o `FormData` para multipart (el navegador fija el `Content-Type`). |
| Token | Añade `Authorization: Bearer <token>` si hay sesión, salvo con `auth: false` (login, registro, recuperación). `credentials: 'omit'`: no usa cookies. |
| Tiempo máximo | `VITE_API_TIMEOUT_MS` (12 s por defecto). |
| Cancelación | Una señal externa (`AbortSignal`) se combina con el tiempo máximo, incluso si ya llegó cancelada. |
| Errores | `HttpError` con `code` y `status`. Por estado: 400/422 → `datos_invalidos`, 401 → `no_autenticado`, 403 → `sin_permiso`, 404 → `no_encontrado`, 409 → `conflicto`, 429 → `demasiadas_solicitudes`, 5xx → `error_servidor`. Además, `red`, `tiempo_agotado`, `cancelada` y `respuesta_invalida`. |
| Errores de campo | Un 422 (`detail: [{loc, msg}]`) se traduce a `fieldErrors` por nombre de campo. El backend no devuelve los valores enviados. |
| 401 | Si la petición llevaba token, el cliente avisa a `sessionStore.expire(token)`. La sesión se cierra **una sola vez** aunque fallen varias peticiones a la vez: solo expira si el token coincide con el guardado. |
| 403 | No cierra la sesión: es falta de permiso, no de autenticación. |

## 2. Variables de entorno

Frontend (`.env.local`, a partir de `.env.example`; sin secretos):

| Variable | Uso |
|---|---|
| `VITE_API_URL` | Origen del backend. Vacía en desarrollo (proxy). En producción, la URL https del backend; ese origen debe figurar en `CORS_ALLOWED_ORIGINS` del backend. |
| `VITE_API_PROXY_TARGET` | Backend al que el servidor de Vite reenvía `/api` (por defecto `http://127.0.0.1:8000`). |
| `VITE_API_TIMEOUT_MS` | Tiempo máximo por petición. |
| `VITE_USE_MOCKS` | **Ya no afecta la autenticación.** Solo el asistente (chatbot) lo usa. |

Backend (no se modificó su código):

| Variable | Desarrollo | Producción |
|---|---|---|
| `FRONTEND_BASE_URL` | `http://localhost:5173` | URL https pública del frontend, sin barra final |
| `FRONTEND_EMAIL_VERIFICATION_PATH` | `/verify-email` (predeterminado) | igual |
| `FRONTEND_PASSWORD_RESET_PATH` | `/reset-password` (predeterminado) | igual |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | 30 | 30 |

Si `FRONTEND_BASE_URL` está vacía, **el backend no envía los correos** de recuperación (solo
registra el error); las respuestas HTTP siguen siendo normales. El código de verificación no
depende de esta variable. Las rutas
`/verify-email` y `/reset-password` existen en el frontend; `/verificar-correo` y
`/restablecer-contrasena` redirigen a ellas. Las credenciales de Brevo no se tocaron.

## 3. Sesión y token (D1)

Archivo: `src/services/api/sessionStore.ts`.

- Se guarda solo `{token, expiresAt}` bajo la clave `qc-access-token` en `sessionStorage`.
  Sin contraseña ni datos del usuario; nada en `localStorage`.
- `expiresAt` sale de `expires_in` de `POST /auth/login`. El cliente descarta el token
  10 s antes del vencimiento para no enviar uno a punto de caducar.
- Persiste al recargar. Se borra al cerrar la pestaña o la sesión.
- Sin `sessionStorage` disponible (modo privado restringido), usa memoria.
- **No hay refresh token** ni endpoint de cierre: el cierre de sesión es local y el token
  sigue siendo válido en el servidor hasta su vencimiento. Cambiar la contraseña sí
  invalida todos los tokens, porque el backend los liga al hash de la contraseña.

**Seguridad (XSS):** cualquier script que se ejecute en la página puede leer
`sessionStorage`. La mitigación es no introducir XSS: React escapa el contenido, no se usa
`dangerouslySetInnerHTML` con datos del backend y no se cargan scripts de terceros en
tiempo de ejecución. Una cookie `httpOnly` eliminaría ese riesgo, pero exigiría cambiar el
contrato del backend, que no está autorizado.

## 4. Estado global de autenticación

Archivo: `src/features/auth/AuthProvider.tsx`. Estados: `inicializando`, `autenticado`,
`anonimo`, `expirada` y `error`.

- **Al cargar:** con un token vigente arranca en `inicializando` y pide `GET /auth/me` una
  sola vez (es seguro con StrictMode, gracias a una petición diferida y cancelable). Con un
  token vencido arranca en `expirada`; sin token, en `anonimo`.
- **Mientras dura `inicializando`**, las rutas protegidas muestran «Comprobando la
  sesión…». Nunca muestran la pantalla privada antes de confirmar al usuario.
- **Errores al comprobar:**
  - 401: la sesión se cierra (`expirada`).
  - 403, cuenta inactiva: la sesión se cierra (`anonimo`).
  - Red o 5xx: estado `error` con un botón «Reintentar»; el token se conserva.
- **Caducidad:** un temporizador cierra la sesión al llegar a `expiresAt`, y cualquier 401
  la cierra antes. Ambos casos llevan a `/sesion-caducada`, que conserva la página de origen
  para volver tras iniciar sesión.
- **Cierre voluntario:** primero navega a `/` y después borra el usuario. Así la página
  protegida que se abandona no redirige al inicio de sesión. La animación de salida conserva
  la página anterior con su ubicación antigua; `ProtectedRoute` no redirige desde esa copia.

## 5. Flujos

| Flujo | Endpoint | Comportamiento en la interfaz |
|---|---|---|
| Registro | `POST /auth/register` | Validación local primero. 409 → error en el campo de correo. 422 → mensajes en español por campo. Éxito → modal de verificación por código sobre el mismo formulario (ver «Verificación por código»). El rol lo fija el backend (`usuario`). |
| Inicio de sesión | `POST /auth/login` + `GET /auth/me` | 401 → «Correo electrónico o contraseña incorrectos.». 403 → cuenta inactiva. 429 → mensaje del backend. Éxito → página de origen o panel según el rol. |
| Verificación | `POST /auth/verify-email-code`, `POST /auth/resend-verification` | Código de seis dígitos en el modal del registro o en `/verify-email` sin token. `/verify-email?token=…` sigue verificando los enlaces enviados antes del cambio. |
| Recuperación | `POST /auth/forgot-password` | Respuesta neutra («Si la cuenta existe…»). Solo muestra error ante 429 o un fallo de red. |
| Restablecer | `POST /auth/reset-password` | Sin token: «enlace incompleto». 400: enlace inválido o vencido, con enlace para pedir otro. Éxito → inicio de sesión con aviso. |
| Perfil | `GET/PATCH /profile` | Edita el nombre y el apellido. |
| Cambiar contraseña | `POST /profile/change-password` | 400 → «La contraseña actual no es correcta.». Éxito → cierra la sesión y va al inicio de sesión con aviso (el token anterior deja de valer). |
| Cierre de sesión | — | Local: borra el token y va a `/`. |

Pendiente: `GET /auth/me` no devuelve `email_verified`, así que `correoVerificado` es `null`
hasta consultar `GET /profile`.

### Verificación por código

- **Componentes:** `features/auth/components/VerificacionCorreo.tsx` (`VerificacionCodigo` y `VerificacionCorreoModal`), `features/auth/verificacionPendiente.ts` (estado pendiente y tiempos) y estilos `vc-*` en `assets/styles/auth.css`.
- **Modal:** `role="dialog"`, `aria-modal`, foco atrapado y bloqueo del desplazamiento. No se cierra al pulsar fuera; la X o Escape piden confirmación («Seguir verificando» / «Salir por ahora»). Tras verificar, se cierra sin confirmar.
- **Código:** seis casillas numéricas con avance automático, retroceso, flechas, pegado del código completo y `autocomplete="one-time-code"`. «Verificar cuenta» se desactiva hasta completar los seis dígitos y durante el envío, para evitar dobles solicitudes.
- **Tiempos:** cuenta regresiva de 10 minutos y espera de 60 s para «Reenviar código». Reflejan los valores por defecto del backend, que es quien los hace cumplir.
- **Errores:** 400 → mensaje del backend (código incorrecto o vencido); 429 por intentos → pide un código nuevo; 503 en el reenvío → «No fue posible enviar el correo…». Si el registro responde `verification_email_sent: false`, el modal no dice que el correo se envió y permite reenviar de inmediato.
- **Continuar más tarde:** `{correo, enviadoEn}` se guarda en `sessionStorage` (`qc-verificacion-pendiente`), sin el código. El registro muestra «Continuar verificación» y `/verify-email` sin token ofrece el mismo panel tras pedir el correo.
- **Corregir correo:** el backend no permite cambiar el correo de una cuenta sin verificar. El modal vuelve al formulario para registrarse con el correo correcto; la cuenta anterior queda sin activar.
- **Capturas:** `docs/capturas/verificacion-*.jpg` (1366×768 y 375×812).

## 6. Protección de rutas, roles y permisos

Archivos: `src/features/auth/access.ts` (mapa único), `ProtectedRoute.tsx` y
`src/config/navigationRoles.ts`.

- Un `Acceso` combina `roles` y `permisos` con semántica «cualquiera de»; si están los dos,
  se exigen ambos.
- Los códigos son los 23 reales del backend (`PERMISOS` en `types.ts`). Una prueba unitaria
  comprueba que cada código usado exista en esa lista.
- Sin sesión, el usuario va a `/iniciar-sesion` con la página de origen. Sin permiso, va a
  `/sin-permiso`. Con la sesión vencida, a `/sesion-caducada`.
- **El backend sigue siendo la autoridad:** valida cada operación aunque la interfaz deje
  pasar.

| Ruta | Acceso (`ACCESOS`) | Requisito |
|---|---|---|
| `/perfil`, `/analisis` | `autenticado` | sesión iniciada |
| `/panel` | `panel` | rol `gestor_conectividad` o `superadministrador` |
| `/panel/gestor`, `/admin/gestion-conectividad/*` | `gestionConectividad` | rol gestor o superadministrador **y** alguno de `nodes.*`, `connections.*`, `media.manage`, `sources.manage`, `verifications.manage` |
| `/panel/gestor/destinos` | `gestorDestinos` | rol gestor o superadministrador y `nodes.create`, `nodes.update` o `nodes.delete` (el backend exige `nodes.*` para destinos y fotografías) |
| `/panel/gestor/conexiones` | `gestorConexiones` | rol gestor o superadministrador y `connections.*` |
| `/panel/gestor/fuentes` | `gestorFuentes` | rol gestor o superadministrador y `sources.manage` |
| `/panel/gestor/verificaciones` | `gestorVerificaciones` | rol gestor o superadministrador y `verifications.manage` |
| `/panel/superadmin`, `/panel/superadmin/usuarios` | `usuarios` | rol superadministrador y `users.read` |
| `/panel/superadmin/roles` | `roles` | rol superadministrador y `roles.manage` |
| `/panel/superadmin/permisos` | `permisos` | rol superadministrador y `permissions.manage` |
| `/panel/superadmin/catalogos` | `catalogos` | rol superadministrador y `system.manage` |
| `/panel/superadmin/auditoria` | `auditoria` | rol superadministrador y `audit.read` |

El menú del panel (`linksForUser`) muestra solo los enlaces que el usuario puede abrir.

Permisos por rol según el backend sembrado:

- `usuario`: `destinations.read`, `connections.read` y `profile.manage`.
- `gestor_conectividad`: los anteriores más `nodes.*`, `destinations.*`, `connections.*`,
  `media.manage`, `sources.manage` y `verifications.manage`.
- `superadministrador`: todos.

## 7. Ejecución local

```bash
# backend (otra terminal), con su .env
uvicorn app.main:app --reload
# frontend
cp .env.example .env.local
npm install
npm run dev        # http://localhost:5173
```

**Entorno aislado de pruebas** (el que se usó en esta etapa):

- Un clúster PostgreSQL 16 desechable con `database/Q_Conecta_schema_inicial.sql`.
- Un servidor SMTP/Brevo falso que guarda los correos en un archivo.
- El backend en el puerto 8001, con `DATABASE_URL` hacia ese clúster,
  `FRONTEND_BASE_URL=http://localhost:5175` y `ACCESS_TOKEN_EXPIRE_MINUTES` configurable.
- El frontend con `VITE_API_PROXY_TARGET=http://127.0.0.1:8001` (configuración
  `frontend-aislado` de `.claude/launch.json`).

Las cuentas de prueba se crearon solo en esa base desechable, con dominio `example.com`.

## 8. Pruebas

Comandos: `npm test`, `npx tsc -b`, `npx eslint src` y `npm run build`.

Unitarias (node `--test`, sin DOM):

- `httpClient.test.ts`: cabeceras, Bearer, `auth:false`, JSON y FormData, métodos, códigos
  401/403/404/409/422/429/5xx, aviso de 401 solo con token, tiempo máximo y cancelación.
- `sessionStore.test.ts`: guardado, vencimiento, borrado, `expire` idempotente, avisos y
  almacenamiento en memoria.
- `httpAuthService.test.ts`: login, 401, 403, registro 409, 422 por campo, `me` con 401,
  403 y error de red, cambio de contraseña y respuesta inválida.
- `access.test.ts`: decisiones de acceso, roles y permisos, y que no haya códigos
  inventados.

En el navegador, contra el backend aislado:

- registro (válido, validaciones y duplicado);
- verificación con el enlace del correo capturado (y su reutilización);
- inicio de sesión (válido, contraseña incorrecta y cuenta inactiva);
- persistencia al recargar, con un solo `/auth/me`;
- caducidad real con tokens de 1 minuto y con un token alterado (401);
- recuperación y restablecimiento con el enlace del correo, y rechazo de la contraseña
  anterior;
- edición del perfil y cambio de contraseña (actual incorrecta y éxito, con el token
  anterior invalidado);
- cierre de sesión desde `/perfil`;
- acceso por rol: `usuario`, gestor y superadministrador, más los 403 del backend.

## 9. Limitaciones conocidas

- No hay refresh token: a los 30 minutos hay que volver a iniciar sesión.
- El cierre de sesión es solo local: el token sigue vigente en el servidor hasta vencer.
- `/auth/me` no informa si el correo está verificado.
- El token en `sessionStorage` es legible por JavaScript (ver la sección 3).
- No hay pruebas de componentes con DOM: los flujos de pantalla se verificaron a mano en
  el navegador.
- `src/features/auth/mockAuthService.ts` queda como código heredado sin uso.
