import { apiClient } from '../../../services/api/apiClient.ts';
import { createConnectionsService } from './connectionsService.ts';

/** Instancia única del servicio de conexiones sobre el cliente HTTP compartido. */
export const connectionsService = createConnectionsService(apiClient);

export * from './connectionsService.ts';
export * from './connectionView.ts';
