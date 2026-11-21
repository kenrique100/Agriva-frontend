import { useFetch } from './useFetch';

export function useProductions(page = 0, size = 20, enabled = true) {
    return useFetch(
        enabled ? `/feeding/productions?page=${page}&size=${size}` : null
    );
}

export function useFarmStore(enabled = true) {
    return useFetch(enabled ? '/feeding/store' : null);
}