import type { AdminUser, AuditEvent, CatalogItem, CatalogKind, PermissionDef, PermissionKey } from '../../types/superadmin';
import type { Rol } from '../auth/types';

export const PERMISSIONS: readonly PermissionDef[] = [
 {key:'nodes.view',label:'Ver nodos',grupo:'nodos'},{key:'nodes.manage',label:'Gestionar nodos',grupo:'nodos'},{key:'nodes.archive',label:'Archivar nodos',grupo:'nodos'},
 {key:'connections.view',label:'Ver conexiones',grupo:'conexiones'},{key:'connections.manage',label:'Gestionar conexiones',grupo:'conexiones'},{key:'connections.archive',label:'Archivar conexiones',grupo:'conexiones'},
 {key:'sources.view',label:'Ver fuentes',grupo:'fuentes'},{key:'sources.manage',label:'Gestionar fuentes',grupo:'fuentes'},
 {key:'verifications.view',label:'Ver verificaciones',grupo:'verificaciones'},{key:'verifications.manage',label:'Gestionar verificaciones',grupo:'verificaciones'},
 {key:'profile.edit',label:'Editar perfil',grupo:'perfil'},{key:'users.manage',label:'Gestionar usuarios',grupo:'usuarios'},{key:'roles.manage',label:'Gestionar roles',grupo:'sistema'},{key:'permissions.manage',label:'Gestionar permisos',grupo:'sistema'},{key:'system.manage',label:'Catálogos y territorio',grupo:'sistema'},{key:'audit.read',label:'Leer auditoría',grupo:'auditoría'},
];

export const ROLE_LABELS: Record<Rol,string>={usuario:'Usuario',gestor_conectividad:'Gestor de conectividad',superadministrador:'Superadministrador'};
const ALL=PERMISSIONS.map((p)=>p.key);
const GESTOR_PERMS: PermissionKey[]=['nodes.view','nodes.manage','nodes.archive','connections.view','connections.manage','connections.archive','sources.view','sources.manage','verifications.view','verifications.manage','profile.edit','audit.read','system.manage','roles.manage','permissions.manage'];
export const ROLE_PERMISSIONS: Record<Rol,PermissionKey[]>={ usuario:['profile.edit','nodes.view','connections.view'], gestor_conectividad:[...GESTOR_PERMS], superadministrador:[...ALL] };

let users:AdminUser[]=[
 {id:'u1',nombre:'Ana',apellido:'Pérez',correo:'usuario@q-conecta.test',rol:'usuario',habilitado:true,correoVerificado:true,permisos:ROLE_PERMISSIONS.usuario},
 {id:'u2',nombre:'Carlos',apellido:'Gómez',correo:'gestor@q-conecta.test',rol:'gestor_conectividad',habilitado:true,correoVerificado:true,permisos:ROLE_PERMISSIONS.gestor_conectividad},
 {id:'u3',nombre:'Laura',apellido:'Ríos',correo:'superadministrador@q-conecta.test',rol:'superadministrador',habilitado:true,correoVerificado:true,permisos:ALL},
 {id:'u4',nombre:'Pedro',apellido:'Díaz',correo:'inactivo@q-conecta.test',rol:'usuario',habilitado:false,correoVerificado:true,permisos:[]},
 {id:'u5',nombre:'Marta',apellido:'López',correo:'sin-verificar@q-conecta.test',rol:'usuario',habilitado:true,correoVerificado:false,permisos:[]},
];
let rolePermissions:Record<Rol,PermissionKey[]>=structuredClone(ROLE_PERMISSIONS); rolePermissions.gestor_conectividad=rolePermissions.gestor_conectividad.slice(0,15); rolePermissions.usuario=rolePermissions.usuario.slice(0,3); rolePermissions.superadministrador=[...ALL];
const auditEvents:AuditEvent[]=[];

const clonedCatalogs:Record<CatalogKind,CatalogItem[]>={
 categorias:[{id:'natural',nombre:'Natural'},{id:'cultural',nombre:'Cultural'},{id:'historica',nombre:'Histórica'},{id:'recreativa',nombre:'Recreativa'}],
 medios:[{id:'terrestre',nombre:'terrestre'},{id:'fluvial',nombre:'fluvial'},{id:'aereo',nombre:'aéreo'},{id:'no-especificado',nombre:'no especificado'}],
 estadosVerificacion:[{id:'pendiente',nombre:'pendiente'},{id:'en_revisión',nombre:'en revisión'},{id:'verificado',nombre:'verificado'},{id:'requiere_actualizacion',nombre:'requiere actualización'}],
 tiposFuente:[{id:'campo',nombre:'observación en campo'},{id:'transporte',nombre:'empresa de transporte'},{id:'oficial',nombre:'entidad oficial'},{id:'entrevista',nombre:'entrevista'},{id:'web',nombre:'sitio web'},{id:'otro',nombre:'otro'}],
 departamentos:[{id:'choco',nombre:'Chocó'}], municipios:[{id:'quibdo',nombre:'Quibdó',departamentoId:'choco'}],
};
const catalogs=structuredClone(clonedCatalogs); function id(){return crypto.randomUUID();} function audit(accion:string,entidad:string,registroId:string,detalle=''){auditEvents.push({id:id(),usuarioId:'u3',usuario:'superadministrador@q-conecta.test',accion,entidad,registroId,detalle,fechaEvento:new Date().toISOString()});}

export const superadminMock={
 async listUsers():Promise<AdminUser[]>{return users.map((u)=>({...u}));},
 async setUserEnabled(userId:string,habilitado:boolean,actorId?:string):Promise<void>{if(userId===(actorId??'u3')&&!habilitado)throw new Error('No puedes desactivarte a ti mismo.');users=users.map((u)=>u.id===userId?{...u,habilitado}:u);audit(habilitado?'activar':'desactivar','usuario',userId);},
 async setUserRole(userId:string,rol:Rol,actorId?:string):Promise<void>{if(userId===(actorId??'u3')&&rol!=='superadministrador')throw new Error('No puedes quitarte el rol de superadministrador a ti mismo.');users=users.map((u)=>u.id===userId?{...u,rol,permisos:[...rolePermissions[rol]]}:u);audit('cambiar rol','usuario',userId,rol);},
 async getRolePermissions():Promise<Record<Rol,PermissionKey[]>>{return structuredClone(rolePermissions);},
 async setRolePermission(rol:Rol,permiso:PermissionKey,checked:boolean):Promise<void>{if(rol==='superadministrador')throw new Error('El superadministrador no se puede editar.');const current=new Set(rolePermissions[rol]);if(checked)current.add(permiso);else current.delete(permiso);rolePermissions={...rolePermissions,[rol]:[...current]};audit('cambiar permiso',rol,permiso,String(checked));},
 async listCatalog(kind:CatalogKind):Promise<CatalogItem[]>{return catalogs[kind].map((x)=>({...x}));},
 async saveCatalog(kind:CatalogKind,item:CatalogItem):Promise<void>{const list=catalogs[kind];const i=list.findIndex((x)=>x.id===item.id);if(i>=0)list[i]={...item};else list.push({...item});audit(item.id?'editar':'crear','catálogo',item.id,kind);},
 async listCatalogs():Promise<Record<CatalogKind,CatalogItem[]>>{return structuredClone(catalogs);},
 async listAudit():Promise<AuditEvent[]>{return auditEvents.map((x)=>({...x}));},
};
