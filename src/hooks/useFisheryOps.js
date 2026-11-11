import { useFetch } from './useFetch';

/**
 * Paginated mortality records for one pond.
 * Backend route: GET /api/v1/fishery/ponds/{pondId}/mortality?page&size
 */
export function useMortality(pondId, page = 0, size = 20) {
    return useFetch(
        pondId
            ? `/fishery/ponds/${pondId}/mortality?page=${page}&size=${size}`
            : null
    );
}

/**
 * Paginated growth-sample records for one pond.
 * Backend route: GET /api/v1/fishery/ponds/{pondId}/samples?page&size
 */
export function useGrowthSamples(pondId, page = 0, size = 20) {
    return useFetch(
        pondId
            ? `/fishery/ponds/${pondId}/samples?page=${page}&size=${size}`
            : null
    );
}

/**
 * Paginated treatment records for one pond.
 * Backend route: GET /api/v1/fishery/ponds/{pondId}/treatments?page&size
 */
export function useTreatments(pondId, page = 0, size = 20) {
    return useFetch(
        pondId
            ? `/fishery/ponds/${pondId}/treatments?page=${page}&size=${size}`
            : null
    );
}