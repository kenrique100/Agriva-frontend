import { useFetch } from './useFetch';

/**
 * Offset-paginated list of ponds for the current farm.
 * Backend route: GET /api/v1/fishery/ponds?page&size
 * NOTE: `stock` field on each row is null on the list endpoint.
 */
export function usePonds(page = 0, size = 20) {
    return useFetch(`/fishery/ponds?page=${page}&size=${size}`);
}

/**
 * Single pond by id, with `stock` summary populated.
 * Pass null/undefined to disable the fetch.
 */
export function usePond(id) {
    return useFetch(id ? `/fishery/ponds/${id}` : null);
}

/**
 * Per-species stock rows for one pond.
 */
export function usePondStock(pondId) {
    return useFetch(pondId ? `/fishery/ponds/${pondId}/stock` : null);
}