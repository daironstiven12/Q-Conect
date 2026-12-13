/**
 * Capa de acceso al backend. Los componentes consumen servicios tipados, no HTTP directo.
 * Usan el backend real el mapa turístico, la autenticación y los destinos turísticos (público y
 * gestión); el resto sigue con datos de prueba.
 */
export { apiClient } from './apiClient.ts';
export {
  createHttpClient,
  errorCodeForStatus,
  HttpError,
  type HttpClient,
  type HttpErrorCode,
  type HttpMethod,
} from './httpClient.ts';
export { sessionStore, type SessionEndReason } from './sessionStore.ts';
