# DISEÑO

## Arquitectura del frontend

Q-Conecta es una SPA React renderizada por Vite. `src/main.tsx`. `AppProviders`. `BrowserRouter`. `AuthProvider`. `Layout`. `ScrollToTop`. `AppRouter`. `SiteHeader`. `SiteFooter`. `OfflineBanner`. `UpdatePrompt`. `Chatbot`. `Intro`. `Suspense`. `AnimatePresence`. 

Páginas `HomePage`,`DestinosPage`,`DestinoDetallePage`,`MapaTuristicoPage`,`RutasPage`,`AnalisisPage`,`CreditosPage`,`OfflinePage`,`NotFoundPage`. Públicas `/`, `/destinos`, `/mapa-turistico`, `/rutas`, `/creditos`. 

**Figura 1. Arquitectura del frontend.** Diagrama conceptual; fuente `AppRouter`,`Layout`,`AppProviders`,`src`. No es captura verificada. 

```text
React + Vite
  -> AppProviders(AuthProvider + BrowserRouter)
    -> Layout(SiteHeader + SiteFooter + avisos + Chatbot)
      -> AppRouter(ScrollToTop + Suspense + páginas + ProtectedRoute)
        -> components/ui + features
        -> hooks + context
        -> utils/graph
        -> mocks + services
        -> MapView + ForceGraph
```

**Frontend no contacta backend; no hay base de datos; no hay API real.** `services`. `AuthService`,`DestinosService`,`AppError`,`MockAuthService`,`MockDestinosService`. `adminMock`.`superadminMock`. `ChatService`. `VITE_USE_MOCKS`. `.env.example`. `VITE_API_URL`. No se almacenan claves. 

## Estructura de carpetas

```text
src/
├── app/
├── assets/styles/
├── components/
│   ├── common/
│   ├── layout/
│   ├── motion/
│   ├── navigation/
│   ├── sections/
│   └── ui/
├── config/
├── features/
│   ├── admin/
│   ├── analysis/
│   ├── auth/
│   ├── chatbot/
│   ├── destination-network/
│   ├── destinations/
│   ├── home/
│   ├── intro/
│   ├── map/
│   ├── pages/
│   └── superadmin/
├── hooks/
├── mocks/destinos.ts
├── services/
├── types/
└── utils/graph.ts
```

**Fase F** en `features/admin`. `features/superadmin`. 
**Map** `MapView`,`MapFeature`. `Gallery`. 

## Capa de servicios y datos simulados

- `MockAuthService`. `registrar`. `iniciarSesion`. `session`. no persistence. 
- `MockChatService`. `HttpChatService`. no `IA`. 
- `MockDestinosService`. 
- `adminMock`. `nodes`. `connections`. `sources`. `verifications`. `audit`. `catalogs`. `archived`. `Guardado`. 
- `superadminMock`. `users`. `rolePermissions`. 
- `mocks/destinos`. `destinos`. `referenceConnections`. `SOURCE`. `fotos`. `cardImage`. 
- **No persistence.** 
- **No inventar.** `SIN`. 
- **Services.** no backend. 

## Modelo `Destination`

```ts
type Destination = {
  id: string; name: string; nombre: string;
  tipoNodo: TipoNodo; category: Categoria; categoria: Categoria;
  municipio: string; departamento: string;
  lngLat: readonly [number,number] | null;
  coordenadas: { latitud:number; longitud:number } | null;
  reseña: string; descripcion: string;
  estadoVerificacion: EstadoVerificacion;
};
```

**Snippet (máx. 15 líneas); no sustituye `src`.** `id`. `nombre`. `descripcion`. `categoria`. `municipio`. `departamento`. `coordenadas`. `fuente`. `fotos`. `estado`. `verificacion`. `tipoNodo`. `UNKNOWN`. 
- `foto`.

**Campos alias reales.** `name`,`reseña`,`category`,`sources`,`lngLat`,`locationVerified`,`locationNote`,`photoDir`,`hasPhoto`,`hasVideo`,`connections`,`fotos`. 


## `AdminDestino`, `FotoDestino`, `FuenteInfo`, `VerificacionInfo`

```ts
type AdminDestino = {
  id:string; nombre:string; tipoNodo:TipoNodo;
  categoria:Categoria; municipio:string; departamento:string;
  coordenadas: AdminCoordenadas | null; descripcion:string;
  estadoVerificacion:EstadoVerificacion; fuente:string;
  fotos:FotoDestino[]; archivado:boolean;
};
```


**FotoDestino.** `id`. `url`. `nombre`. `tipo`. `tamano`. `descripcion`. `principal`. `JPEG`. `PNG`. `WebP`. `5`. **No persistence.** `Foto`. 

**FuenteInfo.** `id`. `nombre`. `tipo`. `detalle`. 
**VerificacionInfo.** `id`. `destinoId`. `fuente`. `tipoFuente`. `estado`. `observaciones`. 
**TipoFuente.** `observación en campo`. `empresa de transporte`. `entidad oficial`. `entrevista`. `sitio web`. `otro`. 
**Catalogs.** 

## Conexión y sentidos

```ts
type Connection = {
  id?: string; from:string; to:string;
  tipo:'DIRECTED'|'UNDIRECTED';
  opcionesIda: ConnectionOption[];
  opcionesVuelta: ConnectionOption[];
};
```

```ts
type ConnectionOption = {
  medio: 'terrestre'|'fluvial'|'aéreo'|'no especificado';
  distanciaKm:number|null; tiempoMin:number|null; costoCop:number|null;
  disponibilidad:string; condiciones:string;
};
```

- `DIRECTED`. `opcionesVuelta`. 
- `UNDIRECTED`. 
- `opcionesIda`. 
- `opcionesVuelta`. 
- `medio`. 
- `distancia`. `tiempo`. `costo`. 
- `condiciones`. 
- `disponibilidad`. `100`. 

## Diseño visual

**Paleta.** `#164B35`, `#0E352B`, `#6B986C`, `#397F91`, `#F8F7F1`, `#E9E4D8`, `#D5A83F`, `#18352F`. Variables `--qc-forest`, `--qc-deep-green`, `--qc-natural-green`, `--qc-river-blue`, `--qc-warm-white`, `--qc-soft-sand`, `--qc-gold`, `--qc-text`. `--qc-river-blue-deep`. 

**Typography.** `Inter Variable`. `Fraunces Variable`. `Caveat`. 
**Logo.** `public`. 

**Animation.** `motion`. `transition`. `Intro`. 

## Accesibilidad

- `lang`. `es`. 
- `label`. `aria`. `role`. `aria-live`. `aria-invalid`. `aria-describedby`. 
- `focus-visible`. `Escape`. `focus`. `Tab`. 
- `Modal`. `Gallery`. `Dialog`. `Panel`. 
- `table`. `th`. `scope`. `data-label`. `Paginacion`. 
- `contrast`. `keyboard`. `motion`. 
- `Cargando`. `EstadoVacio`. `EstadoError`. `Reintentar`. 

## Responsive

- Breakpoint `992`. 
- `390`,`1024`,`1280`,`1920`. verification `390`,`1024`,`1280`. 
- `qc-table-wrap`. `responsive`. 
- `Panel`. `mobile`. 
- `Map`. `100dvh`. `Footer`. 
- `safe-area`. `safe`. 
