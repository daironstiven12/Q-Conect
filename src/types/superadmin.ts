import type { Rol } from '../features/auth/types';
export type { Rol };
export type PermissionKey =
  | 'nodes.view' | 'nodes.manage' | 'nodes.archive'
  | 'connections.view' | 'connections.manage' | 'connections.archive'
  | 'sources.view' | 'sources.manage'
  | 'verifications.view' | 'verifications.manage'
  | 'profile.edit' | 'users.manage' | 'roles.manage' | 'permissions.manage' | 'system.manage' | 'audit.read';

export type PermissionGroupName = 'nodos' | 'conexiones' | 'fuentes' | 'verificaciones' | 'perfil' | 'usuarios' | 'sistema' | 'auditoría';
export interface PermissionDef { key:PermissionKey; label:string; grupo:PermissionGroupName; }
export interface AdminUser { id:string; nombre:string; apellido:string; correo:string; rol:Rol; habilitado:boolean; correoVerificado:boolean; permisos?:string[]; }
export interface AuditEvent { id:string; usuarioId:string; usuario:string; accion:string; entidad:string; registroId:string; detalle:string; fechaEvento:string; }
export type CatalogKind = 'categorias' | 'medios' | 'estadosVerificacion' | 'tiposFuente' | 'departamentos' | 'municipios';
export interface CatalogItem { id:string; nombre:string; departamentoId?:string; activo?:boolean; }
