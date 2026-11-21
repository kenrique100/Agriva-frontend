import { useFetch } from './useFetch';


export function useMortality(pondId, page = 0, size = 20) {
    return useFetch(
        pondId
            ? `/fishery/ponds/${pondId}/mortality?page=${page}&size=${size}`
            : null
    );
}

export function useGrowthSamples(pondId, page = 0, size = 20) {
    return useFetch(
        pondId
            ? `/fishery/ponds/${pondId}/samples?page=${page}&size=${size}`
            : null
    );
}

export function useTreatments(pondId, page = 0, size = 20) {
    return useFetch(
        pondId
            ? `/fishery/ponds/${pondId}/treatments?page=${page}&size=${size}`
            : null
    );
}