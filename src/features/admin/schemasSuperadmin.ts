import { z } from 'zod';
export const ROLES=['usuario','gestor_conectividad','superadministrador'] as const;
export const catalogSchema=z.object({id:z.string(),nombre:z.string().trim().min(1,'Este campo es obligatorio.'),departamentoId:z.string().optional()});
export const userRoleSchema=z.object({rol:z.enum(ROLES,'Selecciona un rol.')}); 
