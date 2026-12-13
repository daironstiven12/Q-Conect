# Q-Conecta: reglas del proyecto

Sistema de Información y Conectividad Turística de Quibdó y sus Alrededores
(proyecto de Teoría de Grafos, Universidad Tecnológica del Chocó).

## Estado actual: NO empezar de cero

Ya existe un frontend funcionando: React + Vite + TypeScript estricto, Bootstrap 5 (CSS),
React Router, lucide-react y PWA con vite-plugin-pwa. Adaptar lo existente.
No migrar de tecnología ni reescribir lo que ya funciona.

## Límites

- Solo frontend. No crear ni modificar backend.
- `public/Logo.png` es el logotipo original: no redibujarlo, recolorearlo ni sobrescribirlo.
- No borrar archivos que no hayas creado.
- No inventar distancias, tiempos, costos, coordenadas, enlaces, redes ni contactos.
- Conservar PWA, modo sin conexión y accesibilidad (teclado, foco, contraste, reducir movimiento).
- Antes de instalar una dependencia, revisar que sea compatible con la versión de React
  instalada. No usar `--force` ni `--legacy-peer-deps`.
- Las reglas globales de memoria siguen vigentes.

## Identidad

Paleta: #164B35 #0E352B #6B986C #397F91 #F8F7F1 #E9E4D8 #D5A83F #18352F.

## Referencia visual

Si no puedes ver imágenes, sigue la descripción escrita de cada tarea y no afirmes
que algo "se ve igual". La revisión visual la hace el usuario.

## Forma de trabajo

- Una fase a la vez. Al terminar, detenerse y esperar aprobación.
- Verificar cada fase: typecheck, lint, build y prueba en navegador sin errores de consola.
- Guardar capturas (1366x768 y 375x812) en `docs/capturas/` para revisión del usuario.
- Informe final corto: qué cambió, qué se probó y qué falta.
  ñ
