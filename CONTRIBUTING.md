# Contribuir a Q-Conecta

Proyecto académico **UTCH** · frontend Vite + React + TypeScript. **Sin backend real todavía**;
datos de prueba en `src/mocks` vía `src/services`. Solo frontend. No commitear claves ni `.env`. 
No tocar `public/maplibre-*.mjs`, `DESTINOS.md`, `public/images/CREDITS.md`.

## Clonar y ejecutar

```bash
git clone <tu-repo>
cd q-conecta
npm install
cp .env.example .env.local   # ajusta; VITE_USE_MOCKS=true
npm run dev                  # http://localhost:5173
```

Verifica `npm run lint`, `npm run typecheck`, `npm run build`, `npm run preview`.

## Nombre de ramas

- `fase-N-nombre` (fases del plan; ver `docs/PROMPTS_FASES.md`). 
- `feat/descripcion`, `fix/descripcion`, `chore/descripcion`, `docs/descripcion`. 
- Rama de integración: `desarrollo-fases`. `main` protegida. 

## Formato de commits

`tipo: descripción corta`. Tipos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`. 
Fases: **`Fase N: nombre`.** 

## Abrir un Pull Request

1. `git push -u origin <tu-rama>`. 
2. Abrir PR hacia `main`, rellenar la plantilla (`.github/pull_request_template.md`). 
3. Capturas celular + computador; verificación verde; sin secretos. 
4. **Progreso en `docs/PROGRESO.md`.** 

## Pedir revisión

Asigna revisores; responde a comentarios; CI (`.github/workflows/ci.yml`) debe pasar.

## Steps manuales para proteger `main` en GitHub

Settings → Branches → **Add rule** para `main`: 
- **Require a pull request before merging** (Require PR). 
- **Required approvals: 1.** 
- **Require status checks to pass**: `lint + typecheck + build` (CI). 
- Require branches up to date. Block force pushes. 
- (Opcional) restrict who can push. 
