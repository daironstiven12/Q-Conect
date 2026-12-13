# Recursos gráficos

## Logotipo original

El diseño exige usar el **logotipo ORIGINAL** proporcionado; no redibujarlo ni sustituirlo.

- **Archivo:** `public/Logo.png` (logotipo original; sin modificar). Copia idéntica en
  `public/icons/Logo.png`. Se referencia vía `siteConfig.logoSrc` en `src/config/site.ts` (`/Logo.png`).
- Se renderiza con `<img>` preservando proporciones y colores (`object-fit: contain`, sin filtros,
  sin recoloración). En superficies oscuras se añade un pequeño fondo claro alrededor; el arte no se modifica.
- Nota de honestidad: en este entorno no hay soporte de entrada de imágenes; no se pudo verificar
  visualmente el contenido del PNG. No se ha creado, redibujado ni sustituido ningún logotipo.
- `Logo` incluye un fallback textual accesible (nombre) si la imagen no carga — **no es un
  logotipo sustituto**.

## Fotografías

Ver `public/images/CREDITS.md`. Fotos reales de Wikimedia Commons convertidas a WebP;
organizadas con nombres estables para sustitución fácil por fotografías definitivas.

## Iconos PWA (provisionales)

`public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`,
`favicon.ico`, `public/favicon-32.png`. Derivados del logotipo original `public/Logo.png`
(reescalado sin distorsión; relleno #F8F7F1 en _maskable_ y apple-touch). Tamaños 192/512 + maskable.

## Referencia visual

Mockups proporcionados (no modificados, fuera del proyecto): `~/Descargas/Q-Conecta_*.png`.
