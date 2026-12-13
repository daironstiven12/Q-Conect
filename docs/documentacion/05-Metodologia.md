# METODOLOGÍA

## Enfoque

Desarrollamos un enfoque **iterativo, incremental y verificable**. Cada fase reutiliza el frontend existente, implementa solo lo solicitado, conserva datos simulados, ejecuta `typecheck`, `lint`, `build` y verificación de navegador cuando corresponde, y declara lo no realizado. No afirmamos estudios con usuarios, encuestas, muestreos, experimentos, mediciones ni validación de campo. Los requisitos proceden de instrucciones del equipo, `README`, `AGENTS`, `docs`, `package`, código y componentes existentes.

Organizamos `src/features`, `src/components`, `src/utils`, `src/mocks`, `src/services`, `src/types`, `src/config`, `src/app`. Separamos cálculo puro de presentación; datos simulados permanecen detrás de servicios; pantallas no contactan backend. No reiniciamos proyecto, no migramos tecnología, no borramos archivos ajenos, no instalamos dependencias, no hacemos commits ni push. **No modificamos `src/` en esta tarea documental.** No tocamos `public/maplibre-*.mjs`, `DESTINOS.md`, `public/images/CREDITS.md`, `public/Logo.png`. 

## Fases 0 a 10 `docs/PROGRESO`

- **Fase 0 Preparación:** `CONTRIBUTING`, `.github`, `.env.example`, `.gitignore`, `README`, `docs`, CI, PR, `lint`,`typecheck`,`build`. 
- **Fase 1 Cuentas:** `MockAuthService`, `AuthProvider`, `ProtectedRoute`, `schemas`, roles, login, registro, perfil, reset, verify. 
- **Fase 2 Datos:** tipos + `MockDestinosService`, `AppError`, mocks, pendientes; migración incompleta. 
- **Fase 3 Componentes:** `ui`, `Campo`, `Selector`, `Tabla`, `Modal`, `Paginacion`, `Panel`, `navigationRoles`, `Guia`. 
- **Fase 4 Rutas:** BFS + Dijkstra. 
- **Fase 5 Destinos:** `/destinos`, `/destinos/:id`, fotos, verificación. 
- **Fase 6 Panel gestor.** 
- **Fase 7 Superadmin.** 
- **Fase 8 Chatbot.** 
- **Fase 9 Navegación guiada:** pendiente. 
- **Fase 10 Calidad:** verificación + publicación preparada, no publicación. 

## Fases adicionales A a G

- **Fase A Roles, permisos y sesión.** `usuario`,`gestor_conectividad`,`superadministrador`. **16 permisos.** `usuario`. `gestor`. `super`. 
- `nombre`,`apellido`. 
- **Fase B.** 
- **Fase C.** 
- **Fase D.** 
- **Fase E.** 
- **Fase F.** 
- **Fase G.** 

## Detalle por fase

**Fase A.** Se elimina `administrador`. `/panel/gestor`. `/panel/admin`. `/reset-password`. `/restablecer-contrasena`. `/verify-email`. `/verificar-correo`. Sesión `30*60*1000`. `SesionCaducada`. `__simularCaducidad`. Con `min(8).max(128)`. Registro `nombre`,`apellido`,`correo`,`contraseña`,`confirmarContraseña`. 

**Fase B.** `tipoNodo`. `categoria`. `natural`,`cultural`,`historica`,`recreativa`. `municipio`. `departamento`. `coordenadas`. `descripcion`. `estado`. `fuente`. `fotos`. `Sin`. 

**Fase C.** `DIRECTED`. `UNDIRECTED`. `opciones`. `medio`. `distanciaKm`. `tiempoMin`. `costoCop`. 

**Fase D.** `/analisis`. `findSimpleCycles`. `euler`. 

**Fase E.** `/panel/gestor`. 

**Fase F.** `/panel/superadmin`. 

**Fase G.** `palette`. 

## Herramientas

Node 24; npm; React; TypeScript; Vite; Bootstrap; React Router; `motion`; `lucide`; MapLibre; OpenFreeMap; OpenStreetMap; `d3-force`; `react-hook-form`; `zod`; PWA. **LibreOffice** + `python-docx` + Pillow. 

**Git** versionado local; no push. 

## Organización

**Dairon Stiven Orejuela Palacios.** `[Campo en blanco resaltado: demás integrantes]`. `[Campo en blanco resaltado: docente]`. **No se inventa.** 

## Verificación

`npm run typecheck`. `npm run lint`. `npm run build`. Browser `390`. Browser `1024`. Browser `1280`. `docs/capturas`. `lint`. 

**No `Vitest`.** `Playwright`.** `Lighthouse`.** 