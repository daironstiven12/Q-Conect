# ESTADO ACTUAL, LIMITACIONES Y TRABAJO FUTURO

## Estado actual

Q-Conecta tiene frontend React + TypeScript + Vite con PWA, diecisiete destinos simulados, `Destination`, `Connection`, `ConnectionOption`, `municipio`, `departamento`, verificación, fuentes, fotos, mapa, grafo, rutas, análisis, chatbot, sesión, administración, responsive, accesibilidad. Rama `desarrollo-fases`. Datos de ejemplo; datos de una guía de 2011 **por verificar**. No se inventan valores. 

### Fases 0–10 `docs/PROGRESO`

- Fase 0 Preparación `terminada`. 
- Fase 1 Cuentas `terminada`. 
- Fase 2 Datos `parcial`. 
- Fase 3 Componentes `terminada`. 
- Fase 4 Rutas `parcial`. 
- Fase 5 Destinos `parcial`. 
- Fase 6 Panel `parcial`. 
- Fase 7 Super `pendiente`. 
- Fase 8 Chatbot `terminada`. 
- Fase 9 Navegación `pendiente`. 
- Fase 10 Calidad `terminada`. 

### Fases A–G + documentación H/I

- Fase A roles. 
- Fase B datos. 
- Fase C conexiones. 
- Fase D análisis. 
- Fase E gestor. 
- Fase F super. 
- Fase G pulido. 
- **Etapa H/I documentación.** `docs/documentacion`. 

## Limitaciones

### Datos

- Falta verificar información, coordenadas, municipio, departamento, categoría, sentido, fuente, verificación, disponibilidad, condiciones, `distanciaKm`, `tiempoMin`, `costoCop`. 
- `null`. **Sin dato registrado.** 
- No inventar. 

### Rutas

- Dijkstra no reclama optimización con pesos `null`, no finitos o negativos. 
- Si falta `distanciaKm`, `tiempoMin`, `costoCop`, total `Sin dato completo`; no se suma `null`. 
- Hasta tres alternativas; condición incompleta no se interpreta como verificación. 
- No se verifica trazado real, disponibilidad, seguridad, horario ni costo actual. 

### Backend

- No backend, no API, no DB, no persistence; `Guardado`. 

## Trabajo futuro
- Integrar **FastAPI + PostgreSQL**. **A cargo de otro grupo** según instrucciones; referencia **[Campo en blanco resaltado: documentación complementaria]**. 

- `HttpAuthService`. `DestinosService`. `ChatService`. 
- Verificar + corregir datos reales. 
- Chatbot IA. Fase9. 
- PWA + offline production. 
- Deployment. 
- `Auth`. session persistence + server authorization. 
