# PRUEBAS Y VERIFICACIÓN

## Pruebas realmente ejecutadas

Describimos solo verificaciones constatadas; no convertimos `lint`, `build` o inspección manual en pruebas automáticas. No se afirma cobertura. Fuente resultados `FaseG`. 

| Comprobación | Comando / método | Resultado registrado |
|---|---|---|
| Typecheck | `npm run typecheck` | Verde en verificación Fase G; `tsc -b`. |
| Lint | `npm run lint` | `0 errores`; `1 warning` `src/features/auth/AuthProvider.tsx`. `react-refresh/only-export-components`. |
| Build | `npm run build` | `tsc -b && vite build`; build verde; PWA `dist`. |
| Navegador responsive | Navegador headless; no se instala. | Fase G `390`,`1024`,`1280`; Fase B/D/E `390`,`1024`,`1280`,`1920`. No overflow. |
| Console | Console + page error. | No `console error`; no `pageerror`; `chrome-extension` noise excluido en pruebas. |
| Focus | `focus-visible`. | `focus`. `outline`. |
| Footer | Footer. | No Footer `/mapa-turistico`. |
| Pantallas | `/analisis`,`/rutas`,`/destinos`,`/panel/gestor/*`,`/panel/superadmin/*`,`/sesion-caducada`,`/mapa-turistico`. | Navegado. |
| Screenshots | `docs/capturas`. | Capturas `faseB`,`faseC`,`faseD`,`faseE`,`faseG`. |

**RF verificación.** `RF`,`RNF`. 

## Tabla de comprobaciones por fase

| Fase | Verificación |
|---|---|
| 0 | CI + checks. |
| A | `session`, `roles`, `permissions`, `rutas`. |
| B | `Destination`. `Foto`. `Share`. `Report`. |
| C | `Route`. `DIRECTED`. `UNDIRECTED`. `opciones`. `distancia`. `tiempo`. `costo`. `Sin`. `3`. `url`. `loading`. `error`. `empty`. |
| D | `Euler`. `Ciclos`. `Grado`. `Components`. `Simple`. `sort`. `page`. `detail`. `highlight`. |
| E | `Foto`. |
| F | `Super`. |
| G | `CSS`. |

## Lo no probado

- **Pruebas automáticas.** No `Vitest`. No `Playwright`. No testing-library. No tests `unit`. No tests `integration`. No `E2E`. 
- **Calidad automatizada.** No `Lighthouse`. No `axe`. No `WAVE`. No `screen reader`. No keyboard full. No `WCAG`. 
- **Dispositivos.** No iOS. No Android. No Safari. No Firefox. No Edge. No touch. No readers. 
- **Render visual.** No image view; screenshots `docs`. 
