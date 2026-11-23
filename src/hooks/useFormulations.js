import { useFetch } from './useFetch';

export function useFormulations(page = 0, size = 20) {
    return useFetch(`/feeding/formulations?page=${page}&size=${size}`, { keepPreviousData: true });
}

export function useFormulation(id) {
    return useFetch(id ? `/feeding/formulations/${id}` : null);
}