import { useFetch } from './useFetch';

export function useHarvests(pondId, page = 0, size = 20) {
    return useFetch(
        pondId && page != null
            ? `/fishery/ponds/${pondId}/harvests?page=${page}&size=${size}`
            : null,
        { keepPreviousData: true }
    );
}