import { useFetch } from './useFetch';

export function useMortality(pondId, page = 0, size = 20) {
    return useFetch(
        pondId && page != null
            ? `/fishery/ponds/${pondId}/mortality?page=${page}&size=${size}`
            : null,
        { keepPreviousData: true }
    );
}

export function useGrowthSamples(pondId, page = 0, size = 20) {
    return useFetch(
        pondId && page != null
            ? `/fishery/ponds/${pondId}/samples?page=${page}&size=${size}`
            : null,
        { keepPreviousData: true }
    );
}

export function useTreatments(pondId, page = 0, size = 20) {
    return useFetch(
        pondId && page != null
            ? `/fishery/ponds/${pondId}/treatments?page=${page}&size=${size}`
            : null,
        { keepPreviousData: true }
    );
}

export function useFarmMortality(page = 0, size = 20) {
    return useFetch(page == null ? null : `/fishery/mortality?page=${page}&size=${size}`,
        { keepPreviousData: true });
}

export function useFarmSamples(page = 0, size = 20) {
    return useFetch(page == null ? null : `/fishery/samples?page=${page}&size=${size}`,
        { keepPreviousData: true });
}

export function useFarmTreatments(page = 0, size = 20) {
    return useFetch(page == null ? null : `/fishery/treatments?page=${page}&size=${size}`,
        { keepPreviousData: true });
}

export function useFarmHarvests(page = 0, size = 20) {
    return useFetch(page == null ? null : `/fishery/harvests?page=${page}&size=${size}`,
        { keepPreviousData: true });
}