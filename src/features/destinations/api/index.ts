import { apiClient } from '../../../services/api/apiClient.ts';
import { createDestinationsService } from './destinationsService.ts';

/** Instancia única del servicio de destinos sobre el cliente HTTP compartido. */
export const destinationsService = createDestinationsService(apiClient);

export * from './destinationsService.ts';
export * from './destinationView.ts';
export { toUiError, type UiError } from './destinationErrors.ts';
export { useApiQuery, type ApiQuery } from './useApiQuery.ts';
