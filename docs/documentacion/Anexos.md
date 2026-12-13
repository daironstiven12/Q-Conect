# ANEXOS

## Anexo A. Rutas del sistema

Fuente `AppRouter`. 

### Públicas
`/`, `/inicio`, `/inico`, `/destinos`, `/destinos/:id`, `/mapa-turistico`, `/mapa-turistico?destino=`, `/rutas`, `/creditos`, `/offline`, `*`, `/sin-permiso`. `/guia-componentes`. 

### Autenticación
`/iniciar-sesion`, `/registro`, `/olvide-contrasena`, `/reset-password`, `/restablecer-contrasena`, `/verify-email`, `/verificar-correo`, `/perfil`, `/sesion-caducada`. 

### `/analisis`
Requiere `ProtectedRoute`. 

### Gestor `/panel/gestor`
`/panel`, `/panel/gestor`, `/panel/gestor/destinos`, `/panel/gestor/conexiones`, `/panel/gestor/fuentes`, `/panel/gestor/verificaciones`, `/panel/admin`. 

### Superadmin `/panel/superadmin`
`/panel/superadmin`, `/usuarios`, `/roles`, `/permisos`, `/catalogos`, `/auditoria`. 

### Rutas query
`/rutas`. `origen`. `destino`. `criterio`. `medio`. `/mapa-turistico`. `destino`. 

## Anexo B. Cuentas de prueba

**Solo correo y rol; no contraseñas, no claves.** 

- `usuario@q-conecta.test`. rol `usuario`. 
- `gestor@q-conecta.test`. rol `gestor_conectividad`. 
- `superadministrador@q-conecta.test`. rol `superadministrador`. 
- `inactivo@q-conecta.test`. rol `usuario`. inactivo. 
- `sin-verificar@q-conecta.test`. rol `usuario`. correo sin verificar. 


## Anexo C. `.env.example` sin valores

No `.env`. `.env.example`. 

- `VITE_USE_MOCKS`. 
- `VITE_API_URL`. 
- `VITE_SUPABASE_URL`. 
- `VITE_SUPABASE_ANON_KEY`. 
No `VITE_SUPABASE_SERVICE_ROLE`. 


## Anexo D. Capturas `docs/capturas`

`faseB-*`. 
`faseC-*`. 
`faseD-*`. 
`faseE-*`. 
`faseG-*`. 
`fase1`. `fase10`. 
**Pie.** `Figura`. 
