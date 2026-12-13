import { z } from 'zod';

const MSG = { requerido: 'Este campo es obligatorio.', correo: 'Ingresa un correo con formato válido.', match: 'Las contraseñas deben coincidir.' };

// Same rule as before (non-empty AND (zod email OR simple pattern)), written as one
// schema so errors read in Spanish instead of the generic union "Invalid input".
const zodEmail = z.string().email();
const correoSimple = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const correoSchema = z
  .string()
  .min(1, { message: MSG.requerido, abort: true })
  .refine((v) => zodEmail.safeParse(v).success || correoSimple.test(v), MSG.correo);

// empty -> "obligatorio" only (abort stops the length rules from overwriting it)
export const contraseñaSchema = z.string().min(1, { message: MSG.requerido, abort: true }).min(8, 'Debe tener al menos 8 caracteres.').max(128, 'Debe tener como máximo 128 caracteres.');

export const loginSchema = z.object({ correo: correoSchema, contraseña: z.string().min(1, MSG.requerido) });
export type LoginInput = z.infer<typeof loginSchema>;

export const registroSchema = z
  .object({ nombre: z.string().min(1, MSG.requerido), apellido: z.string().min(1, MSG.requerido), correo: correoSchema, contraseña: contraseñaSchema, confirmarContraseña: z.string().min(1, MSG.requerido) })
  .refine((d) => d.contraseña === d.confirmarContraseña, { message: MSG.match, path: ['confirmarContraseña'] });
export type RegistroInput = z.infer<typeof registroSchema>;

export const recuperacionSchema = z.object({ correo: correoSchema });
export type RecuperacionInput = z.infer<typeof recuperacionSchema>;

export const restablecerSchema = z
  .object({ contraseña: contraseñaSchema, confirmarContraseña: z.string().min(1, MSG.requerido) })
  .refine((d) => d.contraseña === d.confirmarContraseña, { message: MSG.match, path: ['confirmarContraseña'] });
export type RestablecerInput = z.infer<typeof restablecerSchema>;

export const perfilSchema = z.object({ nombre: z.string().min(1, MSG.requerido), apellido: z.string().min(1, MSG.requerido) });
export type PerfilInput = z.infer<typeof perfilSchema>;

export const cambiarContrasenaSchema = z
  .object({ actual: z.string().min(1, MSG.requerido), nueva: contraseñaSchema, confirmar: z.string().min(1, MSG.requerido) })
  .refine((d) => d.nueva === d.confirmar, { message: MSG.match, path: ['confirmar'] });
export type CambiarContrasenaInput = z.infer<typeof cambiarContrasenaSchema>;
