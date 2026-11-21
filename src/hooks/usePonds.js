import { useFetch } from './useFetch';

export function usePonds(page = 0, size = 20) {
    return useFetch(`/fishery/ponds?page=${page}&size=${size}`);
}

export function usePond(id) {
    return useFetch(id ? `/fishery/ponds/${id}` : null);
}

export function usePondStock(pondId) {
    return useFetch(pondId ? `/fishery/ponds/${pondId}/stock` : null);
}