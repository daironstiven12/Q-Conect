# IMPLEMENTACIÓN POR MÓDULOS

## Inicio `features/home`, `features/intro`, `components/sections`

**Propósito.** Ofrecer acceso público, hero, contenido editorial, categorías, grafo, intro, navegación, enlaces a `/destinos`,`/mapa-turistico`,`/rutas`. `HomePage`. `Intro`. `Hero`. `CategoryCards`. `EditorialSection`. `ForceGraph`. `Layout`. 

**Funcionamiento.** `CategoryCards`. `natural`,`cultural`,`historica`,`recreativa`. `Intro`. `motion`. `prefers-reduced-motion`. 

**Limitaciones.** No se verifica contenido visual; no se inventan testimonios, fotos, contactos, enlaces ni datos. `Footer`. no. 

## Destinos `features/pages`, `features/destinations`, `components/common`, `mocks`

**Propósito.** Mostrar diecisiete `Destination`. `Destinos`. `DestinoDetalle`. `DestinoOverlay`. `DestinoGallery`. `DestinoPlaceholder`. `cardImage`. 

**Funcionamiento.** `query`. `categoria`. `municipio`. `tipo`. `municipio`. `fuente`. `verificacion`. `archivado`. `foto`. 
```ts
return destinos.filter((p) => matchesQuery(p)
  && matchesCategory(p) && matchesMunicipio(p));
```
**Snippet.** 
- `Imagen`. 

 

## Mapa `features/map`

**Propósito.** `MapFeature`. `MapView`. MapLibre + OpenFreeMap. `Marker`. `Popup`. `fitBounds`. `flyTo`. `focus`. `category`. `municipio`. `query`. `focusId`. `3D`. `fullscreen`. `offline`. `Guide`. 

**Funcionamiento.** 
```ts
for (const d of filtered) {
  const ll = markerLngLat(d); if (!ll) continue;
  addMarker(d, ll); // no coordinates -> no marker
}
```
**Snippet.** 
**No coordinates.** 
**No invented.** 

## Rutas `features/pages/RutasPage`, `utils/graph`

**Propósito.** `origen`,`destino`. `criterio`. `medio`. `Ruta`. `render`. 

**Funcionamiento.** 
```ts
const routes = findRoutes(origin, destination, key, medio, 3);
// key: distanciaKm | tiempoMin | costoCop
```
**Snippet.** 
- `criterio`. `distancia`. `tiempo`. `costo`. 
- `medio`. 
- `DIRECTED`. `UNDIRECTED`. 
- `opciones`. 
- `RouteCandidate`. 
- `Sin`. 
- `Conditions`. 
- `Route`. 

## Análisis `features/analysis`

**Propósito.** `AnalisisPage`. 
- `nodes`. 
- `edges`. 
- `connections`. 
- `degrees`. 
- `connected`. 
- `components`. 
- `SimpleCycle`. 
- `Euler`. 
- `DIRECTED`. 
- `UNDIRECTED`. 
- `highlight`. 
- `scan`. 
- `Guard`. 

 

## Autenticación `features/auth`

**Propósito.** `session`. 
- `nombre`. 
- `apellido`. 
- `correo`. 
- `contraseña`. 
- `rol`. 
- `permisos`. 
- `registrar`. 
- `iniciar`. 
- `salir`. 
- `session`. 
- `30`. 
- `SesionCaducada`. 
- `No`. 

 

## Panel gestor `features/admin`

**Propósito.** `AdminLayout`. `/panel/gestor`. 
- `nodes`. 
- `connections`. 
- `sources`. 
- `verifications`. 
- `fotos`. 
- `archivar`. 
- `no`. 
- `Guardado`. 
**Simple.** 

## Superadmin `features/admin`, `features/superadmin`

**Propósito.** `/panel/superadmin`. 
- `users`. 
- `roles`. 
- `permissions`. 
- `catalogs`. 
- `audit`. 
- `matrix`. 
- `municipio`. 
- `departamento`. 
- `confirm`. 
- `self`. 
- `Guardado`. 

## Chatbot `features/chatbot`

**Propósito.** `Chatbot`. `MockChatService`. `HttpChatService`. 
- `session`. 
- `message`. 
- `suggestions`. 
- `safe`. 
- `link`. 
- `error`. 
- `reset`. 
- `max`. 
- `a11y`. 
- `No`. 

 