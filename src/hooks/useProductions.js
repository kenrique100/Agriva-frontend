import { useFetch } from './useFetch';

/**
 * Offset-paginated list of production batches for the current farm.
 * Backend route: GET /api/v1/feeding/productions?page&size
 *
 * Pass `enabled=false` to suppress the request entirely (e.g. when
 * `agriva.feeding.production.enabled=false` on the server).
 */
export function useProductions(page = 0, size = 20, enabled = true) {
    return useFetch(
        enabled ? `/feeding/productions?page=${page}&size=${size}` : null
    );
}

/**
 * Farm feed store balance. Always returns an object (never null from the
 * backend) — `quantityOnHandKg = 0`, `bagSizeKg = 50` on an empty farm.
 *
 * The store endpoint is served by ProductionController, so it must be
 * gated by the same `feeding.production` flag on the caller side.
 */
export function useFarmStore(enabled = true) {
    return useFetch(enabled ? '/feeding/store' : null);
}