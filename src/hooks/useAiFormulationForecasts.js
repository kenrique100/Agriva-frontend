import { useFetch } from './useFetch';

export function useAiFormulationForecasts({ page, size } = {}) {
    const url = page == null
        ? null
        : `/feeding/formulation-forecasts?page=${page}&size=${size}`;
    return useFetch(url, { keepPreviousData: true });
}

export function useAiFormulationForecast(id) {
    return useFetch(id ? `/feeding/formulation-forecasts/${id}` : null);
}