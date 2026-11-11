import { useFetch } from './useFetch';

/**
 * Offset-paginated list of demand forecasts.
 * Backend route: GET /api/v1/feeding/forecasts?page&size
 */
export function useForecasts(page = 0, size = 20) {
    return useFetch(`/feeding/forecasts?page=${page}&size=${size}`);
}

/**
 * Single forecast by id, including its stages[].
 * Pass null/undefined to disable the fetch.
 */
export function useForecast(id) {
    return useFetch(id ? `/feeding/forecasts/${id}` : null);
}