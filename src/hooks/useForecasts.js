import { useFetch } from './useFetch';

export function useForecasts(page = 0, size = 20) {
    return useFetch(`/feeding/forecasts?page=${page}&size=${size}`);
}

export function useForecast(id) {
    return useFetch(id ? `/feeding/forecasts/${id}` : null);
}