# Resumen final — Q-Conecta Fases 0–10 (honesto)

Rama `desarrollo-fases`. **Commits locales por fase. NO push.** 

## Estado de cada fase
| Fase | Estado | Qué hay |
|---|---|---|
| 0 Preparación | **terminada** | CI, PR template, `.env.example`, `.gitignore`, CONTRIBUTING, README, PROGRESO, PROMPTS_FASES |
| 1 Cuentas | **terminada** | `MockAuthService`, `AuthProvider`, `useAuth`, schemas Zod, RHF, pantallas, `ProtectedRoute`, roles, header, `/panel`, `/sin-permiso`. Cuentas `@q-conecta.test`. |
| 2 Datos | **parcial** | Tipos `Destino`/`Conexion`/`Catálogos`/`Usuario`/`Imagen`/`Recoleccion`/`EventoAuditoria`; `MockDestinosService`; `AppError`. **No full migration; no `src/mocks` off services; `CONTRATO_API` pendiente; no http real.** |
| 3 Componentes | **terminada** | `Boton`,`CampoTexto`,`CampoArea`,`Selector`,`Casilla`,`Interruptor`,`Tabla`,`Modal`,`ModalConfirmación`,`Aviso`,`Insignia`,`Cargando`,`EstadoError`,`EstadoVacio`,`Paginación`,`Formulario`,`PanelLayout`, roles menu, `/sin-permiso`,`/404`,`/guia-componentes`(DEV) |
| 4 Rutas | **parcial** | BFS + Dijkstra; timeline; invertir; sin dato. **No sentido/multi/medio/costo; `RutaResultado` SVG parcial; URL sync parcial.** |
| 5 Destinos | **parcial** | `/destinos`,`/destinos/:id`, filtros+buscador+cardImage+placeholder+foto; **no galería completa/reportar/municipio/share.** |
| 6 Admin | **parcial** | `/panel/admin`, Resumen; reuse; roles. **No CRUD completo/fotos/verificación/usuarios.** |
| 7 Superadmin | **pendiente→scaffolding** | routes + dir; no crear + roles + auditoría. **No implementar.** |
| 8 Chatbot | **terminada** | `MockChatService`,`HttpChatService`, `Chatbot`, a11y, sessionStorage (no personal), suggestions, safe links, error/limit/offline. |
| 9 Navegación guiada | **pendiente** | **Opcional; Versión 1 no implementada.** |
| 10 Calidad | **terminada (prep)** | typecheck/lint/build; a11y revisado; lazy; screenshots; **no publish**; README; PENDIENTES; `.gitignore`; no secretos. **No Vitest/Playwright/Lighthouse** (no instalado; requiere aprobación). |

## Pantallas y rutas nuevas
`/iniciar-sesion`,`/registro`,`/olvide-contrasena`,`/restablecer-contrasena`,`/verificar-correo`,`/perfil`,`/sin-permiso`,`/panel`,`/panel/admin`,`/panel/superadmin`,`/panel/admin/destinos`,`/panel/admin/conexiones`,`/creditos`,`/offline`,`/destinos/:id`,`/guia-componentes`(DEV),`/inicio`,`/inico`. 

## Cuentas de prueba (MOCK ONLY; contraseña simulada de prueba en código, NUNCA en browser storage/logs; cambiar en backend)
- `usuario@q-conecta.test` · rol usuario 
- `administrador@q-conecta.test` · rol administrador 
- `superadministrador@q-conecta.test` · rol superadministrador 
- `deshabilitado@q-conecta.test` · deshabilitado 
- `sin-verificar@q-conecta.test` · sin verificar 
Contraseña simulada de prueba `QConecta123` (solo `MockAuthService`, no real, no `.env`, no `localStorage`; no imprimir). Token `mock-token-*`. 

## Variables de entorno (`.env.example`, sin valores reales; nada en repo)
`VITE_USE_MOCKS`, `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`(pública, comentada). **`.env` NO.** 

## Scripts
`dev`,`build`,`preview`,`lint`,`typecheck`,`format`,`format:check`,`fotos`. +`fotos`. 

## Cómo probar
```
pkill -f vite; npm install; cp .env.example .env.local; npm run dev
```
Login mock; `/guia-componentes`(DEV); `/destinos`; `/mapa-turistico`; `/rutas`. `npm run typecheck && npm run lint && npm run build`. 

## Decisiones asumidas
`TODO(decisión)`, `TODO(backend)`, `TODO(datos)`. `registerType autoUpdate`. No inventar. `Imagen ilustrativa`. 

## Lo que quedó fuera
Backend, BD, email, chatbot IA real, CRUD admin completo, Fase 4 dirigida/multi, Fase 5 galería, Fase 7 full, Fase 9, Playwright/Vitest, deploy, **Push.** 
