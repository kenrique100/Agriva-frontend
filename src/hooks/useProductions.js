import { useFetch } from './useFetch';

/**
 * Offset-paginated list of production batches for the current farm.
 * Backend route: GET /api/v1/feeding/productions?page&size
 */
export function useProductions(page = 0, size = 20) {
    return useFetch(`/feeding/productions?page=${page}&size=${size}`);
}

/**
 * Farm feed store balance. Always returns an object (never null from the
 * backend) — `quantityOnHandKg = 0`, `bagSizeKg = 50` on an empty farm.
 */
export function useFarmStore() {
    return useFetch('/feeding/store');
}