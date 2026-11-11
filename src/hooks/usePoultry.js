import { useFetch } from './useFetch';

/**
 * Offset-paginated list of poultry houses for the current farm.
 * Backend route: GET /api/v1/poultry/houses?page&size
 * NOTE: `batches` field on each row is null on the list endpoint.
 */
export function usePoultryHouses(page = 0, size = 20) {
    return useFetch(`/poultry/houses?page=${page}&size=${size}`);
}

/**
 * Single poultry house by id, with `batches` summary populated.
 */
export function usePoultryHouse(id) {
    return useFetch(id ? `/poultry/houses/${id}` : null);
}

/**
 * All batches for one house — NOT paginated (returns a plain array).
 * Includes CLOSED and CULLED batches (only ACTIVE contributes to headcount).
 */
export function useHouseBatches(houseId) {
    return useFetch(houseId ? `/poultry/houses/${houseId}/batches` : null);
}

/**
 * Single batch by id.
 */
export function usePoultryBatch(id) {
    return useFetch(id ? `/poultry/batches/${id}` : null);
}