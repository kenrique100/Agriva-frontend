import { useFetch } from './useFetch';

export function useAiFormulationForecasts({ page = 0, size = 20 } = {}) {
    if (page == null) return useFetch(null);
    return useFetch(
        `/feeding/formulation-forecasts?page=${page}&size=${size}`,
        { keepPreviousData: true }
    );
}

export function useAiFormulationForecast(id) {
    return useFetch(id ? `/feeding/formulation-forecasts/${id}` : null);
}