import { useFetch } from './useFetch';

/**
 * Offset-paginated list of ingredients for the current farm.
 * Backend route: GET /api/v1/feeding/ingredients?page&size
 */
export function useIngredients(page = 0, size = 20) {
    return useFetch(`/feeding/ingredients?page=${page}&size=${size}`);
}

/**
 * Single ingredient by id. Pass null/undefined to disable the fetch.
 */
export function useIngredient(id) {
    return useFetch(id ? `/feeding/ingredients/${id}` : null);
}