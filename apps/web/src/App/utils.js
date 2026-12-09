import { QueryClient } from '@tanstack/react-query';
import { QUERY_CLIENT_OPTIONS } from './constants.js';

/**
 * Creates the client of TanStack Query that keeps the data of the REST API for every screen.
 *
 * @returns {QueryClient} A new client, with an empty cache.
 */
export function createQueryClient() {
  return new QueryClient(QUERY_CLIENT_OPTIONS);
}
