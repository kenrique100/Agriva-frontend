import { useFetch } from './useFetch';

export function useWaterTreatments(pondId, page = 0, size = 20) {
    if (!pondId || page == null) return useFetch(null);
    return useFetch(
        `/fishery/ponds/${pondId}/water/treatments?page=${page}&size=${size}`,
        { keepPreviousData: true }
    );
}