import { useFetch } from './useFetch';

/**
 * Offset-paginated list of formulations.
 * Backend route: GET /api/v1/feeding/formulations?page&size
 */
export function useFormulations(page = 0, size = 20) {
    return useFetch(`/feeding/formulations?page=${page}&size=${size}`);
}

/**
 * Single formulation by id, including lines[] and nutrientSummary.
 * Pass null/undefined to disable the fetch.
 */
export function useFormulation(id) {
    return useFetch(id ? `/feeding/formulations/${id}` : null);
}