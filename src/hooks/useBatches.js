import { useFetch } from './useFetch';

export function useBatches(pondId, page = 0, size = 20) {
    return useFetch(
        pondId && page != null
            ? `/fishery/ponds/${pondId}/batches?page=${page}&size=${size}`
            : null,
        { keepPreviousData: true }
    );
}